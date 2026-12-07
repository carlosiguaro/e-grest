---
name: egrest-offline-outbox
description: Implementa PWA offline con Workbox, cola de salida OutboxQueue con backoff exponencial e idempotencia, modo mesonero offline y pruebas de 20 cortes de red. Usar en M0 (base), M4 (libreta mesonero) y M6 (endurecimiento).
---

# Propósito
Garantizar operación honesta y sin pérdida bajo red intermitente o apagón total (C-20, Anexo A #12 y #13).

# Entrada esperada
- Comandos que soportan encolado offline (`EnviarPedido`, `AbrirMesa` en modo mesonero, `TomarComanda`, `MarcarListo`).

# Procedimiento obligatorio
1. Estados visibles estrictos en `ord_outbox`: `Borrador` → `En cola` → `Enviado` → `Confirmado` | `Fallido`.
2. Prohibido marcar `Confirmado` o `Enviado` sin `ack` real del servidor/bus.
3. Reintentos con backoff exponencial + jitter preservando la misma `idempotencyKey` y orden FIFO por sesión (vital para `AbrirMesa` + `EnviarPedido` offline del mesonero).
4. Si el servidor rechaza un ítem agotado al drenar la cola, marca `Fallido` con motivo visible sin bloquear el resto de la cola.
5. En M6, validar mediante batería determinista de 20 cortes de red: 0 perdidos, 0 duplicados, 0 falsos confirmados.

# Salida esperada
- Implementación de `OutboxQueue` + Workbox + prueba de cortes de red pasando.
