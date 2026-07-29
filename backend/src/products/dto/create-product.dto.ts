import { IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Min } from 'class-validator';

export class CreateProductDto {
  @IsNotEmpty({ message: 'El nombre del producto es requerido' })
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsString()
  unidadMedida?: string;

  @IsNotEmpty({ message: 'El precio es requerido' })
  @IsNumber({}, { message: 'El precio debe ser un número' })
  @IsPositive({ message: 'El precio debe ser un número positivo' })
  precio: number;

  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'El stock disponible no puede ser negativo' })
  stockDisponible?: number;

  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'El stock mínimo no puede ser negativo' })
  stockMinimo?: number;

  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'El stock inicial no puede ser negativo' })
  stockInicial?: number;

  @IsOptional()
  @IsString()
  imagenUrl?: string;
}
