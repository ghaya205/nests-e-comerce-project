import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

// Pas d'endpoint de suppression : voir consigne du TP.
@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @Get()
  @ApiQuery({ name: 'clientId', required: false, type: Number })
  findAll(@Query('clientId') clientId?: string) {
    const id = clientId ? Number(clientId) : undefined;
    return this.service.findAll(Number.isNaN(id) ? undefined : id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Creer une commande (transaction atomique, decrement du stock)' })
  create(@Body() dto: CreateOrderDto) {
    return this.service.create(dto);
  }
}
