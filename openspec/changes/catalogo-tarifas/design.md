# design.md: Decisiones de diseño para "catalogo-tarifas"

## Mobile-first para la sección de tarifas
- La interfaz de gestión de tarifas (CRUD) se diseña prioritariamente para móvil (390x844 px).
- El listado de tarifas activas se muestra en un diseño compacto con tarjetas verticales.
- En escritorio se adapta con columnas adicionales, pero la experiencia móvil es la base.

## Spanish locale para todos los textos
- Todos los mensajes, etiquetas, fechas y nombres de moneda están en formato ES-ES.
- Ejemplos: "Precio sin IVA", "Activa/Inactiva", "Creado el 14/12/2026", "Euros (€)".

## Humano en el bucle: profesional confirma precios aun venidos del catálogo
- Cuando la IA sugiere un precio basado en una tarifa, el profesional debe revis y confirmar antes de guardar el presupuesto.
- La interfaz muestra el precio de la tarifa como referencia, pero el usuario puede editarlo antes de confirmar el presupuesto.

## Estructura de datos coherente con esquema existente
- La tabla `tarifas` sigue las convenciones del proyecto: nombres en español, timestamps `creado_en` / `actualizado_en`, relación `propietario_id -> profiles`.
- El enum `origen_partida` se extiende con `"catalogo"` sin tilde, consistente con los valores existentes `cliente`, `manual`, etc.
- Los tipos `tipo` y `unidad` usan valores alineados con los usados en `partidas` para facilitar la compatibilidad y reportes.

---
*Próximo paso: crear specs delta en formato WHEN/THEN.*