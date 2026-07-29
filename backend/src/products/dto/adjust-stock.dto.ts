import { IsInt, IsNotEmpty, IsPositive } from 'class-validator';

export class AdjustStockDto {
  @IsNotEmpty({ message: 'La cantidad de ajuste es requerida' })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @IsPositive({ message: 'La cantidad de ajuste debe ser un número positivo (mayor a 0)' })
  cantidad: number;
}
