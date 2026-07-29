import { Injectable, ConflictException, UnauthorizedException, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { User, UserRole } from '../entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async onModuleInit() {
    try {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash('admin', salt);

      let admin = await this.userRepository.findOne({ where: { email: 'admin@otavalo.com' } });
      if (!admin) {
        admin = this.userRepository.create({
          nombre: 'Administrador Otavalo',
          cedulaRuc: '1000000000',
          email: 'admin@otavalo.com',
          passwordHash,
          telefono: '0999999999',
          rol: UserRole.ADMIN,
        } as DeepPartial<User>);
        await this.userRepository.save(admin);
        console.log('✔ Usuario Administrador creado (admin@otavalo.com / admin)');
      } else {
        // Asegurar que la contraseña sea siempre 'admin'
        admin.passwordHash = passwordHash;
        await this.userRepository.save(admin);
        console.log('✔ Contraseña de Administrador actualizada a: admin');
      }
    } catch (e) {
      console.error('Error al inicializar admin:', e);
    }
  }

  async register(dto: RegisterDto): Promise<Omit<User, 'passwordHash'>> {
    // Verificar si el correo ya existe
    const existingUserByEmail = await this.userRepository.findOne({ where: { email: dto.email } });
    if (existingUserByEmail) {
      throw new ConflictException('El correo electrónico ya se encuentra registrado');
    }

    // Verificar si la cédula/RUC ya existe
    const existingUserByCedula = await this.userRepository.findOne({ where: { cedulaRuc: dto.cedulaRuc } });
    if (existingUserByCedula) {
      throw new ConflictException('La cédula o RUC ya se encuentra registrada');
    }

    // Encriptar contraseña
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    // Crear usuario
    const newUser = this.userRepository.create({
      nombre: dto.nombre,
      cedulaRuc: dto.cedulaRuc,
      email: dto.email,
      passwordHash,
      telefono: dto.telefono || null,
      rol: dto.rol || UserRole.CLIENTE,
    } as DeepPartial<User>);

    const savedUser = await this.userRepository.save(newUser);

    // Retornar usuario sin passwordHash
    const { passwordHash: _, ...result } = savedUser;
    return result;
  }

  async login(dto: LoginDto): Promise<Omit<User, 'passwordHash'>> {
    const user = await this.userRepository.findOne({ where: { email: dto.email } });
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const { passwordHash: _, ...result } = user;
    return result;
  }

  async findById(id: number): Promise<Omit<User, 'passwordHash'>> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const { passwordHash: _, ...result } = user;
    return result;
  }
}
