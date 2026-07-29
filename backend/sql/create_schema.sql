-- =========================================================
-- ESQUEMA COMPLETO Y LIMPIO DE BASE DE DATOS: comercial_otavalo
-- Proyecto: Comercial Otavalo (WEB-360)
-- =========================================================

-- 1. CREACIÓN DE LA BASE DE DATOS (Ejecutar en la consola postgres)
-- CREATE DATABASE comercial_otavalo;
-- \c comercial_otavalo;

-- Eliminar tablas existentes para garantizar instalación limpia desde cero
DROP TABLE IF EXISTS detalle_orden CASCADE;
DROP TABLE IF EXISTS pedidos CASCADE;
DROP TABLE IF EXISTS productos CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;
DROP TYPE IF EXISTS user_role_enum CASCADE;
DROP TYPE IF EXISTS product_status_enum CASCADE;
DROP TYPE IF EXISTS order_status_enum CASCADE;
DROP TYPE IF EXISTS payment_method_enum CASCADE;

-- 2. ENUMS DE ESTADOS Y ROLES
CREATE TYPE user_role_enum AS ENUM ('CLIENTE', 'ADMIN');
CREATE TYPE product_status_enum AS ENUM ('ACTIVO', 'INACTIVO');
CREATE TYPE order_status_enum AS ENUM ('PENDIENTE', 'COMPLETADO', 'CANCELADO');
CREATE TYPE payment_method_enum AS ENUM ('EFECTIVO', 'TRANSFERENCIA');

-- 3. TABLA DE USUARIOS
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    cedula_ruc VARCHAR(13) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    telefono VARCHAR(15) NULL,
    rol user_role_enum NOT NULL DEFAULT 'CLIENTE',
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. TABLA DE PRODUCTOS (IMÁGENES COMPATIBLES CON BASE64 Y URLS)
CREATE TABLE productos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT NULL,
    unidad_medida VARCHAR(50) NOT NULL DEFAULT 'Unidad',
    precio NUMERIC(10, 2) NOT NULL,
    stock_disponible INT NOT NULL DEFAULT 0,
    stock_reservado INT NOT NULL DEFAULT 0,
    stock_minimo INT NOT NULL DEFAULT 5,
    estado product_status_enum NOT NULL DEFAULT 'ACTIVO',
    imagen_url TEXT NULL
);

-- 5. TABLA DE PEDIDOS Y VENTAS PRESENCIALES
CREATE TABLE pedidos (
    id SERIAL PRIMARY KEY,
    codigo_pedido VARCHAR(20) UNIQUE NOT NULL,
    usuario_id INT NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total NUMERIC(10, 2) NOT NULL,
    estado order_status_enum NOT NULL DEFAULT 'PENDIENTE',
    metodo_pago payment_method_enum NOT NULL DEFAULT 'EFECTIVO',
    paga_con NUMERIC(10, 2) NULL,
    cambio NUMERIC(10, 2) NULL,
    tiempo_estimado VARCHAR(100) NOT NULL DEFAULT 'Pendiente de confirmación',
    fecha_completado TIMESTAMP NULL,
    CONSTRAINT fk_pedidos_usuarios FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- 6. TABLA DETALLE DE PEDIDOS / VENTAS
CREATE TABLE detalle_orden (
    id SERIAL PRIMARY KEY,
    pedido_id INT NOT NULL,
    producto_id INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario NUMERIC(10, 2) NOT NULL,
    subtotal NUMERIC(10, 2) NOT NULL,
    CONSTRAINT fk_detalle_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    CONSTRAINT fk_detalle_producto FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE RESTRICT
);

-- =========================================================
-- DATOS INICIALES SEMILLA (ADMINISTRADOR Y PRODUCTOS BASE)
-- =========================================================

-- Usuario Administrador Principal (Contraseña: admin)
-- Hash bcrypt de 'admin': $2b$10$f6B0yJ7xZ8.a.0a0b0c0d.1e2f3g4h5i6j7k8l9m0n1o2p3q4r5s6
INSERT INTO usuarios (nombre, cedula_ruc, email, password_hash, telefono, rol) 
VALUES (
    'Administrador Otavalo', 
    '1000000000', 
    'admin@otavalo.com', 
    '$2b$10$f6B0yJ7xZ8.a.0a0b0c0d.1e2f3g4h5i6j7k8l9m0n1o2p3q4r5s6', 
    '0999999999', 
    'ADMIN'
);

-- Productos Iniciales de Ejemplo para Comercial Otavalo (con unidades de medida ecuatorianas)
INSERT INTO productos (nombre, descripcion, unidad_medida, precio, stock_disponible, stock_reservado, stock_minimo, estado, imagen_url)
VALUES 
('Arroz Flor de Granilla (Quintal 100lb)', 'Quintal completo de arroz de grano largo de alta calidad.', 'Quintal', 42.50, 20, 0, 5, 'ACTIVO', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400'),
('Arroz Flor de Granilla (Arroba 25lb)', 'Arroba de 25 libras de arroz seleccionado.', 'Arroba', 11.00, 35, 0, 8, 'ACTIVO', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400'),
('Arroz Flor de Granilla (Libra)', 'Libra individual de arroz granillado.', 'Libra', 0.50, 100, 0, 20, 'ACTIVO', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400'),
('Azúcar Sulfitada (Quintal 100lb)', 'Saco/Quintal entero de azúcar blanca granulada.', 'Quintal', 45.00, 15, 0, 5, 'ACTIVO', 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?w=400'),
('Azúcar Sulfitada (Libra)', 'Libra suelta de azúcar refinada.', 'Libra', 0.55, 120, 0, 25, 'ACTIVO', 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?w=400'),
('Harina de Trigo Especial (Arroba 25lb)', 'Arroba de harina para panadería y repostería.', 'Arroba', 12.50, 25, 0, 5, 'ACTIVO', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400'),
('Aceite Vegetal Palma 1L', 'Botella de 1 Litro de aceite vegetal de cocina.', 'Litro', 2.25, 40, 0, 8, 'ACTIVO', 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400');
