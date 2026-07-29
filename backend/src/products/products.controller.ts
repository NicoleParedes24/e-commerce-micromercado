import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  // Todos los productos (para Admin)
  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  // Solo productos activos (para Cliente)
  @Get('active')
  findAllActive() {
    return this.productsService.findAllActive();
  }

  // Alertas de stock bajo
  @Get('low-stock')
  findLowStock() {
    return this.productsService.findLowStock();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  // Borrado Lógico
  @Delete(':id')
  disable(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.disable(id);
  }

  // Ajuste manual de stock (reabastecimiento)
  @Post(':id/adjust-stock')
  adjustStock(@Param('id', ParseIntPipe) id: number, @Body() dto: AdjustStockDto) {
    return this.productsService.adjustStock(id, dto);
  }
}
