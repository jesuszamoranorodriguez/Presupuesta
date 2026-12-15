# design.md: Decisiones de diseño para "catalogo-tarifas"

## Mobile-first para la sección de tarifas
- La interfaz de gestión de tarifas (CRUD) se diseña prioritariamente para móvil (390x844 px).
- El listado de tarifas activas se muestra en un diseño compacto con tarjetas verticales.
- En escritorio se adapta con columnas adicionales, pero la experiencia móvil es la base.

## Spanish locale para todos los textos
- Todos los mensajes, etiquetas, fechas y nombres de moneda están en formato ES-ES.
- Ejemplos: "Precio sin IVA", "Activa/Inactiva", "Creado el 14/12/2026", "Euros (€)".

## Humano en el bucle: profesional confirma precios aun venidos del catálogo
- Cuando la IA sugiere un precio basado en una tarifa, el profesional debe revisar y confirmar antes de guardar el presupuesto.
- La interfaz muestra el precio de la tarifa como referencia, pero el usuario puede editarlo antes de confirmar el presupuesto.

## Estructura de datos coherente con esquema existente
- La tabla `tarifas` sigue las convenciones del proyecto: nombres en español, timestamps `creado_en` / `actualizado_en`, relación `propietario_id -> profiles`.
- El enum `origen_partida` se extiende con `"catalogo"` sin tilde, consistente con los valores existentes `cliente`, `manual`, etc.
- `tipo` reutiliza el enum `public.tipo_partida` y `unidad` es text con check, igual que en `partidas`, para que una tarifa se copie a una partida sin conversiones.

## Precio resuelto en el servidor
- La IA nunca decide el precio de una tarifa: solo devuelve un `tarifa_id` opcional. El servidor comprueba que la tarifa existe, está activa y es del profesional, y copia su `precio_sin_iva` a `partidas.precio_unitario`.
- La partida guarda una copia del precio y el `tarifa_id` (FK con `on delete set null`), así que editar, desactivar o borrar una tarifa no cambia presupuestos existentes.
