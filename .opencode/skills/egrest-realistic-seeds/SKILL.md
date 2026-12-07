---
name: egrest-realistic-seeds
description: Crea datos semilla venezolanos realistas (Parrilla, Pizzería, Sushi), mesas, personal y tasa BCV sembrada con PRNG determinista. Usar en D0 y D5.
---

# Propósito
Poblar `apps/demo` con catálogos, precios en centavos enteros de USD, modificadores, alérgenos de lista cerrada y escenarios verosímiles del mercado venezolano sin depender de red.

# Entrada esperada
- Rubro(s) objetivo (`parrilla`, `pizzeria`, `sushi`) y semilla numérica para `mulberry32`.

# Procedimiento obligatorio
1. Todos los precios y deltas en centavos enteros de USD (ej. `$12.50` = `1250`).
2. Usar exclusivamente los 14 alérgenos válidos de la lista cerrada (`MOLUSCOS`, no `MOLISCOS`).
3. Asignar `estacionId` obligatoria y estado de `iva` explícito según el escenario a demostrar.
4. El sembrado debe pasar por los mismos contratos/tipos del dominio y ser idempotente al pulsar `ResetButton`.
5. Incluir personal con PINs visibles de demo (`1111`, `2222`, `3333`, `4444`, `5555`, `9999`) y feriados bancarios venezolanos en `reglas.ts`.

# Salida esperada
- Archivos en `apps/demo/src/seed/` + test verificando que todos los seeds cumplen las invariantes de `catalog`, `floor` y `billing`.
