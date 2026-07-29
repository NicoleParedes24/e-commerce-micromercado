# E-Commerce Micromercado

Sistema web de comercio electrónico tipo "Click & Collect" para micromercados.
Desarrollado con **NestJS** (backend) + **React** (frontend) + **PostgreSQL**.

## Estructura

```
backend/   → API REST con NestJS + TypeORM
frontend/  → SPA React con Vite
```

## Requisitos

- Node.js 18+
- PostgreSQL 15+
- NestJS CLI (`npm i -g @nestjs/cli`)

## Configuración

1. Crear base de datos `comercial_otavalo` en PostgreSQL
2. Ejecutar el script SQL de inicialización (ver `backend/init.sql`)
3. Configurar credenciales en `backend/src/app.module.ts`
4. Instalar dependencias e iniciar:

```bash
cd backend && npm install && npm run start:dev
cd frontend && npm install && npm run dev
```

El frontend corre en `http://localhost:5173` y el backend en `http://localhost:3001`.

## Funcionalidades

- Catálogo de productos con imágenes
- Carrito de compras (Click & Collect)
- Órdenes en línea con estado (Pendiente → Listo → Completado)
- Ventas presenciales (POS)
- Panel de administración (productos, pedidos, reportes)
- Reporte de ventas por rango de fechas
- Tendencia de ventas (gráfico últimos 7 días)
- Alertas de stock mínimo
- Gestión de stock inicial vs disponible
