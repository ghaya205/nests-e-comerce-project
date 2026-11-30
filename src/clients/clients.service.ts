import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from './entities/client.entity.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { UpdateClientDto } from './dto/update-client.dto.js';
import { rethrowDbError } from '../common/db-errors.js';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client) private readonly repo: Repository<Client>,
  ) {}

  findAll(): Promise<Client[]> {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  async findOne(id: number): Promise<Client> {
    const client = await this.repo.findOne({
      where: { id },
      relations: { orders: true },
    });
    if (!client) throw new NotFoundException(`Client ${id} introuvable`);
    return client;
  }

  async create(dto: CreateClientDto): Promise<Client> {
    try {
      return await this.repo.save(this.repo.create(dto));
    } catch (e) {
      rethrowDbError(e, 'Email deja utilise');
    }
  }

  async update(id: number, dto: UpdateClientDto): Promise<Client> {
    await this.findOne(id);
    try {
      await this.repo.update(id, dto);
    } catch (e) {
      rethrowDbError(e, 'Email deja utilise');
    }
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    try {
      await this.repo.delete(id);
    } catch (e) {
      rethrowDbError(e, 'Client avec commandes : suppression impossible');
    }
  }
}
