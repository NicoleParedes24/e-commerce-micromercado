import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { OrderDetail } from './order-detail.entity';

export enum OrderStatus {
  PENDIENTE = 'PENDIENTE',
  COMPLETADO = 'COMPLETADO',
  CANCELADO = 'CANCELADO',
}

export enum PaymentMethod {
  EFECTIVO = 'EFECTIVO',
  TRANSFERENCIA = 'TRANSFERENCIA',
}

@Entity('pedidos')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'codigo_pedido', length: 20, unique: true })
  codigoPedido: string;

  @Column({ name: 'usuario_id' })
  usuarioId: number;

  @ManyToOne(() => User, (user) => user.pedidos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: User;

  @CreateDateColumn({ name: 'fecha_creacion', type: 'timestamp' })
  fechaCreacion: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: {
    to: (value: number) => value,
    from: (value: string) => parseFloat(value),
  }})
  total: number;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDIENTE,
  })
  estado: OrderStatus;

  @Column({
    name: 'metodo_pago',
    type: 'enum',
    enum: PaymentMethod,
    default: PaymentMethod.EFECTIVO,
  })
  metodoPago: PaymentMethod;

  @Column({ name: 'paga_con', type: 'decimal', precision: 10, scale: 2, nullable: true, transformer: {
    to: (value: number | null) => value,
    from: (value: string | null) => value ? parseFloat(value) : null,
  }})
  pagaCon: number | null;

  @Column({ name: 'cambio', type: 'decimal', precision: 10, scale: 2, nullable: true, transformer: {
    to: (value: number | null) => value,
    from: (value: string | null) => value ? parseFloat(value) : null,
  }})
  cambio: number | null;

  @Column({ name: 'tiempo_estimado', length: 100, default: 'Pendiente de confirmación' })
  tiempoEstimado: string;

  @Column({ name: 'fecha_completado', type: 'timestamp', nullable: true })
  fechaCompletado: Date | null;

  @OneToMany(() => OrderDetail, (detail) => detail.pedido, { cascade: true })
  detalles: OrderDetail[];
}
