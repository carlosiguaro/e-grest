---
name: egrest-sse-transport
description: Implementa transporte de eventos en tiempo real SSE sobre HTTP/2 con EventEnvelope, seq monotónico por canal, latido 20-25s, Last-Event-ID, resync por snapshot y respaldo por sondeo. Usar en M3 y en el bus local equivalente de demo.
---

# Propósito
Entregar tiempo real fiable sin WebSocket ni Redis, con filtrado server-side obligatorio de visibilidad del timeline (C-11, G-11).

# Entrada esperada
- Contratos de `events/` de las rebanadas activas y catálogo de canales (`mesa:`, `salon:`, `estacion:`, `caja:`, `admin:`).

# Procedimiento obligatorio
1. Cumple las 6 condiciones obligatorias: HTTP/2, latido (`: ping\n\n`) cada 20–25 s, cabeceras `Cache-Control: no-cache`, `X-Accel-Buffering: no`, secuencia `seq` monotónica por canal en `evt_log`, manejo de `visibilitychange` en móvil y fallback por polling corto.
2. Reanudación por `Last-Event-ID`: si el hueco excede el límite o `versionDeMesa` queda atrás, entrega snapshot completo + nuevo `seq`.
3. Aplica el filtro de visibilidad (`APAGADO` / `BASICO` / `COMPLETO`) **antes** de publicar al canal `mesa:*`. Jamás envíes estados internos prohibidos al cliente ni incluyas PIN en payloads.
4. Incluye prueba de contrato demostrando que con `APAGADO` el suscriptor de `mesa:*` recibe acuse y cero estados internos.

# Salida esperada
- Implementación de transporte + pruebas de contrato de visibilidad, secuencia y reconexión en verde.
