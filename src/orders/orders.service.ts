import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { CustomerOrder } from './entities/order.entity.js';
import { OrderItem } from './entities/order-item.entity.js';
import { Product } from '../products/entities/product.entity.js';
import { Client } from '../clients/entities/client.entity.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(CustomerOrder)
    private readonly repo: Repository<CustomerOrder>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  findAll(clientId?: number): Promise<CustomerOrder[]> {
    return this.repo.find({
      where: clientId ? { clientId } : {},
      relations: { items: true },
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number): Promise<CustomerOrder> {
    const order = await this.repo.findOne({
      where: { id },
      relations: { client: true, items: { product: true } },
    });
    if (!order) throw new NotFoundException(`Commande ${id} introuvable`);
    return order;
  }

  /**
   * Creation atomique : verrouille les produits (SELECT ... FOR UPDATE),
   * verifie le stock, fige le prix, decremente le stock et calcule le total.
   * Toute erreur annule l'ensemble (ROLLBACK).
   */
  async create(dto: CreateOrderDto): Promise<CustomerOrder> {
    // fusion des lignes qui ciblent le meme produit
    const wanted = new Map<number, number>();
    for (const { productId, quantity } of dto.items) {
      wanted.set(productId, (wanted.get(productId) ?? 0) + quantity);
    }

    const orderId = await this.dataSource.transaction(async (em) => {
      if (!(await em.existsBy(Client, { id: dto.clientId }))) {
        throw new NotFoundException(`Client ${dto.clientId} introuvable`);
      }

      const ids = [...wanted.keys()].sort((a, b) => a - b); // ordre stable => pas de deadlock
      const products = await em.find(Product, {
        where: { id: In(ids) },
        lock: { mode: 'pessimistic_write' },
        order: { id: 'ASC' },
      });
      const missing = ids.filter((id) => !products.some((p) => p.id === id));
      if (missing.length) {
        throw new BadRequestException(`Produit(s) inexistant(s) : ${missing.join(', ')}`);
      }

      let totalCents = 0;
      const lines: Partial<OrderItem>[] = [];
      for (const product of products) {
        const quantity = wanted.get(product.id)!;
        if (product.stock < quantity) {
          throw new ConflictException(
            `Stock insuffisant pour "${product.name}" (demande ${quantity}, disponible ${product.stock})`,
          );
        }
        product.stock -= quantity;
        totalCents += Math.round(Number(product.price) * 100) * quantity;
        lines.push({ productId: product.id, quantity, unitPrice: product.price });
      }
      await em.save(Product, products);

      const order = await em.save(
        em.create(CustomerOrder, {
          clientId: dto.clientId,
          status: 'CREATED',
          total: (totalCents / 100).toFixed(2),
        }),
      );
      await em.save(
        OrderItem,
        lines.map((l) => em.create(OrderItem, { ...l, orderId: order.id })),
      );
      return order.id;
    });

    return this.findOne(orderId);
  }
}
