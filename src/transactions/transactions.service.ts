import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { User } from '../users/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Transaction } from './entities/transaction.entity';
import { Account } from '../accounts/entities/account.entity';
import { TransactionType } from './types/transaction-type.enum';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly dataSource: DataSource,
  ) {}
  async create(createTransactionDto: CreateTransactionDto, user: User) {
    const { amount, type, sourceAccountId, destinationAccountId, description } =
      createTransactionDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const sourceAcc = await queryRunner.manager.findOne(Account, {
        where: { id: sourceAccountId, user: { id: user.id } },
      });

      if (!sourceAcc) {
        throw new NotFoundException('Source account not found');
      }

      const newTransaction = new Transaction();
      newTransaction.amount = amount;
      newTransaction.type = type;
      newTransaction.description = description;
      newTransaction.user = user;
      newTransaction.sourceAccount = sourceAcc;

      switch (type) {
        case TransactionType.EXPENSE:
          if (Number(sourceAcc.balance) < amount) {
            throw new BadRequestException('Insufficient funds');
          }
          sourceAcc.balance = Number(sourceAcc.balance) - amount;
          break;

        case TransactionType.INCOME:
          sourceAcc.balance = Number(sourceAcc.balance) + amount;
          break;

        case TransactionType.TRANSFER: {
          if (!destinationAccountId) {
            throw new BadRequestException(
              'Destination account is required for transfer',
            );
          }
          if (sourceAccountId === destinationAccountId) {
            throw new BadRequestException(
              'Cannot transfer to the same account',
            );
          }

          const destAcc = await queryRunner.manager.findOne(Account, {
            where: { id: destinationAccountId, user: { id: user.id } },
          });

          if (!destAcc) {
            throw new NotFoundException('Destination account not found');
          }

          if (Number(sourceAcc.balance) < amount) {
            throw new BadRequestException('Insufficient funds for transfer');
          }

          sourceAcc.balance = Number(sourceAcc.balance) - amount;
          destAcc.balance = Number(destAcc.balance) + amount;

          await queryRunner.manager.save(destAcc);
          newTransaction.destinationAccount = destAcc;
          break;
        }
      }

      await queryRunner.manager.save(sourceAcc);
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
        category: true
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

      const { type, amount, sourceAccount, destinationAccount } = transaction;

      switch (type) {
        case TransactionType.EXPENSE:
          sourceAccount.balance =
            Number(sourceAccount.balance) + Number(amount);
          await queryRunner.manager.save(sourceAccount);
          break;
        case TransactionType.INCOME:
          sourceAccount.balance =
            Number(sourceAccount.balance) - Number(amount);
          await queryRunner.manager.save(sourceAccount);
          break;
        case TransactionType.TRANSFER:
          if (!destinationAccount) {
            throw new BadRequestException(
              'Corrupted data: Transfer without destination account',
            );
          }
          sourceAccount.balance =
            Number(sourceAccount.balance) + Number(amount);
          destinationAccount.balance =
            Number(destinationAccount.balance) - Number(amount);
          await queryRunner.manager.save([sourceAccount, destinationAccount]);
          break;
      }

      const updatedTransaction = queryRunner.manager.merge(
        Transaction,
        transaction,
        updateTransactionDto,
      );

      if (updateTransactionDto.sourceAccountId) {
        const newSource = await queryRunner.manager.findOne(Account, {
          where: { id: updateTransactionDto.sourceAccountId },
        });
        if (!newSource)
          throw new NotFoundException('New source account not found');
        updatedTransaction.sourceAccount = newSource;
      }

      if (updateTransactionDto.destinationAccountId) {
        const newDest = await queryRunner.manager.findOne(Account, {
          where: { id: updateTransactionDto.destinationAccountId },
        });
        if (!newDest)
          throw new NotFoundException('New destination account not found');
        updatedTransaction.destinationAccount = newDest;
      }

      const newAmount = Number(updatedTransaction.amount);
      const newSource = updatedTransaction.sourceAccount;
      const newDest = updatedTransaction.destinationAccount;

      switch (updatedTransaction.type) {
        case TransactionType.EXPENSE:
          if (Number(newSource.balance) < newAmount) {
            throw new BadRequestException('Insufficient funds for update');
          }
          newSource.balance = Number(newSource.balance) - newAmount;
          await queryRunner.manager.save(newSource);
          break;

        case TransactionType.INCOME:
          newSource.balance = Number(newSource.balance) + newAmount;
          await queryRunner.manager.save(newSource);
          break;

        case TransactionType.TRANSFER:
          if (!newDest) throw new BadRequestException('Destination required');
          if (Number(newSource.balance) < newAmount) {
            throw new BadRequestException('Insufficient funds for update');
          }
          newSource.balance = Number(newSource.balance) - newAmount;
          newDest.balance = Number(newDest.balance) + newAmount;
          await queryRunner.manager.save([newSource, newDest]);
          break;
      }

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
        relations: {
          sourceAccount: true,
          destinationAccount: true,
        },
      });

      if (!transaction) {
        throw new NotFoundException('Transaction not found');
      }

      const { type, amount, sourceAccount, destinationAccount } = transaction;

      switch (type) {
        case TransactionType.EXPENSE:
          sourceAccount.balance =
            Number(sourceAccount.balance) + Number(amount);
          await queryRunner.manager.save(sourceAccount);
          break;

        case TransactionType.INCOME:
          sourceAccount.balance =
            Number(sourceAccount.balance) - Number(amount);
          await queryRunner.manager.save(sourceAccount);
          break;

        case TransactionType.TRANSFER:
          if (!destinationAccount) {
            throw new BadRequestException(
              'Transaction data corrupted: missing destination account for transfer',
            );
          }
          sourceAccount.balance =
            Number(sourceAccount.balance) + Number(amount);
          destinationAccount.balance =
            Number(destinationAccount.balance) - Number(amount);

          await queryRunner.manager.save([sourceAccount, destinationAccount]);
          break;
      }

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
