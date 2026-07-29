import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Between } from 'typeorm';
import { Order, OrderStatus, PaymentMethod } from '../entities/order.entity';
import { OrderDetail } from '../entities/order-detail.entity';
import { Product, ProductStatus } from '../entities/product.entity';
import { User } from '../entities/user.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateSaleDto } from './dto/create-sale.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  // 1. Crear Pedido (Reserva de stock transaccional)
  async createOrder(dto: CreateOrderDto): Promise<Order> {
    return this.dataSource.transaction(async (entityManager) => {

      // Generar código único alfanumérico
      const randomDigits = Math.floor(100000 + Math.random() * 900000);
      const codigoPedido = `ORD-${randomDigits}`;

      let total = 0;
      const orderDetails: OrderDetail[] = [];

      // Validar y reservar stock para cada producto
      for (const item of dto.items) {
        // SELECT FOR UPDATE: bloqueo pesimista para evitar sobreventas concurrentes
        const product = await entityManager.findOne(Product, {
          where: { id: item.productoId, estado: ProductStatus.ACTIVO },
          lock: { mode: 'pessimistic_write' },
        });

        if (!product) {
          throw new NotFoundException(`El producto con ID ${item.productoId} no está activo o no existe`);
        }

        if (product.stockDisponible < item.cantidad) {
          throw new BadRequestException(
            `Stock insuficiente para "${product.nombre}". Disponible: ${product.stockDisponible}, solicitado: ${item.cantidad}`,
          );
        }

        // Mapeo de Stock: disminuye disponible, aumenta reservado
        product.stockDisponible -= item.cantidad;
        product.stockReservado += item.cantidad;
        await entityManager.save(Product, product);

        // Calcular subtotal
        const subtotal = product.precio * item.cantidad;
        total += subtotal;

        // Crear detalle
        const detail = entityManager.create(OrderDetail, {
          productoId: product.id,
          cantidad: item.cantidad,
          precioUnitario: product.precio,
          subtotal: subtotal,
        });
        orderDetails.push(detail);
      }

      // Validar efectivo y vuelto si aplica
      let pagaCon = dto.pagaCon ?? null;
      let cambio = dto.cambio ?? null;
      if (dto.metodoPago === PaymentMethod.EFECTIVO && pagaCon !== null) {
        if (pagaCon < total) {
          throw new BadRequestException(
            `El monto de pago ($${pagaCon}) es menor al total del pedido ($${total.toFixed(2)})`,
          );
        }
        cambio = pagaCon - total;
      }

      // Crear el pedido
      const newOrder = entityManager.create(Order, {
        codigoPedido,
        usuarioId: dto.usuarioId,
        total,
        estado: OrderStatus.PENDIENTE,
        metodoPago: dto.metodoPago,
        pagaCon,
        cambio,
        tiempoEstimado: 'Pendiente de confirmación',
      });

      const savedOrder = await entityManager.save(Order, newOrder);

      // Asignar el pedido a los detalles y guardarlos
      for (const detail of orderDetails) {
        detail.pedidoId = savedOrder.id;
        await entityManager.save(OrderDetail, detail);
      }

      const createdOrder = await entityManager.findOne(Order, {
        where: { id: savedOrder.id },
        relations: {
          detalles: { producto: true },
          usuario: true,
        },
      });
      if (!createdOrder) throw new NotFoundException('Error al recuperar el pedido creado');
      return createdOrder;
    });
  }

  // 2. Registrar Pago y Entregar (Completar Pedido)
  async completeOrder(id: number): Promise<Order> {
    return this.dataSource.transaction(async (entityManager) => {
      const order = await entityManager.findOne(Order, {
        where: { id },
        relations: { detalles: true },
      });

      if (!order) {
        throw new NotFoundException(`Pedido con ID ${id} no encontrado`);
      }

      if (order.estado !== OrderStatus.PENDIENTE) {
        throw new BadRequestException(`El pedido no se encuentra PENDIENTE, estado actual: ${order.estado}`);
      }

      // Descuento definitivo del stock reservado
      for (const detail of order.detalles) {
        const product = await entityManager.findOne(Product, {
          where: { id: detail.productoId },
          lock: { mode: 'pessimistic_write' },
        });

        if (product) {
          product.stockReservado -= detail.cantidad;
          if (product.stockReservado < 0) product.stockReservado = 0; // Salvaguarda
          await entityManager.save(Product, product);
        }
      }

      // Completar pedido
      order.estado = OrderStatus.COMPLETADO;
      order.fechaCompletado = new Date();
      return entityManager.save(Order, order);
    });
  }

  // 3. Cancelar Pedido (Liberar Stock Reservado)
  async cancelOrder(id: number): Promise<Order> {
    return this.dataSource.transaction(async (entityManager) => {
      const order = await entityManager.findOne(Order, {
        where: { id },
        relations: { detalles: true },
      });

      if (!order) {
        throw new NotFoundException(`Pedido con ID ${id} no encontrado`);
      }

      if (order.estado !== OrderStatus.PENDIENTE) {
        throw new BadRequestException(`Solo se pueden cancelar pedidos en estado PENDIENTE`);
      }

      // Devolver stock reservado al stock disponible
      for (const detail of order.detalles) {
        const product = await entityManager.findOne(Product, {
          where: { id: detail.productoId },
          lock: { mode: 'pessimistic_write' },
        });

        if (product) {
          product.stockReservado -= detail.cantidad;
          if (product.stockReservado < 0) product.stockReservado = 0;
          
          // Solo si el producto sigue activo volvemos a habilitar su venta web
          if (product.estado === ProductStatus.ACTIVO) {
            product.stockDisponible += detail.cantidad;
          }
          await entityManager.save(Product, product);
        }
      }

      // Cancelar pedido
      order.estado = OrderStatus.CANCELADO;
      return entityManager.save(Order, order);
    });
  }

  // 4. Asignar/Actualizar tiempo estimado de preparación
  async updatePrepTime(id: number, tiempoEstimado: string): Promise<Order> {
    const order = await this.orderRepository.findOne({ where: { id } });
    if (!order) {
      throw new NotFoundException(`Pedido con ID ${id} no encontrado`);
    }
    order.tiempoEstimado = tiempoEstimado;
    return this.orderRepository.save(order);
  }

  // 5. Consultar pedidos de un cliente
  async findByUser(usuarioId: number): Promise<Order[]> {
    return this.orderRepository.find({
      where: { usuarioId },
      relations: { detalles: { producto: true } },
      order: { fechaCreacion: 'DESC' },
    });
  }

  // 6. Consultar todos los pedidos (Admin)
  async findAll(): Promise<Order[]> {
    return this.orderRepository.find({
      relations: { detalles: { producto: true }, usuario: true },
      order: { fechaCreacion: 'DESC' },
    });
  }

  // 7. Buscar por código único o Cédula
  async search(term: string): Promise<Order[]> {
    const termClean = term.trim();
    return this.orderRepository.createQueryBuilder('order')
      .leftJoinAndSelect('order.usuario', 'usuario')
      .leftJoinAndSelect('order.detalles', 'detalles')
      .leftJoinAndSelect('detalles.producto', 'producto')
      .where('order.codigoPedido ILIKE :term OR usuario.cedulaRuc = :exactTerm', {
        term: `%${termClean}%`,
        exactTerm: termClean,
      })
      .orderBy('order.fechaCreacion', 'DESC')
      .getMany();
  }

  // 8. Reporte por Rango de Fechas (Solo Completados)
  async getSalesReport(startDateStr: string, endDateStr: string) {
    const [sy, sm, sd] = startDateStr.split('-').map(Number);
    const start = new Date(sy, sm - 1, sd, 0, 0, 0, 0);

    const [ey, em, ed] = endDateStr.split('-').map(Number);
    const end = new Date(ey, em - 1, ed, 23, 59, 59, 999);

    const orders = await this.orderRepository.find({
      where: {
        estado: OrderStatus.COMPLETADO,
        fechaCompletado: Between(start, end),
      },
      relations: { detalles: { producto: true } },
    });

    // Calcular ingresos y cantidad
    const totalIngresos = orders.reduce((acc, order) => acc + order.total, 0);
    const totalPedidos = orders.length;

    // Desglose de productos más vendidos
    const productSales: { [key: string]: { nombre: string; unidades: number; subtotal: number } } = {};
    for (const order of orders) {
      for (const d of order.detalles) {
        const prodName = d.producto ? d.producto.nombre : 'Producto Eliminado/Inactivo';
        const key = d.productoId;
        if (!productSales[key]) {
          productSales[key] = { nombre: prodName, unidades: 0, subtotal: 0 };
        }
        productSales[key].unidades += d.cantidad;
        productSales[key].subtotal += d.subtotal;
      }
    }

    const itemsVendidos = Object.values(productSales).sort((a, b) => b.unidades - a.unidades);

    return {
      totalIngresos,
      totalPedidos,
      itemsVendidos,
    };
  }

  // 9. Métricas y KPIs de Dashboard del Administrador
  async getDashboardMetrics() {
    const now = new Date();
    
    // Inicio del día
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    // Inicio del mes
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Conteo de pedidos pendientes
    const pedidosPendientes = await this.orderRepository.count({
      where: { estado: OrderStatus.PENDIENTE },
    });

    // Ingresos del día (Completados hoy)
    const ordersToday = await this.orderRepository.find({
      where: {
        estado: OrderStatus.COMPLETADO,
        fechaCreacion: Between(startOfDay, endOfDay),
      },
    });
    const ingresosDia = ordersToday.reduce((acc, order) => acc + order.total, 0);

    // Ingresos del mes (Completados este mes)
    const ordersMonth = await this.orderRepository.find({
      where: {
        estado: OrderStatus.COMPLETADO,
        fechaCreacion: Between(startOfMonth, now),
      },
    });
    const ingresosMes = ordersMonth.reduce((acc, order) => acc + order.total, 0);

    // Valoración del Inventario: SUMA DE (stockDisponible + stockReservado) * precio
    const products = await this.productRepository.find({
      where: { estado: ProductStatus.ACTIVO },
    });
    const valoracionInventario = products.reduce((acc, prod) => {
      const stockTotal = prod.stockDisponible + prod.stockReservado;
      return acc + (stockTotal * prod.precio);
    }, 0);

    // Productos con Alerta (bajo el stock mínimo)
    const productosAlertaBajoStock = products.filter(
      (prod) => prod.stockDisponible <= prod.stockMinimo,
    ).length;

    // Producto estrella del mes (Completados)
    const allCompletedMonth = await this.orderRepository.find({
      where: {
        estado: OrderStatus.COMPLETADO,
        fechaCreacion: Between(startOfMonth, now),
      },
      relations: { detalles: { producto: true } },
    });

    const productTotals: { [key: number]: { nombre: string; cant: number; img: string } } = {};
    for (const o of allCompletedMonth) {
      for (const d of o.detalles) {
        if (d.producto) {
          if (!productTotals[d.productoId]) {
            productTotals[d.productoId] = {
              nombre: d.producto.nombre,
              cant: 0,
              img: d.producto.imagenUrl,
            };
          }
          productTotals[d.productoId].cant += d.cantidad;
        }
      }
    }

    const sortedBestSellers = Object.values(productTotals).sort((a, b) => b.cant - a.cant);
    const productoEstrella = sortedBestSellers.length > 0 ? sortedBestSellers[0] : null;

    // Gráfico de Ventas de los últimos 7 días
    const ultimos7Dias: { fecha: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const start = new Date(d); start.setHours(0, 0, 0, 0);
      const end = new Date(d); end.setHours(23, 59, 59, 999);

      const dayOrders = await this.orderRepository.find({
        where: {
          estado: OrderStatus.COMPLETADO,
          fechaCreacion: Between(start, end),
        },
      });
      const totalDia = dayOrders.reduce((acc, order) => acc + order.total, 0);
      const label = d.toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric' });
      ultimos7Dias.push({ fecha: label, total: totalDia });
    }

    // Top 5 Productos más vendidos del mes
    const topProductos = sortedBestSellers.slice(0, 5);

    // Listado rápido de pedidos pendientes recientes (últimos 5)
    const pedidosPendientesRecientes = await this.orderRepository.find({
      where: { estado: OrderStatus.PENDIENTE },
      relations: { usuario: true },
      order: { fechaCreacion: 'DESC' },
      take: 5,
    });

    // Productos críticos en alerta de stock (máximo 5)
    const productosCriticos = products
      .filter((prod) => prod.stockDisponible <= prod.stockMinimo)
      .sort((a, b) => a.stockDisponible - b.stockDisponible)
      .slice(0, 5);

    return {
      pedidosPendientes,
      ingresosDia,
      ingresosMes,
      valoracionInventario,
      productosAlertaBajoStock,
      productoEstrella,
      grafico7Dias: ultimos7Dias,
      topProductos,
      pedidosPendientesRecientes,
      productosCriticos,
    };
  }

  // 10. Tendencia de Ventas (últimos 7 días)
  async getSalesTrend() {
    const ultimos7Dias: { fecha: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

      const dayOrders = await this.orderRepository.find({
        where: {
          estado: OrderStatus.COMPLETADO,
          fechaCompletado: Between(start, end),
        },
      });
      const totalDia = dayOrders.reduce((acc, order) => acc + order.total, 0);
      const label = d.toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric' });
      ultimos7Dias.push({ fecha: label, total: totalDia });
    }
    return ultimos7Dias;
  }

  // 11. Venta Presencial (Click & Collect en mostrador – COMPLETADO inmediato)
  async createPresentialSale(dto: CreateSaleDto): Promise<Order> {
    return this.dataSource.transaction(async (em) => {
      const randomDigits = Math.floor(100000 + Math.random() * 900000);
      const codigoPedido = `VTA-${randomDigits}`;

      let total = 0;
      const orderDetails: OrderDetail[] = [];

      for (const item of dto.items) {
        const product = await em.findOne(Product, {
          where: { id: item.productoId, estado: ProductStatus.ACTIVO },
          lock: { mode: 'pessimistic_write' },
        });

        if (!product) {
          throw new NotFoundException(`Producto ID ${item.productoId} no activo o no existe`);
        }

        const totalStock = product.stockDisponible + product.stockReservado;
        if (totalStock < item.cantidad) {
          throw new BadRequestException(
            `Stock insuficiente para "${product.nombre}". Stock total: ${totalStock}, solicitado: ${item.cantidad}`,
          );
        }

        // Descontar del stock disponible primero, luego del reservado si hace falta
        const fromDisponible = Math.min(product.stockDisponible, item.cantidad);
        const fromReservado = item.cantidad - fromDisponible;
        product.stockDisponible -= fromDisponible;
        product.stockReservado -= fromReservado;
        await em.save(Product, product);

        const subtotal = product.precio * item.cantidad;
        total += subtotal;

        const detail = em.create(OrderDetail, {
          productoId: product.id,
          cantidad: item.cantidad,
          precioUnitario: product.precio,
          subtotal,
        });
        orderDetails.push(detail);
      }

      // Calcular vuelto si es efectivo
      let pagaCon = dto.pagaCon ?? null;
      let cambio: number | null = null;
      if (dto.metodoPago === PaymentMethod.EFECTIVO && pagaCon !== null) {
        if (pagaCon < total) {
          throw new BadRequestException(
            `El monto de pago ($${pagaCon}) es menor al total ($${total.toFixed(2)})`,
          );
        }
        cambio = pagaCon - total;
      }

      // Buscar usuario registrado por cédula (opcional)
      let usuarioId: number | null = null;
      if (dto.clienteCedula) {
        const foundUser = await this.userRepository.findOne({
          where: { cedulaRuc: dto.clienteCedula },
        });
        if (foundUser) usuarioId = foundUser.id;
      }

      // Si no hay usuario registrado, usar ID ficticio 0 o crear nombre en tiempoEstimado
      const clienteInfo = dto.clienteNombre || (usuarioId ? '' : 'Consumidor Final');

      const newOrder = em.create(Order, {
        codigoPedido,
        usuarioId: usuarioId ?? 1, // Admin o primer usuario del sistema como fallback
        total,
        estado: OrderStatus.COMPLETADO, // Venta presencial → completado inmediatamente
        fechaCompletado: new Date(),
        metodoPago: dto.metodoPago,
        pagaCon,
        cambio,
        tiempoEstimado: `Venta en mostrador${clienteInfo ? ` – ${clienteInfo}` : ''}`,
      });

      const savedOrder = await em.save(Order, newOrder);

      for (const detail of orderDetails) {
        detail.pedidoId = savedOrder.id;
        await em.save(OrderDetail, detail);
      }

      const result = await em.findOne(Order, {
        where: { id: savedOrder.id },
        relations: { detalles: { producto: true } },
      });
      if (!result) throw new NotFoundException('Error al recuperar la venta creada');
      return result;
    });
  }
}
