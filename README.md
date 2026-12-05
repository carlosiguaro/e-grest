# E-GREST — Monorepo Base (Preparación E2)

Capa de servicio digital del salón para restaurantes en Venezuela.
Arquitectura **Hexagonal + Vertical Slicing** en despliegue único.

## Arranque inicial (antes de M0-01)

```bash
# 1. Inicializar repositorio limpio
git init -b main

# 2. Verificar versiones de herramientas (Node >= 22.12 y pnpm >= 10)
node -v && pnpm -v

# 3. Instalar dependencias y generar pnpm-lock.yaml
pnpm install

# 4. Ejecutar verificación previa obligatoria
pnpm run verify:all
```

## Preparación en ZCode (Desktop + GLM 5.4)

1. Abre esta carpeta `egrest/` como workspace aislado.
2. En **Manage plugins** (scope Workspace) y **Settings → MCP Servers**, desactiva plugins y MCP heredados de otros proyectos (C-41).
3. Verifica que `~/.zcode/AGENTS.md` no tenga reglas de otros proyectos.
4. Ejecuta `/reload` en ZCode y confirma que solo estén activas las 7 skills `egrest-*` desde `.zcode/skills/`.
