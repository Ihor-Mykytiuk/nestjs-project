import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import { Repository } from 'typeorm';
import { CategoryPreset } from './entities/category-preset.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(CategoryPreset)
    private readonly presetRepository: Repository<CategoryPreset>,
  ) {}

  async createDefaultCategories(userId: number) {
    const presets = await this.presetRepository.find();

    if (presets.length === 0) return;

    const newCategories = presets.map((preset) => ({
      title: preset.title,
      transactionType: preset.transactionType,
      user: { id: userId },
    }));

    await this.categoryRepository.save(newCategories);
  }

  async create(createCategoryDto: CreateCategoryDto, userId: number) {
    const { title, transactionType } = createCategoryDto;

    const isExist = await this.categoryRepository.findOne({
      where: {
        user: { id: userId },
        title,
        transactionType,
      },
    });

    if (isExist) {
      throw new BadRequestException('Category with this name already exists');
    }

    const newCategory = {
      title,
      transactionType,
      user: { id: userId },
    };

    return await this.categoryRepository.save(newCategory);
  }

  async findAll(userId: number) {
    return await this.categoryRepository.find({
      where: { user: { id: userId } },
      order: { title: 'ASC' },
    });
  }

  async findOne(id: number, userId: number) {
    const category = await this.categoryRepository.findOne({
      where: { id, user: { id: userId } },
    });

    if (!category) throw new NotFoundException('Category not found');

    return category;
  }

  async update(
    id: number,
    updateCategoryDto: UpdateCategoryDto,
    userId: number,
  ) {
    await this.findOne(id, userId);
    return await this.categoryRepository.update(id, updateCategoryDto);
  }

  async remove(id: number, userId: number) {
    await this.findOne(id, userId);
    return await this.categoryRepository.delete(id);
  }
}
