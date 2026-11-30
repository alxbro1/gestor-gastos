---
name: clean-code-no-comments
description: Guía de estilo y patrones para escribir código autoexplicativo sin comentarios en TypeScript.
---

# Guía de Código Limpio sin Comentarios

## 1. El Principio Fundamental

El código debe ser lo suficientemente claro, explícito y conciso como para no requerir comentarios explicativos. Si una porción de código resulta confusa sin una nota explicativa, la solución consiste en refactorizar el código, no en comentarlo.

## 2. Técnicas de Sustitución de Comentarios

### Nombres Descriptivos en Constantes
En lugar de números mágicos acompañados de un comentario:
```ts
const CACHE_TTL_MS = 15 * 60 * 1000;
const MINOR_UNITS_PER_MAJOR = 100;
```

### Extracción de Funciones Auxiliares
En lugar de bloques extensos comentados indicando fases lógicas:
```ts
const transfers = calculateSuggestedTransfers(balances);
const nextCursor = buildNextCursor(items, hasMore);
```

### Tipos y Enumeraciones Explícitas
En lugar de comentarios indicando valores permitidos:
```ts
export type SplitMode = 'NONE' | 'EQUAL' | 'CUSTOM';
```

## 3. Verificación Automática

- El script `scripts/check-no-comments.mjs` utiliza el escáner del compilador oficial de TypeScript para detectar cualquier token de comentario de una o múltiples líneas en los directorios `src/` y `test/`.
- Las únicas excepciones permitidas son directivas esenciales de herramientas: `// eslint-disable`, `// @ts-expect-error` y `/// <reference`.
- Este script se ejecuta en cada ejecución de `pnpm lint` y fallará si se agrega un comentario en el código.
