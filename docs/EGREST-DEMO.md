# EGREST-DEMO.md — Derivación funcional only-browser con IndexedDB

**Versión:** 1.1 · **Fecha:** 2026-12-06  
**Depende de:** `EGREST-BASELINE.md` v3.2 y `EGREST-DOMAIN.md` v1.1  
**Destino:** Cloudflare Pages, estático, costo $0, sin backend.

> **Regla de oro:** la demo no contiene lógica de negocio propia. Si aparece un `if` de negocio en `apps/demo`, es un bug de arquitectura, no una característica de la demo.

---

## 1. Qué es y qué no es

**Es:** el producto E-GREST completo, ejecutándose entero en el navegador. Mismas rebanadas, mismos casos de uso, mismos invariantes, misma UI. Cambian **solo los adaptadores**.

**No es:**

| No es | Consecuencia |
|---|---|
| Un prototipo desechable | Es el mismo código de producción con otro cableado |
| Multi-dispositivo real | Cada navegador es un universo; las pestañas del mismo navegador sí se sincronizan |
| Un sistema seguro | Los PIN de demo son visibles a propósito. No hay amenaza real que contener |
| Multi-tenant real | Un tenant ficticio. La rebanada `platform` corre en modo simulado |
| Push real ni impresión real | Notificación local y vista previa de comanda |
| Dependiente de la red | DolarAPI es opcional; sin red, la demo funciona completa |

---

## 2. Principio de derivación: composición exclusiva en `apps/*`

Para respetar la regla de frontera **B-05** (ninguna rebanada conoce el composition root y `packages/slices` no acopla rebanadas entre sí), cada aplicación (`apps/server` y `apps/demo`) ensambla su propio contenedor importando únicamente el `index.ts` público de cada rebanada.

**Cero líneas de dominio duplicadas.** El filtrado de visibilidad del timeline (**G-11**, **C-11**) se ejecuta dentro de la función de proyección de `ordering` antes de emitir al canal `mesa:*` del bus local, de modo que la UI del comensal jamás recibe estados internos no autorizados, replicando exactamente el comportamiento server-side de producción.

| Puerto | Adaptador real (`apps/server`) | Adaptador demo (`apps/demo`) |
|---|---|---|
| `*Repo` | PostgreSQL (Drizzle) | Dexie / IndexedDB |
| `IdempotencyStore` | PostgreSQL (`sys_idempotency`) | Dexie (`sys_idempotency`) |
| `EventLog` + `RealtimePublisher` | SSE + tabla `evt_log` | Bus en memoria + `evt_log` + `BroadcastChannel` |
| `Clock` | `SystemClock` | `FakeClock` con velocidad `1x / 10x / 60x` |
| `IdGenerator` | ULID criptográfico | ULID determinista opcional (con PRNG en simulación) |
| `ExchangeRateProvider` | DolarAPI + caché + manual | DolarAPI con respaldo sembrado y edición manual (calendario bancario vive en `billing/domain`) |
| `PrinterPort` | Vista previa PDF (v1) / RawBT (v2) | Vista previa en pantalla + impresión CSS |
| `Notifier` | Web Push | Notification API + sonido + vibración |
| `OutboxQueue` | Cola local IndexedDB → HTTP | Cola local IndexedDB → bus simulado con chaos |
| `TenantRegistry` | BD de plataforma | Dexie (`plt_tenants`) con tenant ficticio `demo-egrest` |

---

## 3. Estructura de `apps/demo`

```text
apps/demo/
├─ src/
│  ├─ container.ts          ← composition root exclusivo de demo (B-05)
│  ├─ adapters/
│  │  ├─ dexie/
│  │  │  ├─ db.ts           ← esquema IndexedDB tipado
│  │  │  ├─ catalogRepo.ts
│  │  │  ├─ floorRepo.ts
│  │  │  ├─ orderingRepo.ts
│  │  │  ├─ kitchenRepo.ts
│  │  │  ├─ serviceRepo.ts
│  │  │  ├─ billingRepo.ts
│  │  │  ├─ adminRepo.ts
│  │  │  ├─ platformRepo.ts
│  │  │  └─ idempotencyStore.ts
│  │  ├─ bus.ts             ← EventLog + RealtimePublisher + BroadcastChannel + chaos
│  │  ├─ fakeClock.ts       ← Clock simulado acelerable
│  │  ├─ outbox.ts          ← OutboxQueue con backoff y estados honestos
│  │  ├─ rateProvider.ts    ← DolarAPI + fallback sembrado (sin lógica de calendario bancario)
│  │  ├─ printerPreview.ts  ← vista previa de comanda + exportación imprimible
│  │  └─ localNotifier.ts   ← toast, sonido, vibración y Notification API
│  ├─ sim/
│  │  ├─ leader.ts          ← elección de pestaña líder con heartbeat
│  │  ├─ prng.ts            ← mulberry32 determinista con semilla
│  │  ├─ chaos.ts           ← apagón, latencia, pérdida de paquetes, servidor caído
│  │  ├─ actors.ts          ← bots de comensales, cocina, mesonero y caja
│  │  └─ friday.ts          ← motor de escenario "Viernes simulado"
│  ├─ seed/
│  │  ├─ parrilla.ts        ← rubro 1: Parrilla / Steakhouse venezolano
│  │  ├─ pizzeria.ts        ← rubro 2: Pizzería artesanal
│  │  ├─ sushi.ts           ← rubro 3: Sushi & Nikkei
│  │  ├─ mesas.ts           ← salón y zonas por rubro
│  │  ├─ personal.ts        ← personal con PIN visibles para demo
│  │  ├─ reglas.ts          ← reglas por defecto y feriados bancarios
│  │  └─ index.ts           ← cargador idempotente y reinicio determinista
│  ├─ shell/
│  │  ├─ RoleSwitcher.tsx   ← cambio instantáneo de rol en 1 clic
│  │  ├─ DemoPanel.tsx      ← panel flotante colapsable (caos, visibilidad, reloj, rubro)
│  │  ├─ EmergencyExport.tsx← vista imprimible de cuentas abiertas (modo apagón)
│  │  ├─ Tour.tsx           ← tour guiado de 90 segundos
│  │  ├─ ResetButton.tsx    ← reinicio limpio de BD + semilla
│  │  └─ urlState.ts        ← sincronización de ?rubro=&rol=&vis=&seed=
│  └─ main.tsx
├─ public/
└─ index.html
```

---

## 4. Esquema IndexedDB (Dexie)

Prefijo estricto por rebanada para hacer visible la propiedad de datos (**B-03**):
- `catalog`: `cat_categorias`, `cat_platos`, `cat_variantes`, `cat_grupos`
- `floor`: `flr_zonas`, `flr_mesas`, `flr_sesiones`, `flr_participantes`
- `ordering`: `ord_pedidos`, `ord_lineas`, `ord_outbox`
- `kitchen`: `kit_estaciones`, `kit_comandas`
- `service`: `svc_llamados`, `svc_feedback`
- `billing`: `bil_cuentas`, `bil_asignaciones`, `bil_pagos`, `bil_tasas` (PK `[fechaValor+fuente]`)
- `admin`: `adm_personal`, `adm_reglas`, `adm_auditoria`, `adm_turnos`
- `platform`: `plt_tenants`
- transversales: `sys_idempotency`, `evt_log`, `evt_seq`, `sim_estado`
- privado del dispositivo: `dev_presupuestos` (jamás se sincroniza ni viaja por `BroadcastChannel`)

**Reglas del almacenamiento**
1. `evt_log.seq` es monotónico **por canal**, asignado atómicamente mediante `evt_seq` en transacción Dexie.
2. `versionDeMesa` sube en cada mutación de la sesión; habilita el resync por snapshot.
3. `dev_presupuestos` nunca se replica por `BroadcastChannel` ni sale del dispositivo.
4. `sys_idempotency` registra `${tenantId}:${comando}:${idempotencyKey}` + `payloadHash` + respuesta serializada.
5. Nada de `localStorage` para datos de negocio; solo preferencias efímeras de UI.
6. Reinicio = borrar la base IndexedDB y resembrar determinísticamente.

---

## 5. Bus de eventos local y sincronización entre pestañas

- `append(e)`: asigna `seq` por canal en transacción Dexie, persiste en `evt_log`, aplica latencia/caos configurado, filtra visibilidad si el canal es `mesa:*`, notifica suscriptores locales y envía por `BroadcastChannel`.
- **Elección de líder (`sim/leader.ts`):** lease en `sim_estado` renovado cada 2 s (expira en 5 s) para que solo una pestaña ejecute el simulador y el avance automático del reloj.
- **Latencia realista:** `120 ms ± 40 ms` por defecto.

---

## 6. Reloj simulado (`FakeClock`)

`advance(ms)`, `speed(1 | 10 | 60)`, `set(instant)`, `pause()`, `resume()`.
Permite probar SLA, demoras, cooldowns y fechas bancarias (viernes tarde, sábado, lunes feriado) sin esperar ni usar `Date.now()`.

---

## 7. Modo apagón en la demo

| Control | Efecto |
|---|---|
| `offline` | El bus deja de reconocer. `OutboxQueue` retiene en `En cola`, nunca `Enviado` ni `Confirmado`. |
| `latencyMs` | Retardo artificial (`0` a `5000 ms`). |
| `dropRate` | Fallos transitorios (`0%` a `80%`) con reintento exponencial y misma `idempotencyKey`. |
| `serverDown` | Simula HTTP 503; lectura sigue operando desde IndexedDB. |
| `restore` | Restaura red, drena `ord_outbox` en orden FIFO idempotente, reconcilia agotados con motivo y hace replay desde `evt_log` o snapshot. |

Incluye exportación imprimible de cuentas abiertas (`EmergencyExport.tsx`) y batería automatizada de **20 cortes de red**: 0 perdidos, 0 duplicados, 0 falsos confirmados.

---

## 8. Motor de simulación ("Viernes simulado")

Usa `mulberry32(seed)` determinista y bots (`actors.ts`) que despachan únicamente comandos públicos de las rebanadas. Al tomar un rol humano en `RoleSwitcher`, el bot de ese rol se pausa automáticamente.

---

## 9. Datos semilla venezolanos realistas

Tres rubros con precios en centavos enteros de USD:
1. **Parrilla / Steakhouse** (`parrilla.ts`): términos de carne, extras, removibles, porciones limitadas.
2. **Pizzería artesanal** (`pizzeria.ts`): variantes de tamaño, división 1/3 con residuo al 1.er participante, alérgenos cerrados.
3. **Sushi & Nikkei** (`sushi.ts`): combos descompuestos por estación (`ORD-12`), alérgenos críticos.

PIN de demo visibles: `1111` (Mesonero), `2222` (Capitán), `3333` (Cocina), `4444` (Barra), `5555` (Caja), `9999` (Admin). Tasa: DolarAPI con timeout 2,5 s + respaldo sembrado + edición manual.

---

## 10. Shell de demo y Tour de 90 segundos

- `RoleSwitcher.tsx`, `DemoPanel.tsx`, `EmergencyExport.tsx`, `ResetButton.tsx`, `urlState.ts`, `Tour.tsx` (6 pasos en 90 s: Comensal → Apagón → Cocina/Barra → Visibilidad 3 niveles → Mesonero → Caja).

---

## 11. Pista de entrega incremental (D0–D5) y despliegue

- **D0 (M0):** shell mínima, Dexie, `FakeClock`, 1 mesa, 12 platos, 1 pedido con acuse, fronteras en CI.
- **D1 (M1–M2):** carta completa, QR+PIN, presupuesto privado, cuenta viva USD/Bs.
- **D2 (M3–M4):** proyección 3 niveles, Cocina/Barra, `RoleSwitcher`, Mesonero offline y Asistencia.
- **D3 (M5):** Caja, cobro por partes, tasa congelada, recálculo auditado, cierre saldo 0.
- **D4 (M6):** Modo apagón endurecido, exportación emergencia, prueba 20 cortes.
- **D5 (M8):** Simulador viernes, 3 rubros, tour 90 s, Workbox offline, Cloudflare Pages.

---

## 12. Criterios de aceptación de la demo

- Funciona 100% sin red con 3 rubros venezolanos.
- Cero lógica de negocio duplicada en `apps/demo`.
- Visibilidad `APAGADO`/`BASICO`/`COMPLETO` filtrada antes de `mesa:*` sin alterar historial.
- `dev_presupuestos` nunca se transmite por `BroadcastChannel` ni `evt_log`.
- Sincronización entre pestañas < 1 s; 20 cortes sin pérdida/duplicado/falso confirmado; persona 60+ completa pedido sin ayuda; tour <= 90 s.
