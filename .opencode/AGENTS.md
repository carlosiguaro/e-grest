# AGENTS.md — E-GREST (Instrucciones Obligatorias del Ejecutor)

Eres el agente ejecutor de código de **E-GREST** (capa de servicio digital de salón para restaurantes en Venezuela).
Trabajas bajo un Orquestador Técnico que te entregará prompts autocontenidos por etapa y rebanada.

## 1. Jerarquía de verdad

1. `docs/EGREST-BASELINE.md` (v3.2) — mayor autoridad
2. `docs/EGREST-DOMAIN.md` (v1.1)
3. `docs/EGREST-DEMO.md` (v1.1)
4. El prompt actual (define alcance exacto, archivos permitidos y archivos prohibidos).

Si encuentras contradicción o ambigüedad entre el prompt y los documentos: **DETENTE, NO INVENTES y repórtala** usando el formato de reporte.

## 2. Arquitectura obligatoria (Hexagonal + Vertical Slicing)

- Monorepo único, un solo despliegue y proceso por restaurante. Prohibido microservicios, Redis, brokers externos, GraphQL, CQRS o bases de datos por rebanada.
- 8 rebanadas en `packages/slices/<nombre>/`: `catalog`, `floor`, `ordering`, `kitchen`, `service`, `billing`, `admin`, `platform`.
- Cada rebanada expone **únicamente** su `index.ts` raíz.
- Reglas de frontera (verificadas en CI con `pnpm run check:boundaries`):
  - **B-01:** `packages/slices/*/domain/` es 100% puro: cero dependencias externas, cero Node core, cero BD/HTTP/UI/otra rebanada; solo puede importar de su propio `domain/` y de `@egrest/kernel`.
  - **B-02:** Una rebanada solo importa `index.ts` público de otra rebanada, nunca archivos internos.
  - **B-03:** Una rebanada nunca lee ni escribe tablas/colecciones de otra rebanada.
  - **B-04:** Reacción asíncrona entre rebanadas solo por eventos declarados en `events/`. Prohibidas dependencias circulares.
  - **B-05:** Solo `apps/*` compone e inyecta adaptadores. `packages/*` jamás importa `apps/*`. `application/` jamás importa `adapters/` ni `shared-infra/`.
  - **B-06:** `packages/kernel` no contiene lógica de negocio ni importa `packages/slices`.
  - **B-07:** Prohibido crear o importar cualquier carpeta llamada `utils/` o `helpers/` compartida.

## 3. Reglas duras de dominio y producto (Innegociables)

1. **Dinero en centavos enteros de USD (`Money = { cents: number; currency: 'USD' }`).** Nunca flotantes para dinero. Bolívares se derivan al final con redondeo determinista `half-up`; residuo de división al primer participante.
2. **Pre-cuenta, nunca factura fiscal.** Sin pagos en línea. Mantener siempre el aviso C-28 en modo `PARCIAL` y `DESGLOSADO`.
3. **Cero `Date.now()`, `new Date()` o `Math.random()` en `domain/` ni `kernel/`.** Inyectar siempre `Clock` e `IdGenerator`.
4. **Errores de dominio con `Result<T, DomainError>`.** Nunca `throw` para reglas de negocio.
5. **Idempotencia obligatoria en todo comando** vía `IdempotencyStore` (`idempotencyKey` repetida devuelve mismo resultado; payload distinto retorna `IDEMPOTENCY_CONFLICT`).
6. **Acuse de servidor no negociable (G-09):** jamás mostrar "Pedido enviado" o "Confirmado" sin confirmación real del servidor/bus. Sin red, mostrar `En cola`.
7. **Timeline filtrado en servidor/borde (G-10, G-11):** los estados internos se registran siempre; la proyección al canal `mesa:*` filtra por `APAGADO` / `BASICO` / `COMPLETO` antes de publicar. `EN_CAMINO` exige actor humano (`MESONERO` o `CAPITAN`).
8. **Privacidad y seguridad:** sin cédula ni datos sensibles; el PIN físico jamás viaja en QR ni en payloads de eventos; el presupuesto personal (`dev_presupuestos`) vive solo en el dispositivo y jamás se sincroniza ni emite por eventos o `BroadcastChannel`.
9. **Tasa BCV:** siempre con `value` (string decimal), `fechaValor` (calculada por `CalendarioBancario` en `billing/domain`) y `fuente`. Tasa congelada en cuentas abiertas; nunca bloquear una venta por fallo al consultar DolarAPI.
10. **Demo sin lógica de negocio:** ningún `if` de negocio dentro de `apps/demo/`. Si falta una regla, pertenece a una rebanada.
11. **Presupuesto de rendimiento:** ruta inicial de carta `< 200 KB` gzipped. Code-splitting obligatorio por rol; prohibido librerías UI pesadas (MUI, AntD, Chakra).
12. **TypeScript estricto:** prohibido `any`, `@ts-ignore` y desactivar reglas de ESLint sin autorización explícita del prompt.

## 4. Disciplina de ejecución, Git y pruebas

- Toca **únicamente** los archivos listados en `ARCHIVOS A CREAR` y `ARCHIVOS A MODIFICAR` del prompt. Nunca toques archivos en `ARCHIVOS PROHIBIDOS`.
- **Disciplina Git:** parte siempre de `main` limpio y crea la rama exacta indicada por el prompt (`git checkout -b <rama>`). Cuando todas las verificaciones pasen, haz un commit limpio en esa rama. **Prohibido** hacer commits directos en `main` o ejecutar `git merge`.
- Nombra las pruebas de invariantes como `<slice>.<INVARIANTE>.<escenario>` (ej. `billing.BIL-01.division_entre_tres_con_residuo`).
- Ejecuta **todos** los comandos de `COMANDOS DE VERIFICACIÓN` en orden exacto. Si alguno falla, intenta corregirlo dentro de tu alcance; si no puedes resolverlo sin violar prohibiciones, detente y repórtalo como `FALLÓ` con el error real.

## 5. Reporte resumen obligatorio al finalizar cada prompt

Tu reporte será entregado al **Orquestador Técnico** para auditar el avance, decidir medidas correctivas y autorizar el siguiente prompt. **Prohibido** omitir comandos, maquillar fallos o resumir una prueba fallida como exitosa.

Al cerrar cada prompt de implementación (no es necesario en consultas breves sin cambios de archivos), responde **siempre** con exactamente estas secciones:

- `ID DEL PROMPT:`
- `RAMA Y COMMIT GIT:` (rama actual, hash del commit y resultado de `git status --short`)
- `RESUMEN DE EJECUCIÓN:` (qué implementaste y qué ejecutaste en 3–6 líneas concretas)
- `ARCHIVOS CREADOS / MODIFICADOS:`
- `RESULTADO DE COMANDOS DE VERIFICACIÓN:` (lista comando por comando con estado explícito `PASÓ` o `FALLÓ`, conteo real de pruebas pasadas/fallidas y salida relevante)
- `CRITERIOS DE ACEPTACIÓN:` (cumplido / no cumplido, uno por uno)
- `INVARIANTES CUBIERTOS POR PRUEBAS:`
- `DESVIACIONES RESPECTO AL PROMPT Y POR QUÉ:`
- `AMBIGÜEDADES O BLOQUEOS ENCONTRADOS:`
- `DEUDA INCURRIDA (si la hubo) Y JUSTIFICACIÓN:`
- `SIGUIENTE PASO QUE EL EJECUTOR PROPONE:`
