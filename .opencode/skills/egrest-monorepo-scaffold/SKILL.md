---
name: egrest-monorepo-scaffold
description: Crea o extiende la estructura del monorepo E-GREST, paquetes workspace y rebanadas verticales cumpliendo B-01 a B-07. Usar al iniciar M0 o crear una nueva carpeta de rebanada o app.
---

# Propósito
Crear paquetes de workspace (`@egrest/kernel`, `@egrest/shared-infra`, `@egrest/slice-*`, `@egrest/demo`, `@egrest/server`, `@egrest/web`) con estructura idéntica, `tsconfig.json` heredando de `tsconfig.base.json`, `package.json` ESM y superficie pública única `index.ts`.

# Entrada esperada
- Nombre del paquete o rebanada a inicializar.
- Lista de dependencias workspace autorizadas por las reglas B-01..B-07.

# Procedimiento obligatorio
1. Para cada rebanada en `packages/slices/<slice>/`, crea: `package.json`, `tsconfig.json`, `index.ts`, `domain/`, `application/`, `adapters/`, `ui/`, `events/`, `tests/`.
2. En `package.json` de cada rebanada declara `"exports": { ".": { "types": "./index.ts", "import": "./index.ts" } }` para impedir importaciones profundas a nivel de resolvedor.
3. Actualiza `references` en el `tsconfig.json` raíz.
4. Nunca crees carpetas llamadas `utils/` o `helpers/` (B-07).

# Salida esperada
- Paquetes creados y referenciados.
- `pnpm run typecheck && pnpm run check:boundaries` en verde.
