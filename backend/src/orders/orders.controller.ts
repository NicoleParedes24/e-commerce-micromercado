import { Controller, Get, Post, Put, Body, Param, Query, ParseIntPipe } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdatePrepTimeDto } from './dto/update-prep-time.dto';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // Crear pedido
  @Post()
  createOrder(@Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(dto);
  }

  // Crear venta presencial en mostrador (POS)
  @Post('venta-presencial')
  createPresentialSale(@Body() dto: CreateSaleDto) {
    return this.ordersService.createPresentialSale(dto);
  }

  // Todos los pedidos (Admin)
  @Get()
  findAll() {
    return this.ordersService.findAll();
  }

  // Métricas del Dashboard (Admin)
  @Get('dashboard')
  getDashboardMetrics() {
    return this.ordersService.getDashboardMetrics();
  }

  // Reporte de Ventas por Fechas
  @Get('report')
  getSalesReport(
    @Query('start') start: string,
    @Query('end') end: string,
  ) {
    return this.ordersService.getSalesReport(start, end);
  }

  // Tendencia de Ventas (últimos 7 días)
  @Get('sales-trend')
  getSalesTrend() {
    return this.ordersService.getSalesTrend();
  }

  // Buscar pedidos por código o cédula
  @Get('search')
  search(@Query('term') term: string) {
    return this.ordersService.search(term);
  }

  // Pedidos de un cliente específico
  @Get('user/:userId')
  findByUser(@Param('userId', ParseIntPipe) userId: number) {
    return this.ordersService.findByUser(userId);
  }

  // Completar pedido (pago y retiro presencial)
  @Post(':id/complete')
  completeOrder(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.completeOrder(id);
  }

  // Cancelar pedido
  @Post(':id/cancel')
  cancelOrder(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.cancelOrder(id);
  }

  // Asignar o cambiar tiempo estimado de preparación
  @Put(':id/prep-time')
  updatePrepTime(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePrepTimeDto,
  ) {
    return this.ordersService.updatePrepTime(id, dto.tiempoEstimado);
  }
}
