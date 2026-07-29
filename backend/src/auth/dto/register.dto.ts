import { IsEmail, IsNotEmpty, IsOptional, IsString, Length, Matches } from 'class-validator';
import { UserRole } from '../../entities/user.entity';

export class RegisterDto {
  @IsNotEmpty({ message: 'El nombre es requerido' })
  @IsString({ message: 'El nombre debe ser un texto' })
  nombre: string;

  @IsNotEmpty({ message: 'La cédula o RUC es requerida' })
  @IsString({ message: 'La cédula o RUC debe ser un texto' })
  @Length(10, 13, { message: 'La cédula debe tener 10 dígitos y el RUC 13 dígitos' })
  @Matches(/^\d+$/, { message: 'La cédula o RUC solo debe contener números' })
  cedulaRuc: string;

  @IsNotEmpty({ message: 'El correo electrónico es requerido' })
  @IsEmail({}, { message: 'El formato de correo no es válido' })
  email: string;

  @IsNotEmpty({ message: 'La contraseña es requerida' })
  @IsString()
  @Length(6, 20, { message: 'La contraseña debe tener entre 6 y 20 caracteres' })
  password: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  rol?: UserRole;
}
