import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { User } from '../users/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Transaction } from './entities/transaction.entity';
import { Account } from '../accounts/entities/account.entity';
import { Category } from '../categories/entities/category.entity';
import { TransactionType } from './types/transaction-type.enum';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly dataSource: DataSource,
  ) {}

  private async getOwnedAccountOrThrow(
    manager: EntityManager,
    accountId: number,
    userId: number,
    notFoundMessage: string = 'Account not found',
  ): Promise<Account> {
    const acc = await manager.findOne(Account, {
      where: { id: accountId, user: { id: userId } },
    });
    if (!acc) throw new NotFoundException(notFoundMessage);
    return acc;
  }

  private async getCategoryOrThrow(
    manager: EntityManager,
    categoryId: number,
    userId: number,
  ): Promise<Category> {
    const category = await manager.findOne(Category, {
      where: { id: categoryId, user: { id: userId } },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  private ensureDifferentAccounts(sourceId?: number, destinationId?: number) {
    if (
      sourceId != null &&
      destinationId != null &&
      sourceId === destinationId
    ) {
      throw new BadRequestException('Cannot transfer to the same account');
    }
  }

  private async applyBalancesFor(
    manager: EntityManager,
    type: TransactionType,
    amount: number,
    sourceAccount: Account,
    destinationAccount?: Account | null,
  ) {
    const amt = amount;
    switch (type) {
      case TransactionType.EXPENSE: {
        if (sourceAccount.balance < amt) {
          throw new BadRequestException('Insufficient funds');
        }
        sourceAccount.balance -= amt;
        await manager.save(sourceAccount);
        break;
      }
      case TransactionType.INCOME: {
        sourceAccount.balance += amt;
        await manager.save(sourceAccount);
        break;
      }
      case TransactionType.TRANSFER: {
        if (!destinationAccount) {
          throw new BadRequestException(
            'Destination account is required for transfer',
          );
        }
        if (sourceAccount.balance < amt) {
          throw new BadRequestException('Insufficient funds for transfer');
        }
        sourceAccount.balance -= amt;
        destinationAccount.balance += amt;
        await manager.save([sourceAccount, destinationAccount]);
        break;
      }
    }
  }

  private async revertBalancesFor(
    manager: EntityManager,
    type: TransactionType,
    amount: number,
    sourceAccount: Account,
    destinationAccount?: Account | null,
  ) {
    const amt = amount;
    switch (type) {
      case TransactionType.EXPENSE: {
        sourceAccount.balance += amt;
        await manager.save(sourceAccount);
        break;
      }
      case TransactionType.INCOME: {
        sourceAccount.balance -= amt;
        await manager.save(sourceAccount);
        break;
      }
      case TransactionType.TRANSFER: {
        if (!destinationAccount) {
          throw new BadRequestException(
            'Corrupted data: Transfer without destination account',
          );
        }
        sourceAccount.balance += amt;
        destinationAccount.balance -= amt;
        await manager.save([sourceAccount, destinationAccount]);
        break;
      }
    }
  }

  async create(createTransactionDto: CreateTransactionDto, user: User) {
    const {
      amount,
      type,
      sourceAccountId,
      destinationAccountId,
      categoryId,
      description,
    } = createTransactionDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const sourceAcc = await this.getOwnedAccountOrThrow(
        queryRunner.manager,
        sourceAccountId,
        user.id,
        'Source account not found',
      );

      const newTransaction = new Transaction();
      newTransaction.amount = amount;
      newTransaction.type = type;
      newTransaction.description = description;
      newTransaction.user = user;
      newTransaction.sourceAccount = sourceAcc;

      if (categoryId) {
        newTransaction.category = await this.getCategoryOrThrow(
          queryRunner.manager,
          categoryId,
          user.id,
        );
      }

      let destAcc: Account | undefined;
      if (type === TransactionType.TRANSFER) {
        if (!destinationAccountId) {
          throw new BadRequestException(
            'Destination account is required for transfer',
          );
        }
        this.ensureDifferentAccounts(sourceAccountId, destinationAccountId);
        destAcc = await this.getOwnedAccountOrThrow(
          queryRunner.manager,
          destinationAccountId,
          user.id,
          'Destination account not found',
        );
        newTransaction.destinationAccount = destAcc;
      }

      await this.applyBalancesFor(
        queryRunner.manager,
        type,
        amount,
        sourceAcc,
        destAcc,
      );

      const savedTransaction = await queryRunner.manager.save(newTransaction);

      await queryRunner.commitTransaction();

      return savedTransaction;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(id: number, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [data, total] = await this.transactionRepository.findAndCount({
      where: { user: { id } },
      relations: {
        sourceAccount: true,
        destinationAccount: true,
        category: true,
      },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: skip,
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number, userId: number) {
    const transaction = await this.transactionRepository.findOne({
      where: {
        id,
        user: { id: userId },
      },
      relations: {
        sourceAccount: true,
        destinationAccount: true,
        category: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return transaction;
  }

  async update(
    id: number,
    updateTransactionDto: UpdateTransactionDto,
    userId: number,
  ) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const transaction = await queryRunner.manager.findOne(Transaction, {
        where: { id, user: { id: userId } },
        relations: ['sourceAccount', 'destinationAccount'],
      });

      if (!transaction) throw new NotFoundException('Transaction not found');

      await this.revertBalancesFor(
        queryRunner.manager,
        transaction.type,
        transaction.amount,
        transaction.sourceAccount,
        transaction.destinationAccount,
      );

      const updatedTransaction = queryRunner.manager.merge(
        Transaction,
        transaction,
        updateTransactionDto,
      );

      if (updateTransactionDto.categoryId) {
        updatedTransaction.category = await this.getCategoryOrThrow(
          queryRunner.manager,
          updateTransactionDto.categoryId,
          userId,
        );
      }

      if (updateTransactionDto.sourceAccountId) {
        updatedTransaction.sourceAccount = await this.getOwnedAccountOrThrow(
          queryRunner.manager,
          updateTransactionDto.sourceAccountId,
          userId,
          'New source account not found',
        );
      }

      if (
        updateTransactionDto.destinationAccountId !== undefined &&
        updateTransactionDto.destinationAccountId !== null
      ) {
        updatedTransaction.destinationAccount =
          await this.getOwnedAccountOrThrow(
            queryRunner.manager,
            updateTransactionDto.destinationAccountId,
            userId,
            'New destination account not found',
          );
      }

      if (updatedTransaction.type === TransactionType.TRANSFER) {
        const srcId = updatedTransaction.sourceAccount?.id;
        const dstId = updatedTransaction.destinationAccount?.id;
        if (!dstId) throw new BadRequestException('Destination required');
        this.ensureDifferentAccounts(srcId, dstId);
      } else if (
        updateTransactionDto.type &&
        updateTransactionDto.type !== TransactionType.TRANSFER
      ) {
        updatedTransaction.destinationAccount = null;
      }

      await this.applyBalancesFor(
        queryRunner.manager,
        updatedTransaction.type,
        updatedTransaction.amount,
        updatedTransaction.sourceAccount,
        updatedTransaction.destinationAccount ?? undefined,
      );

      const result = await queryRunner.manager.save(updatedTransaction);

      await queryRunner.commitTransaction();
      return result;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async remove(id: number, userId: number) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const transaction = await queryRunner.manager.findOne(Transaction, {
        where: { id, user: { id: userId } },
        relations: { sourceAccount: true, destinationAccount: true },
      });
      if (!transaction) throw new NotFoundException('Transaction not found');

      await this.revertBalancesFor(
        queryRunner.manager,
        transaction.type,
        transaction.amount,
        transaction.sourceAccount,
        transaction.destinationAccount,
      );

      await queryRunner.manager.remove(transaction);
      await queryRunner.commitTransaction();

      return { message: 'Transaction deleted successfully' };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }
}
