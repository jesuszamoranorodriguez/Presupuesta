# tasks.md: Tareas para el cambio "catalogo-tarifas"

## 1. Backend
- [ ] 1.1 Crear migración SQL para añadir columna `tarifa_id` a la tabla `partidas`: UUID, FK a `tarifas(id)` con `ON DELETE SET NULL`, e índice.
- [ ] 1.2 Añadir el valor `"catalogo"` al enum `origen_partida` existente en la base de datos y en el código TypeScript.
- [ ] 1.3 Crear policies RLS para la tabla `tarifas`: SELECT, INSERT, UPDATE, DELETE filtradas por `propietario_id = auth.uid()`.
- [ ] 1.4 Otorgar permisos a `authenticated` y `service_role` en la tabla `tarifas`: `grant select, insert, update, delete on table public.tarifas to authenticated; grant select, insert, update, delete on table public.tarifas to service_role;`.
- [ ] 1.5 Crear trigger de actualizado_en en la tabla `tarifas`.
- [ ] 1.6 En la action de generar la propuesta con IA, resolver cada `tarifa_id` en el servidor: si la tarifa existe, está activa y es del profesional, usar su `precio_sin_iva` como `precio_unitario`, `origen = 'catalogo'` y `confianza = 'alto'`; si no, ignorar el `tarifa_id` y tratar la partida como estimación normal de IA.
- [ ] 1.7 Incluir las tarifas activas (máx. 100) en el prompt de la IA (web/src/lib/ia/prompt.ts). La tarea 1.4 solo añade `tarifa_id` opcional al esquema Zod.

## 2. Frontend
- [ ] 2.1 Crear la sección "Tarifas" en el panel del profesional con CRUD: crear nueva tarifa, editar tarifa existente, desactivar (activar/desactivar toggle), y búsqueda/filtro por nombre o tipo.
- [ ] 2.2 Mostrar en las partidas una etiqueta "Del catálogo" cuando el origen sea `catalogo`.
- [ ] 2.3 Añadir "Tarifas" a la navegación del panel.

## 3. Verificación (qa-seguridad)
- [ ] 3.1 Probar `npm run lint && npm run typecheck && npm run build && npm run test` y asegurar que no haya errores.
- [ ] 3.2 Flujo en móvil: probar la sección de tarifas en resolución 390x844, verificando que el diseño sea responsive y accesible.
- [ ] 3.3 Verificar en la base de datos que las policies RLS funcionen correctamente: como profesional X solo vea sus tarifas, como otro usuario no vea nada (o solo las propias si aplica).
- [ ] 3.4 Comprobar que la IA reciba como máximo 100 tarifas activas al generar un prompt; validar que las tarifas inactivas no aparezcan.
- [ ] 3.5 Validar que editar o desactivar una tarifa no rompa presupuestos existentes: crear un presupuesto con una tarifa, luego desactivar/editar la tarifa y confirmar que el presupuesto mantiene el precio copiado y el `tarifa_id` sin cambios.
- [ ] 3.6 Ejecutar tests unitarios de la resolución de `tarifa_id`: casos válido, inexistente, ajeno y inactivo.
