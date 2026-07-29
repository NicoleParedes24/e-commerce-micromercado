import { IsEnum, IsNumber, IsOptional, IsPositive, IsString, Min } from 'class-validator';
import { ProductStatus } from '../../entities/product.entity';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsString()
  unidadMedida?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive({ message: 'El precio debe ser positivo' })
  precio?: number;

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

  @IsOptional()
  @IsEnum(ProductStatus)
  estado?: ProductStatus;
}
