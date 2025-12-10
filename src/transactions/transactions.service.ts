import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { User } from '../users/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Transaction, TransactionType } from './entities/transaction.entity';
import { Account } from '../accounts/entities/account.entity';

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

  findAll() {
    return `This action returns all transactions`;
  }

  findOne(id: number) {
    return `This action returns a #${id} transaction`;
  }

  update(id: number, updateTransactionDto: UpdateTransactionDto) {
    return `This action updates a #${id} transaction`;
  }

  remove(id: number) {
    return `This action removes a #${id} transaction`;
  }
}
