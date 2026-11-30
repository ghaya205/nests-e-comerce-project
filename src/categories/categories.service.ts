import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { rethrowDbError } from '../common/db-errors.js';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private readonly repo: Repository<Category>,
  ) {}

  findAll(): Promise<Category[]> {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  async findOne(id: number): Promise<Category> {
    const category = await this.repo.findOne({
      where: { id },
      relations: { products: true },
    });
    if (!category) throw new NotFoundException(`Categorie ${id} introuvable`);
    return category;
  }

  async create(dto: CreateCategoryDto): Promise<Category> {
    try {
      return await this.repo.save(this.repo.create(dto));
    } catch (e) {
      rethrowDbError(e, 'Nom de categorie deja utilise');
    }
  }

  async update(id: number, dto: UpdateCategoryDto): Promise<Category> {
    await this.findOne(id);
    try {
      await this.repo.update(id, dto);
    } catch (e) {
      rethrowDbError(e, 'Nom de categorie deja utilise');
    }
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    try {
      await this.repo.delete(id);
    } catch (e) {
      rethrowDbError(e, 'Categorie non vide : des produits y sont rattaches');
    }
  }
}
