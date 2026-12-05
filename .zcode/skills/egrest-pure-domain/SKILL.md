---
name: egrest-pure-domain
description: Implementa entidades, máquinas de estado, casos de uso puros y pruebas unitarias nombradas por invariante en packages/slices/<slice>/domain y application. Usar al programar reglas de negocio de cualquier rebanada.
---

# Propósito
Implementar lógica de negocio 100% pura, determinista y cubierta por pruebas unitarias trazables a cada invariante (`G-xx`, `CAT-xx`, `FLR-xx`, `ORD-xx`, `KIT-xx`, `SVC-xx`, `BIL-xx`, `ADM-xx`, `PLT-xx`).

# Entrada esperada
- Rebanada objetivo, entidades, comandos e invariantes especificados en `docs/EGREST-DOMAIN.md` v1.1 y el prompt actual.

# Procedimiento obligatorio
1. Cero `Date.now()`, `new Date()`, `Math.random()`, `fetch`, `any` o `throw` por negocio en `domain/`.
2. Todo dinero en centavos enteros de USD (`Money`); redondeo entero `half-up`; residuo de división al primer participante.
3. Retorna siempre `Result<T, DomainError>` usando los códigos del catálogo §14 de `EGREST-DOMAIN.md`.
4. Toda mutación de comando valida idempotencia mediante `IdempotencyStore`.
5. Escribe pruebas unitarias puras en `packages/slices/<slice>/tests/` con formato `describe('<slice>.<INV>.<escenario>')`, cubriendo caso feliz y cada rechazo de invariante.
6. Exporta solo la API pública aprobada desde `packages/slices/<slice>/index.ts`.

# Salida esperada
- Código de `domain/`, `application/`, `events/` y `tests/`.
- `pnpm run typecheck && pnpm run lint && pnpm run check:boundaries && pnpm test` en verde.
