import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './entities/user.entity';
import { Product, ProductStatus } from './entities/product.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AppService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  getHello(): string {
    return 'Servidor Comercial Otavalo API activo.';
  }

  async onModuleInit() {
    await this.seedUsers();
    await this.seedProducts();
  }

  private async seedUsers() {
    const userCount = await this.userRepository.count();
    if (userCount === 0) {
      console.log('Sembrando usuarios por defecto...');
      const salt = await bcrypt.genSalt(10);

      // Crear Admin
      const admin = this.userRepository.create({
        nombre: 'Administrador Otavalo',
        cedulaRuc: '1002345678001',
        email: 'admin@otavalo.com',
        passwordHash: await bcrypt.hash('admin123', salt),
        telefono: '0998887766',
        rol: UserRole.ADMIN,
      });

      // Crear Cliente
      const client = this.userRepository.create({
        nombre: 'Nicole Paredes',
        cedulaRuc: '1004567890',
        email: 'cliente@otavalo.com',
        passwordHash: await bcrypt.hash('cliente123', salt),
        telefono: '0991112233',
        rol: UserRole.CLIENTE,
      });

      await this.userRepository.save([admin, client]);
      console.log('Usuarios sembrados:');
      console.log('  Admin: admin@otavalo.com / admin123');
      console.log('  Cliente: cliente@otavalo.com / cliente123');
    }
  }

  private async seedProducts() {
    const productCount = await this.productRepository.count();
    if (productCount === 0) {
      console.log('Sembrando catálogo de productos por defecto...');

      const sampleProducts = [
        {
          nombre: 'Café de Loja Molido Pasado (450g)',
          descripcion: 'Café gourmet de altura, aroma intenso y notas de chocolate amargo, cultivado en Loja.',
          unidadMedida: 'Unidad',
          precio: 5.50,
          stockDisponible: 25,
          stockReservado: 0,
          stockMinimo: 5,
          estado: ProductStatus.ACTIVO,
          imagenUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&q=80&w=400',
        },
        {
          nombre: 'Chocolate Otavaleño Artesanal (100g)',
          descripcion: 'Barra de chocolate gourmet 70% cacao orgánico elaborado por artesanos de Otavalo.',
          unidadMedida: 'Unidad',
          precio: 3.25,
          stockDisponible: 4, // Generará alerta ya que stockMinimo es 5 por defecto
          stockReservado: 0,
          stockMinimo: 5,
          estado: ProductStatus.ACTIVO,
          imagenUrl: 'https://images.unsplash.com/photo-1548907040-4d42b52125ca?auto=format&fit=crop&q=80&w=400',
        },
        {
          nombre: 'Detergente Líquido Floral (3L)',
          descripcion: 'Fórmula concentrada con fragancia a flores silvestres para todo tipo de ropa.',
          unidadMedida: 'Litro',
          precio: 8.90,
          stockDisponible: 12,
          stockReservado: 0,
          stockMinimo: 5,
          estado: ProductStatus.ACTIVO,
          imagenUrl: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&q=80&w=400',
        },
        {
          nombre: 'Desinfectante Multiusos Lavanda (1L)',
          descripcion: 'Desinfectante y limpiador de pisos con aroma relajante a lavanda. Elimina el 99.9% de gérmenes.',
          unidadMedida: 'Litro',
          precio: 2.10,
          stockDisponible: 60,
          stockReservado: 0,
          stockMinimo: 8,
          estado: ProductStatus.ACTIVO,
          imagenUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=400',
        },
        {
          nombre: 'Aceite de Girasol Superior (1L)',
          descripcion: 'Aceite vegetal refinado, ideal para cocinar sano y libre de colesterol.',
          unidadMedida: 'Litro',
          precio: 4.20,
          stockDisponible: 15,
          stockReservado: 0,
          stockMinimo: 5,
          estado: ProductStatus.ACTIVO,
          imagenUrl: 'https://images.unsplash.com/photo-1471193945509-9ad0617afabf?auto=format&fit=crop&q=80&w=400',
        },
        {
          nombre: 'Juego de Vasos de Vidrio (6 unidades)',
          descripcion: 'Set de vasos elegantes y resistentes de vidrio templado para bebidas frías.',
          unidadMedida: 'Unidad',
          precio: 12.00,
          stockDisponible: 3, // Generará alerta
          stockReservado: 0,
          stockMinimo: 5,
          estado: ProductStatus.ACTIVO,
          imagenUrl: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=400',
        },
      ];

      await this.productRepository.save(
        sampleProducts.map((p) => this.productRepository.create(p)),
      );
      console.log('Catálogo de productos sembrado con éxito.');
    }
  }
}
