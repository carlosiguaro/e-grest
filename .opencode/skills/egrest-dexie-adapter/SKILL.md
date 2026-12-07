---
name: egrest-dexie-adapter
description: Construye adaptadores IndexedDB con Dexie para apps/demo respetando prefijos de tabla por rebanada (B-03), atomicidad de secuencias e idempotencia. Usar al conectar una rebanada a la demo only-browser.
---

# Propósito
Implementar los puertos `*Repo` e `IdempotencyStore` sobre `EgrestDemoDB` sin duplicar ninguna regla de negocio.

# Entrada esperada
- Puerto de repositorio definido en `packages/slices/<slice>/application/` y prefijo de tablas asignado en `docs/EGREST-DEMO.md` §4.

# Procedimiento obligatorio
1. Un adaptador en `apps/demo/src/adapters/dexie/<slice>Repo.ts` toca **únicamente** las tablas de su prefijo (`cat_`, `flr_`, `ord_`, `kit_`, `svc_`, `bil_`, `adm_`, `plt_`).
2. Prohibido `Table<any, string>` y prohibido `localStorage` para datos de negocio.
3. Nunca pongas validaciones de reglas de negocio (`if` de dominio) dentro del adaptador; delega al dominio.
4. `dev_presupuestos` jamás se lee ni escribe desde adaptadores sincronizados ni se envía por `BroadcastChannel`.
5. Escribe pruebas de integración del adaptador usando `fake-indexeddb` en Vitest (verificando CRUD, transacciones, `bil_tasas` con clave `[fechaValor+fuente]` y `sys_idempotency`).

# Salida esperada
- Adaptador tipado + pruebas con `fake-indexeddb` pasando.
