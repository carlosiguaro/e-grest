# EGREST-DOMAIN.md — Modelo de dominio y contrato de eventos

**Versión:** 1.1 · **Fecha:** 2026-12-06  
**Depende de:** `EGREST-BASELINE.md` v3.2  
**Alcance:** las 8 rebanadas verticales, invariantes, comandos, eventos y proyecciones (incorporando todas las resoluciones del Acta E1).

> Regla de lectura: si una regla de negocio no está aquí, no existe. Si un evento no está aquí, no se emite.

---

## 0. Convenciones

- **Entidades:** PascalCase en español (`SesiónDeMesa`, `LíneaDePedido`).
- **Comandos:** Imperativo (`AbrirMesa`, `RegistrarPagoParcial`).
- **Eventos:** `sujeto.participio` en snake_case (`mesa.abierta`, `linea.estado_cambiado`).
- **IDs:** ULID tipado nominalmente `Id<'Plato'>`.
- **Dinero:** enteros en centavos de USD (`Money = { cents: number; currency: 'USD' }`). Nunca flotantes. Bolívares se derivan al final con redondeo entero determinista `half-up`.
- **Tasa:** decimal como string + `fechaValor` (`LocalDate`, `America/Caracas`) + `fuente` (`'BCV' | 'MANUAL' | 'COMERCIO'`).
- **Tiempo:** ISO 8601 UTC (`Instant`) inyectado por `Clock`. Prohibido `Date.now()` / `new Date()` en dominio.
- **Errores:** `Result<T, DomainError>`. Prohibido lanzar excepciones por negocio.
- **Idempotencia:** obligatoria en todo comando vía `IdempotencyStore` (`G-08`).

---

## 1. Kernel compartido (`packages/kernel`)

Sin lógica de negocio (`B-06`). Define:
- `Id<T>`, `Instant`, `LocalDate`, `Money`, `Rate`, `Result<T, E>`, `DomainError`, `CommandMeta`.
- `Actor`:
  - `{ kind: 'COMENSAL'; sessionId: Id<'SesiónDeMesa'>; participantId: Id<'Participante'>; deviceId: string }`
  - `{ kind: 'MESONERO' | 'CAPITAN' | 'CAJA' | 'ADMIN'; staffId: Id<'Personal'> }`
  - `{ kind: 'COCINA'; stationId: Id<'Estación'> }`
  - `{ kind: 'SISTEMA' }`
- Puertos transversales: `Clock`, `IdGenerator`, `EventLog`, `RealtimePublisher`, `Notifier`, `IdempotencyStore`.
- Canales autorizados (nunca canal global; PIN jamás viaja en eventos):
  - `mesa:{sessionId}`, `salon:{zonaId}`, `estacion:{stationId}`, `caja:{tenantId}`, `admin:{tenantId}`.

---

## 2. Reglas de frontera (B-01 a B-07)

Verificadas en CI por `.dependency-cruiser.cjs`, `eslint.config.mjs` y `scripts/check-no-utils.mjs`.
- **B-01:** `slices/*/domain` puro (solo su propio `domain/` y `@egrest/kernel`).
- **B-02:** Entre rebanadas solo se importa `index.ts`.
- **B-03:** Una rebanada no lee ni escribe tablas de otra.
- **B-04:** Reacción asíncrona solo por eventos declarados; cero ciclos.
- **B-05:** Solo `apps/*` inyecta adaptadores; `application/` no conoce `adapters/` ni `shared-infra/`.
- **B-06:** `kernel` sin lógica de negocio.
- **B-07:** Prohibido `utils/` o `helpers/`.

---

## 3. Invariantes globales (`G-01` a `G-12`)

- **G-01:** No existe pedido sin sesión abierta.
- **G-02:** Sesión cerrada no admite pedidos ni con token válido.
- **G-03:** Suma de asignaciones de consumo = total exacto de la cuenta.
- **G-04:** Cierre de cuenta solo con saldo 0.
- **G-05:** `EN_CAMINO` exige actor humano (`MESONERO` o `CAPITAN`).
- **G-06:** Tasa e impuestos quedan congelados en cuentas abiertas salvo recálculo explícito auditado en Caja.
- **G-07:** Plato agotado no puede agregarse aunque el cliente tenga carta vieja.
- **G-08:** Todo comando es idempotente (`IdempotencyStore`).
- **G-09:** Ningún pedido se marca enviado/confirmado sin ack del servidor.
- **G-10:** Estados internos se registran siempre; visibilidad es proyección, no borrado.
- **G-11:** Filtrado de visibilidad se aplica en servidor/borde antes de publicar en `mesa:*`.
- **G-12:** Una rebanada no modifica estado de otra directamente.

---

## 4. Rebanadas verticales e invariantes (Delta v1.1 consolidado)

### 4.1 `catalog` — Carta
- `Plato.iva`: `'SIN_ASIGNAR' | 'NINGUNO' | 'INCLUIDO' | 'APARTE'` (defecto `'SIN_ASIGNAR'`).
- Incluye `sugeridos: Id<'Plato'>[]` y `componentesCombo?: { platoId; varianteId; cantidad }[]`.
- Lista cerrada de 14 alérgenos (corregido: `'MOLUSCOS'`).
- Invariantes: `CAT-01` a `CAT-09`.
- **Único emisor de `plato.agotado`**: consume `estacion.agotado_reportado` (desde `kitchen`) y `pedido.confirmado` (descuenta porciones si hay conteo; repone en cancelación previa a preparación).

### 4.2 `floor` — Salón
- `AbrirMesa` devuelve el PIN de 4 dígitos **una sola vez en la respuesta HTTP** (nunca en SSE).
- Registra evento `mesa.escaneada` al escanear QR para embudo de escaneo.
- Soporta creación de `Participante` virtual por mesonero (Modo Mesonero Offline `C-19`).
- Invariantes: `FLR-01` a `FLR-09` + **`FLR-10`**: límite de intentos fallidos de PIN por `deviceId` y sesión con bloqueo temporal progresivo.

### 4.3 `ordering` — Pedidos y proyección de timeline
- **Máquina de estados canónica (corregida en v1.1):**
  - Al persistir con ack del servidor → `RECIBIDO` (emite `pedido.enviado` — acuse siempre visible).
  - Si requiere confirmación humana (o supera `topeMesa`) → `EN_ESPERA` → (`CONFIRMADO` o `CANCELADO`).
  - Si confirmación automática → pasa directo de `RECIBIDO` a `CONFIRMADO`.
  - `CONFIRMADO` → `EN_PREPARACION` → `LISTO` → (`EN_CAMINO` opcional con actor humano `MESONERO`/`CAPITAN`) → `ENTREGADO`.
  - Desde `EN_PREPARACION` puede pasar a `AGOTADO`. `DEMORADO` es bandera booleana, no estado.
- Invariantes: `ORD-01` a `ORD-12` + **`ORD-13`**: pedidos en Modo Mesonero se asocian a un `Participante` virtual y soportan encolado FIFO offline junto con `AbrirMesa` usando ULID generado en cliente.
- `PedirCuenta` y `CuentaViva` no viven aquí (pertenecen a `billing`).

### 4.4 `kitchen` — Cocina y Barra
- `Comanda.numeroDiario` reinicia por `LocalDate` (`America/Caracas`).
- Invariantes: `KIT-01` a `KIT-06`, **`KIT-07` precisado** (cada comanda lista habilita el despacho inmediato de sus líneas; `ordenCompletaLista` es un indicador derivado cuando todas las comandas del pedido están listas) + **`KIT-08`**: cocina emite `estacion.agotado_reportado` y nunca muta `catalog` ni emite `plato.agotado`.

### 4.5 `service` — Asistencia y Feedback
- Invariantes: `SVC-01` a `SVC-05`.
- Comandos: `LlamarMesonero`, `AtenderLlamado`, `EscalarLlamado`, `CancelarLlamado`, **`EnviarFeedback`** (calificación 1–5 + etiqueta opcional, máximo 1 por participante por sesión).
- Eventos: `asistencia.solicitada`, `asistencia.atendida`, `asistencia.escalada`, `feedback.registrado`.

### 4.6 `billing` — Cuenta, Caja y Calendario Bancario
- Dueña exclusiva de `PedirCuenta`, `cuenta.solicitada`, `CuentaViva`, `PreCuentaPorParticipante`, `PantallaCaja`, `ArqueoTurno` y `CalendarioBancario`.
- **Aritmética determinista (congelada en v1.1):**
  1. `base = Σ(precioUnitario × cantidad × fracción)` en centavos enteros con redondeo `half-up`; residuo al 1.er participante por orden de unión.
  2. Servicio (`0–10%`): siempre calculado sobre `base` (precio de carta).
  3. IVA por plato:
     - `SIN_ASIGNAR` o `NINGUNO`: `impuesto = 0`, `total = base + servicio`.
     - `APARTE`: `impuesto = roundHalfUp(base × alicuotaBps / 10000)`, `total = base + impuesto + servicio`.
     - `INCLUIDO`: `impuesto = base - roundHalfUp(base × 10000 / (10000 + alicuotaBps))` (desglosado, sin sumarse encima), `total = base + servicio`.
  4. Bolívares: `roundHalfUp(totalUSD × rate)` aplicado al final, nunca por línea.
- **Modos de pre-cuenta (ambos con aviso C-28 obligatorio):** `PARCIAL` (defecto) vs `DESGLOSADO`.
- Comandos adicionales v1.1: `AplicarAjusteCuenta` (descuento o cortesía auditado con motivo → `cuenta.ajustada`).
- Consume `linea.estado_cambiado` (para reverso automático si una línea confirmada pasa a `AGOTADO` o `CANCELADO`).
- Invariantes: `BIL-01` a `BIL-09` + **`BIL-10`** (descuentos/cortesías solo `CAJA`/`ADMIN`, auditados, nunca saldo negativo) + **`BIL-11`** (reverso automático de línea cancelada/agotada mientras asignación siga `PENDIENTE`).

### 4.7 `admin` — Administración
- `Reglas` completado en v1.1: incluye `modoPreCuenta: 'PARCIAL' | 'DESGLOSADO'`, `maxCantidadPorLinea`, `cooldownAsistenciaSeg`, `politicaRedondeoBs`, `requiereTurnoAbierto`.
- Invariantes: `ADM-01` a `ADM-06` + **`ADM-07`**: prohibido activar `modoPreCuenta = 'DESGLOSADO'` si existen platos activos con `iva === 'SIN_ASIGNAR'` (error `CATALOG_IVA_INCOMPLETE`).

### 4.8 `platform` — Plataforma E-GREST
- Invariantes: `PLT-01` a `PLT-05`.

---

## 5. Política de visibilidad de eventos en `mesa:*` (corregida en v1.1)

| Evento / Estado interno | `APAGADO` | `BASICO` | `COMPLETO` |
|---|---|---|---|
| `pedido.enviado` / `RECIBIDO` (acuse) | **Sí** | **Sí** | **Sí** |
| `EN_ESPERA` | No | No | Sí |
| `pedido.confirmado` / `CONFIRMADO` | No | No | Sí |
| `EN_PREPARACION` | No | No | Sí |
| `LISTO` (vía `linea.estado_cambiado`, nunca `comanda.lista` directo) | No | Sí | Sí |
| `EN_CAMINO` (actor humano obligatorio) | No | No | Sí |
| `ENTREGADO` | No | Sí | Sí |
| Bandera `demorada` / `estacion.demorada` | No | No | Sí |
| `AGOTADO` / `AJUSTADO` / `CANCELADO` | Sí | Sí | Sí |

- `comanda.lista` se publica únicamente en `estacion:*` y `salon:*`; `ordering` lo consume y proyecta `linea.estado_cambiado` en `mesa:*` pasando por el filtro server-side.
- `cuenta.solicitada` se publica en `caja:*`, `salon:*` y `mesa:*`.

---

## 6. Errores de dominio adicionales v1.1

Además de los 14 códigos de v1.0 (`SESSION_NOT_OPEN`, `SESSION_CLOSED`, `INVALID_PIN`, `PARTICIPANT_LIMIT`, `TABLE_BLOCKED`, `DISH_UNAVAILABLE`, `MODIFIER_RULE_VIOLATION`, `IDEMPOTENCY_CONFLICT`, `ASSIGNMENT_MISMATCH`, `BALANCE_NOT_ZERO`, `RATE_UNAVAILABLE`, `HUMAN_ACTOR_REQUIRED`, `STAFF_LOCKED`, `CROSS_SLICE_ACCESS`):
- `CATALOG_IVA_INCOMPLETE`: intento de activar pre-cuenta `DESGLOSADO` con platos en `iva: 'SIN_ASIGNAR'`.
- `PIN_RATE_LIMITED`: bloqueo temporal en `UnirseAMesa` por exceso de intentos fallidos (`FLR-10`).
- `FEEDBACK_ALREADY_SUBMITTED`: participante ya envió feedback en esa sesión.
