import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product, ProductStatus } from '../entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async create(dto: CreateProductDto): Promise<Product> {
    const newProduct = this.productRepository.create({
      nombre: dto.nombre,
      descripcion: dto.descripcion || '',
      unidadMedida: dto.unidadMedida || 'Unidad',
      precio: dto.precio,
      stockDisponible: dto.stockDisponible ?? 0,
      stockInicial: dto.stockInicial ?? dto.stockDisponible ?? 0,
      stockMinimo: dto.stockMinimo ?? 5,
      imagenUrl: dto.imagenUrl || '',
      estado: ProductStatus.ACTIVO,
    });
    return this.productRepository.save(newProduct);
  }

  // Obtener productos activos (para el catálogo del cliente)
  async findAllActive(): Promise<Product[]> {
    return this.productRepository.find({
      where: { estado: ProductStatus.ACTIVO },
      order: { nombre: 'ASC' },
    });
  }

  // Obtener todos los productos (para el panel del administrador)
  async findAll(): Promise<Product[]> {
    return this.productRepository.find({
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }
    return product;
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    
    // Combinar los campos enviados en el DTO
    if (dto.nombre !== undefined) product.nombre = dto.nombre;
    if (dto.descripcion !== undefined) product.descripcion = dto.descripcion;
    if (dto.unidadMedida !== undefined) product.unidadMedida = dto.unidadMedida;
    if (dto.precio !== undefined) product.precio = dto.precio;
    if (dto.stockDisponible !== undefined) product.stockDisponible = dto.stockDisponible;
    if (dto.stockMinimo !== undefined) product.stockMinimo = dto.stockMinimo;
    if (dto.stockInicial !== undefined) product.stockInicial = dto.stockInicial;
    if (dto.imagenUrl !== undefined) product.imagenUrl = dto.imagenUrl;
    if (dto.estado !== undefined) product.estado = dto.estado;

    return this.productRepository.save(product);
  }

  // Borrado Lógico: cambia estado a INACTIVO
  async disable(id: number): Promise<Product> {
    const product = await this.findOne(id);
    product.estado = ProductStatus.INACTIVO;
    return this.productRepository.save(product);
  }

  // Ajuste Manual de Stock: suma stock disponible
  async adjustStock(id: number, dto: AdjustStockDto): Promise<Product> {
    const product = await this.findOne(id);
    product.stockDisponible += dto.cantidad;
    return this.productRepository.save(product);
  }

  // Obtener alertas de stock bajo
  async findLowStock(): Promise<Product[]> {
    return this.productRepository
      .createQueryBuilder('product')
      .where('product.estado = :status', { status: ProductStatus.ACTIVO })
      .andWhere('product.stockDisponible <= product.stockMinimo')
      .orderBy('product.stockDisponible', 'ASC')
      .getMany();
  }
}
