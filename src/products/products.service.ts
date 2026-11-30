import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { Product } from './entities/product.entity.js';
import { Category } from '../categories/entities/category.entity.js';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly repo: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  findAll(categoryId?: number, search?: string): Promise<Product[]> {
    return this.repo.find({
      where: {
        ...(categoryId ? { categoryId } : {}),
        ...(search ? { name: ILike(`%${search}%`) } : {}),
      },
      relations: { category: true },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.repo.findOne({
      where: { id },
      relations: { category: true },
    });
    if (!product) throw new NotFoundException(`Produit ${id} introuvable`);
    return product;
  }

  private async assertCategory(categoryId: number): Promise<void> {
    if (!(await this.categories.existsBy({ id: categoryId }))) {
      throw new BadRequestException(`Categorie ${categoryId} inexistante`);
    }
  }

  async create(dto: CreateProductDto): Promise<Product> {
    await this.assertCategory(dto.categoryId);
    const product = await this.repo.save(
      this.repo.create({
        name: dto.name,
        price: dto.price.toFixed(2),
        stock: dto.stock,
        categoryId: dto.categoryId,
      }),
    );
    return this.findOne(product.id);
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    if (dto.categoryId !== undefined) await this.assertCategory(dto.categoryId);
    const { price, ...rest } = dto;
    // on retire la relation chargee pour que categoryId soit pris en compte
    const { category: _category, ...base } = product;
    await this.repo.save({
      ...base,
      ...rest,
      ...(price !== undefined ? { price: price.toFixed(2) } : {}),
    });
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    await this.repo.delete(id); // RESTRICT : refuse si deja commande (409)
  }
}
