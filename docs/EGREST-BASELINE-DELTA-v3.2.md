# EGREST-BASELINE — Consolidado de Línea Base v3.2

> Este documento registra el estado oficial **v3.2** resultante del Acta de Aceptación E1 sobre `EGREST-BASELINE.md` v3.1.
> Coloca también tu archivo original `EGREST-BASELINE.md` v3.1 en esta carpeta si deseas conservar el histórico completo.

## Cambios congelados en v3.2 (sobre v3.1)

1. **Alcance de v1 cierra en M8:**
   - En v1 se construyen los puertos `PrinterPort` (con adaptador de vista previa PDF/impresión CSS) y `TranslationPort` (con edición manual).
   - Impresión térmica RawBT y traducción asistida por IA pasan definitivamente a **v2** (resuelve contradicción §6 vs §10.1).
2. **Pre-cuenta dual bajo aviso obligatorio C-28:**
   - Modo `PARCIAL` (por defecto): consumo base sin línea de total con impuestos, avisando que impuestos y monto final se calculan en caja.
   - Modo `DESGLOSADO` (configurable por el dueño cuando todos los productos tienen IVA asignado): subtotal, IVA desglosado (`INCLUIDO` no suma encima; `APARTE` suma), servicio sobre precio de carta (`base`) y total estimado con impuestos, siempre bajo el aviso C-28 (*"Pre-cuenta de control interno. No es factura fiscal. El monto final lo emite caja."*).
3. **Modo Mesonero Offline ("Libreta Virtual", ampliación de C-19 + C-20):**
   - El mesonero puede abrir mesa y tomar pedidos para clientes sin teléfono (p. ej. adultos mayores) incluso sin conexión a internet, asociándolos a un `Participante` virtual con apodo/nombre y encolando `AbrirMesa` + `EnviarPedido` en orden FIFO con ULID generados en cliente y estado honesto `En cola`.
4. **Feedback mínimo y embudo de escaneo confirmados en v1:**
   - `EnviarFeedback` mínimo (calificación 1–5 + etiqueta opcional) en `service`.
   - Evento `mesa.escaneada` en `floor` para alimentar `EmbudoEscaneo` en M7.
5. **Propiedad de comandos corregida (§8.3):**
   - `PedirCuenta` y `CuentaViva` pertenecen exclusivamente a `billing` (eliminados de `ordering`).
6. **Controles operativos de presupuesto y rendimiento:**
   - Límite de memoria por instancia Node (`--max-old-space-size=256`) y pool PostgreSQL (`max: 5`) para operar hasta ~20 locales en 1 VPS de 8 GB RAM (C-39, C-45).
   - Verificación de bundle `< 200 KB` gzipped para la ruta inicial del comensal con code-splitting obligatorio por rol.
