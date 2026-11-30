---
name: backend-conventions
description: Convenciones de arquitectura modular en NestJS, TypeORM, controladores, servicios, seguridad y pruebas e2e.
---

# Convenciones de Arquitectura del Backend

## 1. Modularidad y Capas

Cada funcionalidad de negocio reside en un módulo independiente dentro de `apps/api/src/modules/` estructurado en:
- `entities/`: Entidades de TypeORM con tipado estricto y relaciones explícitas.
- `dto/`: Clases de transferencia de datos decoradas con `class-validator` y `@nestjs/swagger`.
- `*.service.ts`: Único lugar donde reside la lógica de negocio y las consultas a repositorios.
- `*.controller.ts`: Rutas HTTP que delegan directamente en el servicio correspondiente.
- `*.module.ts`: Definición del módulo exportando los servicios necesarios.

## 2. Seguridad en Rutas de Cuentas

- Toda ruta que acceda a recursos de una cuenta específica bajo `/accounts/:id/*` debe aplicar el guard `@UseGuards(AccountMemberGuard)`.
- El guard verifica automáticamente si el usuario autenticado vía JWT es miembro activo de dicha cuenta. De lo contrario, arroja un error `403 Forbidden`.
- Si la cuenta no existe en la base de datos, arroja un error `404 NotFoundException`.

## 3. Paginación por Cursor

- Las listas de transacciones implementan paginación basada en cursor estable: `occurredAt DESC, id DESC`.
- El cursor se genera codificando en Base64URL la tupla `fecha|id`.
- Esto garantiza que el agregado de nuevos movimientos en tiempo real no cause elementos duplicados u omitidos entre páginas sucesivas.

## 4. Estrategia de Pruebas

- **Pruebas unitarias (`*.spec.ts`)**: Validan algoritmos puros como distribución de centavos en splits, optimización de saldos, utilidades de conversión y caché con fallback de DolarApi.
- **Pruebas de integración e2e (`test/*.e2e-spec.ts`)**: Se ejecutan contra un contenedor MySQL real de pruebas (`mysql-test` en puerto 3308) ejecutando migraciones previas para validar transacciones reales, claves foráneas y permisos.
