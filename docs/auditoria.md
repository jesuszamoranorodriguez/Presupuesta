# Auditoría previa a entrega — Presupuesta

Fecha: 01/12/2026  
Alcance: `Presupuesta-Opencode/` (local `http://localhost:3001`; comprobación puntual en `https://presupuestasaa.vercel.app`)  
Método: comprobaciones automáticas, revisión estática, Chrome DevTools MCP (escritorio 1440x900 y móvil 390x844), consultas SQL de solo lectura en Supabase y advisors de Supabase.  
Restricción: **solo documentación**; no se ha corregido código.

## Resumen ejecutivo

- **Automático**: `npm run lint`, `npm run typecheck`, `npm run test` (3/3) y `npm run build` pasan en local.
- **Supabase**: las 8 tablas públicas tienen RLS activo. La cadena de facturas del propietario de prueba no presenta huecos y `hash_anterior` coincide con el hash previo (F-000001→F-000002→F-000003). Los triggers de inmutabilidad de facturas/líneas existen.
- **Secretos**: no aparecen `SUPABASE_SECRET_KEY` ni `GROQ_API_KEY` en `web/.next/static`; sus referencias están en código servidor (`admin.ts`, `groq.ts`).
- **Hallazgos principales**: evento de facturación duplicado en historial, error de consola `Date.now()` en rutas públicas `/p/[token]`, validación débil de NIF/teléfono en clientes, tabla de líneas con scroll horizontal en móvil (usabilidad), y avisos de seguridad Supabase pendientes (leaked password protection desactivada; funciones SECURITY DEFINER expuestas por diseño/revisión).

## Comprobaciones automáticas

| Comprobación | Resultado | Detalle |
|---|---|---|
| `npm run lint` | OK | Sin errores. |
| `npm run typecheck` | OK | Sin errores TS. |
| `npm run test` | OK | 3/3 tests pasan (`hash.test.mjs`). |
| `npm run build` | OK | Build de producción correcta. |
| TODO/FIXME/HACK | OK | Sin coincidencias en `web/src`. |
| `console.log/warn` | OK | Sin coincidencias en `web/src`. |
| `any`/`as any` | OK | Sin coincidencias en `web/src`. |
| Secretos en bundle cliente | OK | `SUPABASE_SECRET_KEY`/`GROQ_API_KEY` no aparecen en `web/.next/static`. |
| Catches vacíos | Observación | 8 catches vacíos (fallbacks JSON/clipboard/UI); revisar caso a caso al corregir. |

## Supabase (solo lectura)

### RLS
Todas las tablas públicas tienen `rowsecurity=true`: `clientes`, `factura_lineas`, `facturas`, `partidas`, `presupuesto_eventos`, `presupuestos`, `profiles`, `series_factura`. Las políticas limitan por `propietario_id = auth.uid()` o por relación con presupuesto/factura del propietario. `facturas`, `factura_lineas` y `series_factura` no tienen políticas de escritura para `authenticated` (escritura por funciones `SECURITY DEFINER`).

### Integridad de facturas
Consulta `facturas` por propietario `fa5b1350-02b2-489c-aadd-e88a7b472b81`, serie `F`: F-000001 (`hash_anterior` vacío), F-000002 (`hash_anterior` = hash F-000001), F-000003 (`hash_anterior` = hash F-000002). Sin huecos. Triggers `facturas_inmutables` y `factura_lineas_inmutables` impiden UPDATE/DELETE.

### Advisors
| Nivel | Lint | Detalle | Valoración |
|---|---|---|---|
| WARN | `anon_security_definer_function_executable` | `obtener_presupuesto_publico`, `responder_presupuesto` ejecutables por `anon`. | By-design para flujo público por token; mantener revisión. |
| WARN | `authenticated_security_definer_function_executable` | `caducar_presupuestos_vencidos`, `emitir_factura`, `obtener/responder_presupuesto` ejecutables por `authenticated`. | `emitir_factura` intencional; revisar si `caducar_presupuestos_vencidos` debe exponerse a cualquier autenticado. |
| WARN | `auth_leaked_password_protection` | Protección de contraseñas filtradas desactivada. | Pendiente antes de entrega/producción. |
| INFO | `unused_index` | `presupuestos_cliente_idx` sin uso observado. | Bajo impacto; evaluar tras más tráfico real. |

## Tabla de hallazgos

| ID | Pantalla | Pasos para reproducir | Resultado esperado | Resultado real | Gravedad | Estado | Resolución |
|---|---|---|---|---|---|---|---|
| A-01 | Presupuesto / Historial | 1. Abrir presupuesto aceptado. 2. Emitir factura. 3. Revisar historial. 4. Consultar `presupuesto_eventos`. | Un solo evento “Convertido en factura” con datos de factura. | Se generaban dos eventos `facturado` (trigger + insert manual en `emitir_factura`). | **Media** | **Corregido** | Migración `fix_evento_facturado_duplicado`: trigger enriquece el evento `facturado` con `factura_id/numero_completo` y se elimina el insert manual de `emitir_factura`. Limpieza del duplicado histórico. Regresión: `regresion-a01.test.mjs`. Capturas: `45-a01-antes-historial-duplicado.png`, `45-a01-despues-historial.png`. |
| A-02 | Público `/p/[token]` | 1. Abrir `/p/<uuid-inexistente>` o token válido. 2. Abrir consola de Chrome DevTools. | Sin errores de consola en carga normal. | Error: `Next.js encountered the unstable value \`Date.now()\` while prerendering.` | **Media** | **Corregido** | Se añade `await connection()` en `web/src/app/p/[token]/page.tsx` para forzar render dinámico compatible con Cache Components. Consola limpia con token válido e inválido. Capturas: `40-token-invalido.png`, `46-a02-despues-token-valido.png`. |
| A-03 | Clientes / Nuevo cliente | 1. Nuevo cliente. 2. NIF `123INVALIDO`, email `no-es-email`, teléfono `abc-letras`. 3. Guardar. | Validación clara para NIF/teléfono; rechazar formatos inválidos. | Email se validaba; NIF/teléfono inválidos se aceptaban. | **Media** | **Corregido** | Nueva utilidad `web/src/lib/validacion/documentos.*` con validación NIF/NIE (letra control), CIF (formato/control), teléfono (dígitos/espacios/+), longitudes. Aplicada en servidor (Zod + acciones) y cliente (maxLength). Los registros existentes no se bloquean si el campo no cambia. Tests: `documentos.test.mjs`. |
| A-04 | Factura / Vista imprimible (móvil) | 1. Abrir factura en 390x844. 2. Revisar líneas. | Líneas legibles sin scroll horizontal. | Tabla `min-w-[520px]` obligaba a scroll horizontal. | **Baja** | **Corregido** | En móvil: tarjetas apiladas (`sm:hidden print:hidden`); en escritorio e impresión: tabla (`hidden sm:block print:block`). Capturas: `43-factura-movil-tabla.png`, `47-a04-despues-movil-tarjetas.png`, `47-a04-despues-escritorio.png`. |
| A-05 | Compartir presupuesto | 1. Enviar presupuesto en local. 2. Abrir diálogo compartir. | Enlace coherente con entorno o advertencia clara. | Diálogo muestra URL de producción por `NEXT_PUBLIC_SITE_URL`. | **Baja** | **Aceptado (observación)** | No corregido por decisión. Documentado; revisar si se quiere usar origen actual para copiar/mostrar. |
| A-06 | Supabase Auth / Seguridad | 1. Ejecutar advisor de seguridad. | Leaked Password Protection activada antes de entrega. | `auth_leaked_password_protection` desactivada. | **Media** | **Aceptado (gestión externa)** | Lo gestiona el usuario en el panel de Supabase. |
| A-07 | Supabase / Funciones SECURITY DEFINER | 1. Ejecutar advisor de seguridad. | Solo funciones necesarias expuestas. | `caducar_presupuestos_vencidos` ejecutable por `authenticated`. | **Baja** | **Revisado (pendiente decisión)** | Se usa en carga de `/panel`, `/panel/presupuestos` y `/panel/presupuestos/[id]` (server-side, usuario autenticado). La función filtra por `propietario_id = auth.uid()` y solo caduca enviados vencidos del propio usuario; exposición a `authenticated` es coherente con el uso actual. No se cambian permisos. |
| A-08 | Público `/p/[token]` | 1. Abrir token inexistente. | Not-found clara sin errores. | Compartía error de consola A-02. | **Baja** | **Corregido** | Resuelto junto con A-02. |
| A-09 | Presupuestos / Envío | 1. Copiar enlace en diálogo compartir. | Feedback claro si falla la copia. | Catch vacío en fallback de clipboard. | **Baja** | **Aceptado (observación)** | No corregido por decisión; catch vacío documentado. |

## Evidencias (capturas)

- `docs/capturas/40-token-invalido.png` — token público inexistente (not-found).
- `docs/capturas/41-publico-ya-aceptado.png` — presupuesto ya aceptado en vista pública.
- `docs/capturas/42-factura-emitida-auditoria.png` — factura emitida durante auditoría (F-000003).
- `docs/capturas/43-factura-movil-tabla.png` — factura en móvil 390x844, tabla con scroll horizontal.
- Capturas previas relevantes: `24-33` (fases 5/6 y QR).

## Cobertura de la auditoría

| Área | Estado | Notas |
|---|---|---|
| Comprobaciones automáticas | Cubierta | lint/typecheck/test/build OK. |
| Revisión estática | Cubierta parcial | Sin TODO/console.log/any; 8 catches vacíos identificados. |
| Flujo escritorio/móvil | Cubierta parcial | Se recorrieron panel, clientes, presupuestos, detalle, compartir, público, aceptación, emisión y factura; registro/login completo con cuenta nueva no ejecutado por límite de tiempo/sesión activa, se priorizaron flujos críticos. |
| Casos límite | Cubierta parcial | Token inválido, presupuesto ya aceptado, validación email, NIF/teléfono inválidos, nombre con script probados. Pendiente: doble clic real en todos los botones, recarga a mitad, sesión caducada, importes negativos/decimales coma en UI, cantidades enormes. |
| Seguridad Supabase | Cubierta | Advisors ejecutados; RLS verificado; integridad hash/numeración verificada por SQL lectura. Prueba cruzada con dos cuentas en UI no completada; políticas SQL revisadas. |
| Secretos | Cubierta | Búsqueda en src y `.next/static`. |

## Top 5 fallos más importantes (estado)

1. **A-01 — Evento “facturado” duplicado (Media)**: **Corregido**. Un solo evento `facturado` con `factura_id/numero_completo`.
2. **A-02 — Error de consola `Date.now()` en `/p/[token]` (Media)**: **Corregido**. Consola limpia con token válido e inválido.
3. **A-03 — Validación débil de NIF/teléfono (Media)**: **Corregido**. Validación NIF/NIE/CIF/teléfono en servidor y cliente; tests añadidos.
4. **A-06 — Leaked Password Protection desactivada (Media)**: **Aceptado (gestión externa)**. A cargo del usuario en Supabase.
5. **A-04 — Tabla de factura poco usable en móvil (Baja/UX)**: **Corregido**. Tarjetas en móvil, tabla en escritorio e impresión.

## Resultado de correcciones

- **A-01 Corregido**: migración `fix_evento_facturado_duplicado` aplicada con `apply_migration`; trigger de inmutabilidad de facturas y cadena de hashes sin cambios. Regresión `web/src/lib/facturas/regresion-a01.test.mjs`.
- **A-02 Corregido**: `await connection()` en `/p/[token]`. Verificado con Chrome DevTools: sin errores/warnings de consola con token inválido y token válido.
- **A-03 Corregido**: `web/src/lib/validacion/documentos.ts|.mjs` + tests `documentos.test.mjs`; esquemas/acciones/componentes actualizados; validación no bloquea registros existentes si el campo no cambia.
- **A-04 Corregido**: factura responsive (tarjetas móvil, tabla escritorio/print). Verificado en 390x844 y 1440x900.
- **A-05 Aceptado (observación)**: sin cambio.
- **A-06 Aceptado (gestión externa)**: sin cambio en código; lo gestiona el usuario.
- **A-07 Revisado**: `caducar_presupuestos_vencidos` se invoca desde server components de panel/presupuestos; filtra por `auth.uid()` y solo caduca enviados vencidos propios. Exposición a `authenticated` coherente; no se modifican permisos.
- **A-08 Corregido**: resuelto con A-02.
- **A-09 Aceptado (observación)**: catches vacíos quedan documentados.

## Verificación final

- `npm run lint && npm run typecheck && npm run test && npm run build`: **OK** (12 tests, 11 pass, 1 skip por entorno sin credenciales de servicio).
- Capturas antes/después: `45-a01-antes-historial-duplicado.png`, `45-a01-despues-historial.png`, `46-a02-despues-token-valido.png`, `47-a04-despues-movil-tarjetas.png`, `47-a04-despues-escritorio.png` (más `40/43` como antes).
