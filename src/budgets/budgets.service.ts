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
import { Transaction } from '../transactions/entities/transaction.entity';
import { TransactionType } from '../transactions/types/transaction-type.enum';

@Injectable()
export class BudgetsService {
  constructor(
    @InjectRepository(Budget)
    private readonly budgetRepository: Repository<Budget>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
  ) {}

  private getMonthRange(year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    return { startDate, endDate };
  }

  private async getSpentAmount(
    userId: number,
    year: number,
    month: number,
    categoryId: number | null,
  ): Promise<number> {
    const { startDate, endDate } = this.getMonthRange(year, month);

    const query = this.transactionRepository
      .createQueryBuilder('t')
      .select('SUM(t.amount)', 'total')
      .where('t.user = :userId', { userId })
      .andWhere('t.createdAt BETWEEN :start AND :end', {
        start: startDate,
        end: endDate,
      })
      .andWhere('t.type = :type', { type: TransactionType.EXPENSE });

    if (categoryId) {
      query.andWhere('t.category = :categoryId', { categoryId });
    } else {
      // Якщо це Загальний бюджет (categoryId == null) - ми НЕ ставимо фільтр.
      // Тобто рахуємо ВСІ витрати юзера за місяць.
    }

    const result = await query.getRawOne();
    return Number(result.total) || 0;
  }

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

    const budgets = await this.budgetRepository.find({
      where: {
        user: { id: userId },
        year: targetYear,
        month: targetMonth,
      },
      relations: { category: true },
      order: { amount: 'DESC' },
    });

    const result = await Promise.all(
      budgets.map(async (budget) => {
        const spentCents = await this.getSpentAmount(
          userId,
          budget.year,
          budget.month,
          budget.category ? budget.category.id : null,
        );

        const limit = budget.amount / 100;
        const spent = spentCents / 100;
        const remaining = limit - spent;

        let percentage = 0;
        if (limit > 0) {
          percentage = Math.round((spent / limit) * 100);
        }

        return {
          id: budget.id,
          title: budget.category ? budget.category.title : 'Загальний бюджет',
          year: budget.year,
          month: budget.month,
          amount: limit,
          spent: spent,
          remaining: remaining,
          percentage: percentage,
        };
      }),
    );

    return result;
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
