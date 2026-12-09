# Gestor de Gastos Compartidos (Monorepo)

Plataforma integral web para la gestión de finanzas personales y grupales (hogar, salidas, vacaciones). Permite cuentas individuales y compartidas con cálculo de división de gastos configurable, soporte bimoneda (ARS y USD) con cotizaciones automáticas de DolarApi, invitaciones dentro de la app y panel de control analítico.

## Arquitectura del Repositorio

- `apps/api`: Servidor Backend construido con NestJS, TypeORM, MySQL 8, Passport JWT, validación con class-validator y documentación Swagger en `/docs`.
- `apps/web`: Frontend construido con Next.js 15 (App Router), React 19, Tailwind CSS v4, TanStack Query y Recharts (con carga diferida).
- `packages/shared`: Paquete de contratos, tipos TypeScript, enumeraciones y esquemas Zod compartidos entre frontend y backend.
- `infra`: Configuración de Docker Compose para entornos de desarrollo y producción, Nginx reverse proxy y políticas de almacenamiento en AWS S3.
- `.agents/skills`: Conocimiento especializado de dominio, arquitectura, monedas y despliegue para agentes de IA.

## Reglas No Negociables del Proyecto

1. **CERO comentarios en el código**: El código fuente debe ser completamente autoexplicativo mediante nombres expresivos, modularidad y funciones atómicas. No se admiten comentarios de línea, de bloque ni JSDoc. El script `node scripts/check-no-comments.mjs` valida esto de forma estricta.
2. **Moneda y enteros menores (Minor Units)**: Todos los montos se almacenan en unidades menores (centavos) como enteros `BIGINT` en la base de datos para evitar errores de precisión de punto flotante.
3. **Migraciones explícitas**: En base de datos nunca se utiliza `synchronize: true`. Toda modificación de esquema debe originarse en una migración de TypeORM.
4. **Seguridad y Aislamiento**: Cada consulta y mutación sobre una cuenta valida la pertenencia del usuario mediante `AccountMemberGuard`. Cuentas personales son inmutables respecto a miembros e invitaciones.
5. **Autenticación BFF (Backend for Frontend)**: Next.js maneja la sesión mediante cookies httpOnly y un proxy interno (`/api/proxy/*`) para llamadas autenticadas en el cliente.
6. **Diseño Mobile-First**: Toda la plataforma debe diseñarse con enfoque *mobile-first*. Las vistas, tablas o listados de datos, modales, controles táctiles y flujos de navegación deben priorizar la usabilidad en pantallas móviles pequeñas y escalar progresivamente hacia escritorio mediante breakpoints responsivos (`sm:`, `md:`, `lg:`).
7. **Sin Cards Anidadas Innecesarias**: No se debe renderizar una `Card` contenedora (con bordes, sombra y fondo diferenciado) envolviendo otras cards de detalle si no aporta una agrupación semántica real (por ejemplo, listados de ítems en mobile). En esos casos, las cards de detalle deben apoyarse directamente sobre el fondo de la vista o, si requieren un contenedor lógico, este debe carecer de bordes, sombra y fondo propio.

## Comandos Esenciales

```bash
# Instalación de dependencias
pnpm install

# Levantar bases de datos de desarrollo y testing (Docker)
pnpm db:up

# Ejecutar migraciones y seed inicial de datos
pnpm db:migrate
pnpm db:seed

# Ejecutar ambos entornos en desarrollo
pnpm dev

# Verificación de calidad, tipado y ausencia de comentarios
pnpm lint
pnpm typecheck
pnpm test
```

## Directorio de Habilidades para Agentes (.agents/skills)

| Habilidad | Cuándo consultarla |
|---|---|
| `app-domain` | Al implementar o modificar lógica de cuentas, miembros, invitaciones, roles o modos de división (NONE, EQUAL, CUSTOM). |
| `money-and-currency` | Al manipular montos, conversiones ARS/USD, cotizaciones de DolarApi o cálculos de saldos entre personas. |
| `backend-conventions` | Al crear o extender módulos, controladores, servicios, repositorios o migraciones en NestJS. |
| `frontend-conventions` | Al diseñar pantallas, componentes, Server Actions, Server Components o flujos de interfaz en Next.js. |
| `clean-code-no-comments` | Para recordar patrones de diseño expresivo y evitar la inserción de comentarios en el código. |
| `deploy` | Para tareas de despliegue en servidor Ubuntu DonWeb, Docker Compose, Nginx, HTTPS o variables de entorno. |
