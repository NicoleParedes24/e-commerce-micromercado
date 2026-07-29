import { IsNotEmpty, IsString, Length } from 'class-validator';

export class UpdatePrepTimeDto {
  @IsNotEmpty({ message: 'El tiempo estimado de retiro es requerido' })
  @IsString()
  @Length(1, 100, { message: 'El tiempo estimado debe tener entre 1 y 100 caracteres' })
  tiempoEstimado: string;
}
