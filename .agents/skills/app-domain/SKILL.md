---
name: app-domain
description: Conceptos de negocio, modelo de cuentas personales y compartidas, invitaciones in-app y modos de división de gastos.
---

# Reglas de Dominio de la Aplicación

## 1. Cuentas (Accounts)

El sistema modela tanto las finanzas personales como los grupos compartidos bajo una única entidad polimórfica: `Account`.

- **Cuentas Personales (`kind: PERSONAL`)**:
  - Se crea una automáticamente para cada usuario al registrarse en el sistema.
  - Tiene exactamente un único miembro (el dueño).
  - No admite invitaciones ni la incorporación de otros participantes.
  - Su modo de división es estrictamente `NONE`.
  - No puede ser eliminada.

- **Cuentas Compartidas (`kind: SHARED`)**:
  - Creadas explícitamente por un usuario (quien asume el rol `OWNER`).
  - Pueden incorporar nuevos miembros mediante el sistema de invitaciones.
  - Soportan diferentes modos de división (`splitMode`).

## 2. Modos de División de Gastos (`splitMode`)

- **`NONE` (Registro compartido)**:
  - Libro contable común. Los miembros ingresan gastos e ingresos para llevar un control colectivo sin generar deudas individuales.
  - Los grupos iniciales del seed ("Hogar" y "Vacaciones") utilizan este modo.
- **`EQUAL` (División equitativa)**:
  - Cada gasto registrado se divide en partes iguales entre la totalidad de los miembros actuales.
  - Los centavos sobrantes producto de la división entera se distribuyen determinísticamente de a un centavo por miembro.
  - El sistema calcula quién pagó, quién debe y genera un plan óptimo de transferencias sugeridas para saldar deudas.
- **`CUSTOM` (Porcentajes personalizados)**:
  - Cada miembro tiene asignado un porcentaje de participación (`sharePercent`).
  - La suma de los porcentajes de todos los miembros debe totalizar exactamente el 100%.

## 3. Ciclo de Vida de Invitaciones

- Las invitaciones se gestionan exclusivamente dentro de la aplicación (in-app), sin envíos de correo electrónico.
- Para invitar a una persona, esta debe estar previamente registrada con su dirección de correo en el sistema.
- Solo puede existir una invitación con estado `PENDING` para un par específico de cuenta y usuario.
- El usuario invitado visualiza la invitación en su bandeja (`/invitations`) y puede aceptarla o rechazarla.
- Al aceptar la invitación, el usuario se incorpora automáticamente como miembro con rol `MEMBER`.
- El usuario que emitió la invitación puede cancelarla mientras permanezca en estado `PENDING`.
