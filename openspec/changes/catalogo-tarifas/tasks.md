# tasks.md: Tareas para el cambio "catalogo-tarifas"

## 1. Backend
- [ ] 1.1 [backend] Migración `add_tarifas`: tabla `public.tarifas` (id uuid pk, propietario_id uuid ref profiles on delete cascade, nombre text, tipo `public.tipo_partida`, unidad text con check ud/h/m/m²/servicio, precio_sin_iva numeric(12,2) >= 0, activa boolean default true, creado_en y actualizado_en timestamptz) con índice por propietario_id.
- [ ] 1.2 [backend] En la misma migración: RLS activado y políticas SELECT, INSERT, UPDATE y DELETE con `propietario_id = auth.uid()`; grants select, insert, update y delete a `authenticated` y a `service_role`; trigger que actualiza `actualizado_en`.
- [ ] 1.3 [backend] Migración `add_tarifa_id_partidas`: añadir el valor `catalogo` al enum `origen_partida` y la columna `partidas.tarifa_id` (uuid, FK a tarifas con on delete set null) con índice. Actualizar los tipos TypeScript del origen.
- [ ] 1.4 [backend] Añadir `tarifa_id` opcional al esquema Zod de la partida propuesta (`web/src/lib/ia/esquema.ts`).
- [ ] 1.5 [backend] Leer las tarifas activas del profesional (máx. 100) e incluirlas en el prompt de la IA con su id, nombre, tipo, unidad y precio (`web/src/lib/ia/prompt.ts` y la action de IA).
- [ ] 1.6 [backend] Resolver cada `tarifa_id` en el servidor al guardar la propuesta: si la tarifa existe, está activa y es del profesional, usar su `precio_sin_iva` como `precio_unitario`, `origen = 'catalogo'`, `confianza = 'alto'` y guardar `tarifa_id`; si no, ignorar el `tarifa_id` y tratar la partida como estimación normal de IA. `precio_confirmado` sigue siendo false en todos los casos.
- [ ] 1.7 [backend] Server actions de tarifas: crear, editar, activar/desactivar y listar con búsqueda por nombre y filtro por tipo, validadas con Zod.

## 2. Frontend
- [ ] 2.1 [frontend] Página `/panel/tarifas`: listado en tarjetas (móvil primero) con búsqueda y filtro por tipo, formulario para crear y editar, e interruptor Activa/Inactiva. Estado vacío con botón para crear la primera tarifa.
- [ ] 2.2 [frontend] Etiqueta "Del catálogo" en las partidas con `origen = 'catalogo'`; el precio sigue siendo editable y pendiente de confirmar.
- [ ] 2.3 [frontend] Añadir "Tarifas" a la navegación del panel.

## 3. Verificación (qa-seguridad)
- [ ] 3.1 [qa-seguridad] Tests unitarios de la resolución de `tarifa_id`: válido, inexistente, de otro profesional e inactivo.
- [ ] 3.2 [qa-seguridad] `npm run lint && npm run typecheck && npm run test && npm run build` sin errores.
- [ ] 3.3 [qa-seguridad] RLS con dos cuentas de prueba: cada profesional solo ve y modifica sus tarifas. Revisar los advisors de Supabase.
- [ ] 3.4 [qa-seguridad] Flujo en móvil (390x844) con Chrome DevTools: crear tarifas, generar un presupuesto con IA, ver partidas "Del catálogo" con su precio y confirmar precios antes de enviar.
- [ ] 3.5 [qa-seguridad] Editar y desactivar una tarifa usada y comprobar que el presupuesto existente mantiene precio y `tarifa_id`.
- [ ] 3.6 [qa-seguridad] Verificar requisito por requisito y escenario por escenario contra `specs/catalogo-tarifas/spec.md` y documentarlo en `docs/pruebas.md`.
