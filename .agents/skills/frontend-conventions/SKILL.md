---
name: frontend-conventions
description: Arquitectura de interfaz en Next.js App Router, componentes de servidor, cliente, Tailwind CSS y optimización web.
---

# Convenciones de Arquitectura del Frontend

## 1. Patrón Contenedor y Presentacional (RSC + Client Components)

- Las páginas (`page.tsx`) son Componentes de Servidor (RSC) por defecto. Realizan la obtención inicial de datos mediante `serverGet` o `serverGetOrNotFound`.
- Los componentes que manejan interactividad, formularios o estado local declaran `'use client'` al inicio del archivo.
- Los gráficos pesados (Recharts) se cargan de forma diferida mediante `next/dynamic` con `ssr: false` dentro de un Client Component envoltorio, mostrando un `Skeleton` durante la carga.

## 2. Autenticación y Comunicación BFF

- Las credenciales nunca se manipulan directamente en el cliente.
- Las rutas `/api/auth/login` y `/api/auth/register` reciben las solicitudes del formulario, llaman al backend y depositan el token JWT en una cookie segura `httpOnly` bajo el dominio de la web.
- Cualquier llamada asíncrona del navegador hacia el backend pasa a través del manejador proxy `/api/proxy/[...path]`, el cual adjunta el encabezado `Authorization: Bearer` extrayendo el token de la cookie de forma transparente y segura.

## 3. Paginación Infinita

- Las listas con volumen de datos usan `useInfiniteQuery` de TanStack Query combinado con un botón de carga o detector de intersección, consumiendo lotes de 20 elementos.
- La primera página se inyecta desde el servidor como `initialData` para asegurar renderizado instantáneo sin pantallas en blanco (FOUC).

## 4. Estilos y Diseño Visual

- La totalidad de los estilos se implementa exclusivamente mediante clases utilitarias de Tailwind CSS.
- No se utilizan librerías de componentes externas. Toda la interfaz se compone mediante primitivas nativas limpias ubicadas en `@/shared/ui/`: `Button`, `Input`, `Select`, `Modal`, `Card`, `Badge`, `Skeleton` y `EmptyState`.
- **Sin Cards Anidadas Innecesarias**: Evitar encerrar listas de cards de detalle dentro de otra `Card` externa con borde, sombra y fondo diferenciado (especialmente en vistas mobile donde una tabla de escritorio se reemplaza por cards individuales). Si el contenedor no representa una sección semántica diferenciada, renderizar las cards directamente sobre el fondo de la página o usar un contenedor sin bordes ni background propio.
