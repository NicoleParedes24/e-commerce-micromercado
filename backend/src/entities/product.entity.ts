import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { OrderDetail } from './order-detail.entity';

export enum ProductStatus {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

@Entity('productos')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ name: 'unidad_medida', length: 50, default: 'Unidad' })
  unidadMedida: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: {
    to: (value: number) => value,
    from: (value: string) => parseFloat(value),
  }})
  precio: number;

  @Column({ name: 'stock_disponible', type: 'int', default: 0 })
  stockDisponible: number;

  @Column({ name: 'stock_reservado', type: 'int', default: 0 })
  stockReservado: number;

  @Column({ name: 'stock_minimo', type: 'int', default: 5 })
  stockMinimo: number;

  @Column({ name: 'stock_inicial', type: 'int', default: 0 })
  stockInicial: number;

  @Column({
    type: 'enum',
    enum: ProductStatus,
    default: ProductStatus.ACTIVO,
  })
  estado: ProductStatus;

  @Column({ name: 'imagen_url', type: 'text', nullable: true })
  imagenUrl: string;

  @OneToMany(() => OrderDetail, (detail) => detail.producto)
  detalles: OrderDetail[];
}
