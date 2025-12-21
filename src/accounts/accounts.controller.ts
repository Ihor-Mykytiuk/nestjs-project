import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UseGuards,
  Param,
  Delete,
  Patch,
} from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateAccountDto } from './dto/update-account.dto';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new account' })
  create(@Body() createAccountDto: CreateAccountDto, @Req() req: any) {
    const userId = req.user.userId;
    return this.accountsService.create(createAccountDto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all accounts of the user' })
  findAll(@Req() req: any) {
    const userId = req.user.userId;
    return this.accountsService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an account by id' })
  findOne(@Param('id') id: string, @Req() req: any) {
    const userId = req.user.userId;
    return this.accountsService.findOne(+id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an account' })
  update(
    @Param('id') id: string,
    @Body() updateAccountDto: UpdateAccountDto,
    @Req() req,
  ) {
    const userId = req.user.userId;
    return this.accountsService.update(+id, updateAccountDto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an account' })
  remove(@Param('id') id: string, @Req() req) {
    const userId = req.user.userId;
    return this.accountsService.remove(+id, userId);
  }
}
