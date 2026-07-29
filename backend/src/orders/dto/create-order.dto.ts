import { IsArray, IsEnum, IsNotEmpty, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '../../entities/order.entity';

export class OrderItemDto {
  @IsNotEmpty({ message: 'El ID del producto es requerido' })
  @IsNumber()
  productoId: number;

  @IsNotEmpty({ message: 'La cantidad es requerida' })
  @IsNumber()
  @Min(1, { message: 'La cantidad mínima por producto es 1' })
  cantidad: number;
}

export class CreateOrderDto {
  @IsNotEmpty({ message: 'El ID de usuario es requerido' })
  @IsNumber()
  usuarioId: number;

  @IsNotEmpty({ message: 'El método de pago es requerido' })
  @IsEnum(PaymentMethod, { message: 'Método de pago no válido' })
  metodoPago: PaymentMethod;

  @IsOptional()
  @IsNumber()
  @Min(0)
  pagaCon?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cambio?: number;

  @IsNotEmpty({ message: 'El pedido debe contener al menos un producto' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
