import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { BudgetsService } from './budgets.service';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { UpdateBudgetDto } from './dto/update-budget.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new budget' })
  create(@Body() createBudgetDto: CreateBudgetDto, @Req() req) {
    return this.budgetsService.create(createBudgetDto, +req.user.userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all budgets with optional filtering' })
  @ApiQuery({ name: 'year', required: false, type: Number })
  @ApiQuery({ name: 'month', required: false, type: Number })
  findAll(
    @Req() req,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ) {
    return this.budgetsService.findAll(
      +req.user.userId,
      year ? +year : undefined,
      month ? +month : undefined,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a budget by id' })
  findOne(@Param('id') id: string) {
    return this.budgetsService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a budget' })
  update(@Param('id') id: string, @Body() updateBudgetDto: UpdateBudgetDto) {
    return this.budgetsService.update(+id, updateBudgetDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a budget' })
  remove(@Param('id') id: string) {
    return this.budgetsService.remove(+id);
  }
}
