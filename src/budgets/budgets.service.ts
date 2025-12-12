import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { UpdateBudgetDto } from './dto/update-budget.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Budget } from './entities/budget.entity';
import { Repository, IsNull } from 'typeorm';
import { Category } from '../categories/entities/category.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class BudgetsService {
  constructor(
    @InjectRepository(Budget)
    private readonly budgetRepository: Repository<Budget>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async create(createBudgetDto: CreateBudgetDto, userId: number) {
    const { categoryId, amount, year, month } = createBudgetDto;

    const now = new Date();
    const currentYear = year || now.getFullYear();
    const currentMonth = month || now.getMonth() + 1;

    const budget = new Budget();

    budget.user = { id: userId } as User;

    budget.amount = amount;
    budget.year = currentYear;
    budget.month = currentMonth;

    if (categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: categoryId, user: { id: userId } },
      });

      if (!category) {
        throw new NotFoundException('Category not found');
      }
      budget.category = category;
    } else {
      budget.category = null;
    }

    const existingBudget = await this.budgetRepository.findOne({
      where: {
        user: { id: userId },
        year: currentYear,
        month: currentMonth,
        category: categoryId ? { id: categoryId } : IsNull(),
      },
    });

    if (existingBudget) {
      throw new BadRequestException(
        `Budget for this category (or general) already exists for ${currentMonth}/${currentYear}`,
      );
    }

    return this.budgetRepository.save(budget);
  }

  async findAll(userId: number, year?: number, month?: number) {
    const now = new Date();
    const targetYear = year || now.getFullYear();
    const targetMonth = month || now.getMonth() + 1;

    return this.budgetRepository.find({
      where: {
        user: { id: userId },
        year: targetYear,
        month: targetMonth,
      },
      relations: {
        category: true,
      },
      order: {
        amount: 'DESC',
      },
    });
  }

  findOne(id: number) {
    return `This action returns a #${id} budget`;
  }

  update(id: number, updateBudgetDto: UpdateBudgetDto) {
    return `This action updates a #${id} budget`;
  }

  remove(id: number) {
    return `This action removes a #${id} budget`;
  }
}
