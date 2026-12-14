# tasks.md: Tareas para el cambio "catalogo-tarifas"

## 1. Backend
- [ ] 1.1 Crear migración SQL para la tabla `tarifas` con los campos: id (UUID primary key), propietario_id (UUID ref profiles), nombre (text), tipo (enum material/mano_obra/desplazamiento), unidad (enum ud/h/m/m²/servicio), precio_sin_iva (numeric 12,2), activa (boolean default true), creado_en, actualizado_en.
- [ ] 1.2 Añadir el valor `"catalogo"` al enum `origen_partida` existente en la base de datos y en el código TypeScript.
- [ ] 1.3 Crear policies RLS para la tabla `tarifas`: SELECT, INSERT, UPDATE, DELETE filtradas por `propietario_id = auth.uid()`.
- [ ] 1.4 Actualizar el esquema Zod en `lib/ia/esquema.ts` para incluir el campo opcional `tarifa_id` y validar que la IA reciba como máximo 100 tarifas activas.
- [ ] 1.5 Crear action del servidor para leer tarifas activas del profesional actual, limitado a 100 registros, para incluir en el prompt de IA.

## 2. Frontend
- [ ] 2.1 Crear la sección "Tarifas" en el panel del profesional con CRUD: crear nueva tarifa, editar tarifa existente, desactivar (activar/desactivar toggle), y búsqueda/filtro por nombre o tipo.
- [ ] 2.2 Integrar el componente de selección de tarifas en el formulario de nuevo presupuesto, mostrando solo tarifas activas y permitiendo elegir una o omitirla.
- [ ] 2.3 Mostrar la lista de tarifas activas (máx 100) en el prompt de IA (por ejemplo, como opciones previas al envío a Groq), con nombre, tipo y unidad para que la IA pueda sugerir partidas con tarifa.

## 3. Verificación (qa-seguridad)
- [ ] 3.1 Probar `npm run lint && npm run typecheck && npm run build` y asegurar que no haya errores.
- [ ] 3.2 Flujo en móvil: probar la sección de tarifas en resolución 390x844, verificando que el diseño sea responsive y accesible.
- [ ] 3.3 Verificar en la base de datos que las policies RLS funcionen correctamente: como profesional X solo vea sus tarifas, como otro usuario no vea nada (o solo las propias si aplica).
- [ ] 3.4 Comprobar que la IA reciba como máximo 100 tarifas activas al generar un prompt; validar que las tarifas inactivas no aparezcan.
- [ ] 3.5 Validar que editar o desactivar una tarifa no rompa presupuestos existentes: crear un presupuesto con una tarifa, luego desactivar/editar la tarifa y confirmar que el presupuesto mantiene el precio copiado y el tarifa_id unchanged.
