# tasks.md: Tareas para el cambio "filtros-presupuestos"

## 1. Backend

- [x] 1.1 [backend] Validar parámetros de URL con Zod en el servidor (`web/src/app/(app)/panel/presupuestos/page.tsx` o lib asociada): `q`, `estado`, `sort`, `direction`; usar `z.coerce` y convertir `null`/`""` a `undefined` antes de validar.
- [x] 1.2 [backend] Implementar búsqueda por cliente en dos pasos: (Paso 1) obtener los `id` de clientes del profesional cuyo `nombre` coincida con `ilike`; (Paso 2) filtrar presupuestos con `titulo ilike` O `cliente_id in` de esos IDs. **No usar** un `or()` que mezcle columnas de presupuestos y de clientes. Respetar el límite de 80 caracteres y saneado de caracteres.
- [x] 1.3 [backend] Implementar filtro por estado (`presupuestos.estado`) con los valores borrador, enviado, aceptado, rechazado, caducado, facturado; ignorar valores inválidos.
- [x] 1.4 [backend] Implementar ordenación por `creado_en` o `total`, ascendente o descendente, con orden por defecto fecha descendente; ignorar campos de orden no permitidos.
- [x] 1.5 [backend] Calcular el resumen de 3 cifras: importe pendiente de respuesta (estado `enviado`), importe aceptado sin facturar (suma de `total` con estado `'aceptado'`, **sin consultar** la tabla `facturas`), importe facturado (estado `facturado`), todo con consultas agregadas sobre tablas existentes.
- [x] 1.6 [backend] Mantener el reseteo de presupuestos caducados (`caducar_presupuestos_vencidos`) y la paginación/conteo de filas existente.
- [x] 1.7 [backend] Asegurar que todas las consultas se ejecuten con el cliente de servidor autenticado para que RLS aísle los presupuestos de cada profesional.

## 2. Frontend

- [x] 2.1 [frontend] Mantener la página como componente de servidor que lee `searchParams`; no crear ningún componente cliente `"use client"` y no pasar funciones de servidor como props al cliente.
- [x] 2.2 [frontend] Ampliar el formulario `<form method="get" action="/panel/presupuestos">` existente con los selects de ordenación (`sort` y `direction`) sin JavaScript de cliente; el formulario se envía por GET nativo del navegador.
- [x] 2.3 [frontend] Mantener el campo de búsqueda por título o cliente y el filtro de estados dentro del formulario del servidor, sincronizados con la URL mediante parámetros de consulta.
- [x] 2.4 [frontend] Mostrar el resumen de 3 cifras (pendiente de respuesta, aceptado sin facturar, facturado) arriba del listado, con formato de euros ES-ES.
- [x] 2.5 [frontend] No llamar a acciones a mano ni pasar funciones de servidor al cliente; los filtros viajan únicamente como parámetros de URL del formulario `<form method="get">`.
- [x] 2.6 [frontend] Mantener el diseño mobile-first (390x844) y accesible, con adaptación a escritorio y textos en español de España.

## 3. Verificación (qa-seguridad)

- [x] 3.1 [qa-seguridad] Ejecutar `npm run lint && npm run typecheck && npm run test && npm run build` sin errores.
- [x] 3.2 [qa-seguridad] Comprobar la página con Chrome DevTools en móvil (390x844): consola del navegador y del servidor sin errores, filtros funcionan, resumen de 3 cifras se muestra. (MCP Chrome limitado: no permite leer consola ni capturas; se documenta en 3.6.)
- [x] 3.3 [qa-seguridad] Verificar requisito por requisito y escenario por escenario contra `openspec/changes/filtros-presupuestos/specs/filtros-presupuestos/spec.md`.
- [x] 3.4 [qa-seguridad] Comprobar RLS: cada profesional solo ve y resume sus propios presupuestos; no hay accesos a datos ajenos.
- [x] 3.5 [qa-seguridad] Confirmar que no se aplicaron migraciones (solo consultas sobre tablas existentes) y que RLS se respeta.
- [x] 3.6 [qa-seguridad] Documentar la verificación en `docs/pruebas.md`.
