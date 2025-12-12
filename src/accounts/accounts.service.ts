import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Account } from './entities/account.entity';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly userService: UsersService,
  ) {}
  async create(
    createAccountDto: CreateAccountDto,
    userId: number,
  ): Promise<Account> {
    const user = await this.userService.findOne(userId);

    const newAccount = this.accountRepository.create({
      ...createAccountDto,
      user: user,
    });

    return this.accountRepository.save(newAccount);
  }

  async findAll(userId: number): Promise<Account[]> {
    return this.accountRepository.find({
      where: {
        user: { id: userId },
      },
    });
  }

  async findOne(id: number, userId: number): Promise<Account> {
    const account = await this.accountRepository.findOne({
      where: {
        id: id,
        user: { id: userId },
      },
    });

    if (!account) {
      throw new NotFoundException(`Account with ID ${id} not found.`);
    }

    return account;
  }

  async update(id: number, updateAccountDto: UpdateAccountDto, userId: number) {
    const account = await this.findOne(id, userId);
    this.accountRepository.merge(account, updateAccountDto);
    return this.accountRepository.save(account);
  }

  async remove(id: number, userId: number) {
    const account = await this.findOne(id, userId);
    await this.accountRepository.remove(account);
    return { message: `Account with ID ${id} successfully removed.` };
  }
}
