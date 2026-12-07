---
name: egrest-boundary-check
description: Ejecuta la auditoría integral de fronteras B-01..B-07, tipado estricto, ESLint, pruebas y presupuesto de peso (< 200 KB) de la carta. Usar antes de cerrar cualquier etapa o al diagnosticar violaciones de arquitectura.
---

# Propósito
Detectar y corregir de inmediato cualquier fuga entre rebanadas, impureza en dominio o exceso de peso del bundle inicial.

# Entrada esperada
- Estado actual del workspace tras una implementación.

# Procedimiento obligatorio
1. Ejecuta en orden:
   - `pnpm run typecheck`
   - `pnpm run lint`
   - `pnpm run check:boundaries`
   - `pnpm test`
   - `pnpm run build:demo`
2. Si `check:boundaries` falla, reubica la dependencia respetando `index.ts` público o contratos de `events/`; **nunca** modifiques `.dependency-cruiser.cjs` ni `eslint.config.mjs` para silenciar un fallo.
3. Inspecciona el reporte de Vite en `build:demo` y confirma que el entry chunk + CSS de la ruta inicial del comensal permanezca `< 200 KB` gzipped.

# Salida esperada
- Salida completa y limpia de todos los comandos + tamaño gzipped medido de la ruta inicial.
