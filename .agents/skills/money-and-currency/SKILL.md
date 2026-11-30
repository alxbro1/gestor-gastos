---
name: money-and-currency
description: Reglas sobre el manejo monetario, enteros menores (centavos), soporte bimoneda ARS/USD y cotizaciones de DolarApi.
---

# Reglas de Moneda y Precisión Financiera

## 1. Representación en Unidades Menores (Minor Units)

- Jamás deben emplearse tipos de punto flotante (`float`, `double` o `number` fraccionario) para almacenar montos de dinero en base de datos.
- Todos los valores monetarios se almacenan como enteros `BIGINT` representando centavos (por ejemplo, `$150.50` se almacena como `15050`).
- En NestJS, la columna TypeORM utiliza `type: 'bigint'` con el transformador `bigintTransformer` para garantizar la serialización correcta como número entero en JavaScript.
- En frontend, las utilidades `formatMoney` de `@/shared/lib/money` reciben el valor en centavos y aplican formato regional `es-AR` mediante `Intl.NumberFormat`.

## 2. Soporte Bimoneda: ARS y USD

- Toda transacción tiene una moneda declarada (`ARS` o `USD`).
- Si la transacción se registra en `ARS`:
  - `amountMinor` es igual a `amountArsMinor`.
  - `exchangeRate` se establece en `1.0`.
  - `rateSource` es `null`.
- Si la transacción se registra en `USD`:
  - El usuario puede ingresar manualmente la cotización aplicada o tomar la cotización de mercado.
  - El sistema convierte el monto a pesos calculando `amountArsMinor = Math.round(amountMinor * exchangeRate)`.
  - Se almacena congelada la cotización (`exchangeRate`) y el origen de la misma (`rateSource`), preservando el valor histórico en pesos aun cuando la cotización cambie en el futuro.

## 3. Integración con DolarApi

- La cotización predeterminada para todos los usuarios es el **Dólar Blue** (precio de venta).
- El backend consulta el endpoint público `https://dolarapi.com/v1/dolares/{source}`.
- Cuenta con una capa de caché en memoria de 15 minutos para evitar sobrecargar el servicio externo.
- En caso de caída de la API externa, el servicio entrega la última cotización válida almacenada en caché histórico (stale fallback).
- Si no existe ninguna cotización previa disponible y el servicio externo no responde, la API responde con error `422 Unprocessable Entity` requiriendo al usuario ingresar la cotización manualmente.
