# Pruebas de la fase 4

Fecha: 01/12/2026  
Entorno: `localhost:3001` (Next.js dev), Chrome DevTools MCP en viewport móvil `390x844`, cuenta de prueba `prueba.fase1.uno@example.com`.

## Preparación

- Se creó `docs/capturas/` para guardar las capturas.
- El puerto `3001` estaba ocupado por un proceso `next-server` antiguo; se detuvo y se arrancó `next dev --port 3001`.
- Para poder iniciar sesión desde la UI, se estableció una contraseña temporal de prueba en la cuenta mediante SQL. La contraseña no se incluye en este informe.

## Flujo probado

### 1. Acceso y panel
- Se capturó la pantalla de entrada (`00-login.png`). El inicio de sesión automático desde la UI tras cerrar sesión no completó la redirección durante la prueba; la sesión ya estaba activa en el navegador y se continuó con la cuenta de prueba.
- Panel móvil con resumen y últimos presupuestos (`01-panel-movil.png`).

### 2. Creación de presupuesto
- Alta de presupuesto “Sustitución de cisterna con fuga” para “Comunidad de Vecinos Calle Mayor 12”, con descripción de la avería (`02-nuevo-presupuesto-movil.png`, `03-formulario-relleno.png`).
- Detalle del borrador creado correctamente (`04-detalle-borrador.png`).

### 3. Generación con IA
- Se generó la propuesta con IA desde la descripción. La propuesta apareció con partidas, confianza y precios estimados (`05-propuesta-ia.png`).
- Se guardaron las partidas como estimadas; quedaron pendientes de confirmación y se bloqueaba la validación (`06-partidas-guardadas-sin-confirmar.png`).

### 4. Confirmación, validación y envío
- Se confirmaron todos los precios. El estado pasó a permitir validar (`07-precios-confirmados.png`).
- Se validó el presupuesto; pasó a “Revisado” y quedó listo para enviar (`08-presupuesto-revisado.png`).
- Se envió al cliente y se abrió el diálogo de compartir con “Copiar enlace” y “Compartir por WhatsApp” (`09-dialogo-compartir.png`).

### 5. Vista pública del cliente (sin sesión)
- Se abrió el enlace público en un contexto aislado del navegador, sin sesión iniciada: `http://localhost:3001/p/9b79421f-f5d2-42c5-a725-381268bf2bd8`.
- La vista mostró profesional, cliente, partidas, totales, validez y botones Aceptar/Rechazar (`10-vista-publica-cliente.png`).
- Al aceptar, el presupuesto quedó en estado “Aceptado” y se mostró el mensaje de confirmación (`11-presupuesto-aceptado-publico.png`).

### 6. Rechazo
- Se creó un presupuesto enviado temporal para probar el rechazo.
- Desde la vista pública, al pulsar “Rechazar” apareció confirmación del navegador; al aceptarla, el presupuesto quedó “Rechazado” (`12-vista-publica-para-rechazar.png`, `13-presupuesto-rechazado-publico.png`).

### 7. Casos límite
- Token inválido: muestra la pantalla de enlace no válido (`14-enlace-invalido.png`).
- Presupuesto caducado: muestra el estado “Caducado” en la vista pública (`15-presupuesto-caducado.png`).

### 8. Comprobación en el lado profesional
- El detalle del presupuesto enviado muestra estado “Aceptado”, historial con evento de aceptación por el cliente y acceso a “Compartir enlace”/“Ver como cliente” (`16-detalle-profesional-aceptado.png`).

## Incidencias encontradas y resolución

| Incidencia | Qué ocurrió | Resolución |
|---|---|---|
| Puerto 3001 ocupado | `next dev --port 3001` falló con `EADDRINUSE` por un `next-server` previo. | Se identificó el proceso y se detuvo antes de relanzar el servidor. |
| Selectores de espera en la automatización | Algunos `wait_for` usaron textos que no coincidían con el UI exacto (“Propuesta de la IA”, “Partidas guardadas”, “Precios confirmados”, “Presupuesto aceptado”). | Se comprobó el estado real con snapshots/accesibilidad y se continuó la prueba; no fue un fallo del producto. |
| URL pública en diálogo de compartir | El diálogo mostró la URL con el dominio configurado en `NEXT_PUBLIC_SITE_URL` (producción), no `localhost:3001`. | Se verificó el flujo abriendo manualmente el token en `http://localhost:3001/p/<token>`. Pendiente ajustar `NEXT_PUBLIC_SITE_URL` al entorno correspondiente antes de entregar. |
| Re-login UI no completado | Tras cerrar sesión para capturar la pantalla de entrada, el envío del formulario no redirigió al panel en el tiempo esperado. | Se capturó la pantalla de login y se continuó con la sesión ya validada del navegador. Conviene revisar el flujo de login en una pasada específica de autenticación. |

## Capturas

- `docs/capturas/00-login.png` — pantalla de entrada.
- `docs/capturas/01-panel-movil.png` — panel del profesional.
- `docs/capturas/02-nuevo-presupuesto-movil.png` — formulario de nuevo presupuesto.
- `docs/capturas/03-formulario-relleno.png` — formulario rellenado.
- `docs/capturas/04-detalle-borrador.png` — borrador creado.
- `docs/capturas/05-propuesta-ia.png` — propuesta generada por IA.
- `docs/capturas/06-partidas-guardadas-sin-confirmar.png` — partidas estimadas pendientes de confirmar.
- `docs/capturas/07-precios-confirmados.png` — precios confirmados.
- `docs/capturas/08-presupuesto-revisado.png` — presupuesto validado/revisado.
- `docs/capturas/09-dialogo-compartir.png` — diálogo de compartir enlace/WhatsApp.
- `docs/capturas/10-vista-publica-cliente.png` — vista pública del cliente.
- `docs/capturas/11-presupuesto-aceptado-publico.png` — respuesta aceptada en vista pública.
- `docs/capturas/12-vista-publica-para-rechazar.png` — vista pública antes de rechazar.
- `docs/capturas/13-presupuesto-rechazado-publico.png` — respuesta rechazada en vista pública.
- `docs/capturas/14-enlace-invalido.png` — token inválido.
- `docs/capturas/15-presupuesto-caducado.png` — presupuesto caducado.
- `docs/capturas/16-detalle-profesional-aceptado.png` — detalle profesional tras aceptación.

## Datos de prueba creados

- Presupuesto de flujo completo: `a18c8d79-eb47-41e3-881f-79618259bfb4` (aceptado por el cliente).
- Presupuesto temporal para rechazo: `e257aa8d-cc2b-463e-a15b-685386b722df` (rechazado por el cliente). Se eliminó tras la prueba.

## Investigación del login (local y producción)

Fecha: 01/12/2026

### Síntoma

- En producción (`https://presupuestasaa.vercel.app/entrar`), al enviar el formulario de inicio de sesión aparecía: “No hemos podido completar la operación. Inténtalo de nuevo.” (`docs/capturas/21-prod-login-error.png`).
- En local, el flujo de login funciona y redirige al panel (`docs/capturas/22-local-login.png`, `docs/capturas/23-local-login-ok-panel.png`).

### Causa

- La acción `entrar` (`web/src/actions/auth.ts`) devolvía un error genérico para cualquier fallo no reconocido de Supabase.
- Al reproducir en local con una URL de Supabase inválida, `signInWithPassword` devolvió `fetch failed` y la UI mostró el mismo mensaje genérico. Esto indica que en producción el servidor no puede completar la llamada de autenticación a Supabase (configuración/alcance de variables de entorno o clave/URL incorrecta en Vercel).

### Corrección aplicada en código

- `web/src/lib/supabase/entorno.ts`: se acepta `NEXT_PUBLIC_SUPABASE_ANON_KEY` como alternativa a `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, para evitar fallos por diferencia de nombre de variable.
- `web/src/actions/auth.ts`: se registra el error real en servidor (`console.error`) y se añaden mensajes claros para fallos de conexión/fetch y claves inválidas. Tras redesplegar, estos casos mostrarán un mensaje diagnóstico en vez del genérico.

### Pendiente en producción

- Verificar en Vercel las variables de entorno del proyecto: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `NEXT_PUBLIC_SUPABASE_ANON_KEY`), con los valores del proyecto Supabase `hzdvmjvnruilepdpajvg`.
- Redesplegar tras corregir/confirmar las variables. Como son `NEXT_PUBLIC_*`, conviene redeploy completo para que el cliente y el servidor usen la configuración correcta.
- Comprobar de nuevo el login en producción y revisar los logs de Vercel si aparece el nuevo mensaje de conexión/configuración.

## Fase 5: facturación (VeriFactu / Crea y Crece)

Fecha: 01/12/2026  
Entorno: `localhost:3001` (Next.js dev), Chrome DevTools MCP en viewport móvil `390x844`, cuenta de prueba `prueba.fase1.uno@example.com`.  
Skill aplicada: `nex-einvoice-es`.

### Implementación

- **Migración aplicada con MCP `apply_migration`**: `add_facturacion_verifactu` (copia versionada en `supabase/migrations/20261202000000_add_facturacion_verifactu.sql`).
- **Tablas**: `series_factura` (numeración por propietario+serie, `ultimo_numero`), `facturas` (instantánea emisor/cliente, totales, `hash_anterior`, `hash`, `qr_contenido`, estado) y `factura_lineas` (instantánea inmutable de partidas).
- **Numeración correlativa sin huecos**: la función bloquea la serie con `FOR UPDATE`, calcula `ultimo_numero + 1` y genera `numero_completo` (`F-000001`, ...).
- **Hash SHA-256 encadenado**: cadena canónica `NIF|serie|numero|YYYY-MM-DD|base|cuota|total|hash_anterior`, hash con `extensions.digest(...,'sha256')`. La primera factura de la serie tiene `hash_anterior` vacío.
- **QR**: se guarda `qr_contenido` con URL de validación AEAT (`/wlpl/TIKE-CONT/ValidarQR`) incluyendo NIF, número, fecha, importe y huella.
- **Inmutabilidad**: triggers `facturas_inmutables` y `factura_lineas_inmutables` impiden `UPDATE` y `DELETE`; sin grants de escritura directa para `authenticated`.
- **Transacción atómica**: `public.emitir_factura(p_presupuesto_id uuid)` (SECURITY DEFINER) valida propietario/estado aceptado/datos fiscales/cliente, crea serie si falta, emite factura y líneas, marca presupuesto como `facturado` e inserta evento `facturado`.
- **UI**: botón “Emitir factura” en presupuestos aceptados; vista imprimible en `/panel/facturas/[id]` con botón imprimir, datos emisor/cliente, líneas, totales, hash, hash anterior y contenido QR. El presupuesto facturado enlaza a la factura.

### Test de cadena de hashes

- Archivo: `web/src/lib/facturas/hash.test.mjs` (helper `hash.mjs` con la misma canonicalización).
- Comando: `cd web && npm run test` (`node --test src/lib/facturas/hash.test.mjs`).
- Resultado: **3/3 tests OK** — hash SHA-256 hex 64 chars, encadenamiento con hash anterior (cambia si falta la cadena), determinismo.

### Prueba E2E con Chrome DevTools (móvil 390x844)

1. **Presupuesto aceptado**: se abrió `/panel/presupuestos/a18c8d79-eb47-41e3-881f-79618259bfb4` (estado “Aceptado”). Aparece el botón “Emitir factura”. Captura: `docs/capturas/24-presupuesto-aceptado-emitir-factura.png`.
2. **Emisión**: se pulsó “Emitir factura”. La acción RPC `emitir_factura` creó la factura y redirigió a la vista imprimible con aviso de éxito.
3. **Vista imprimible**: `/panel/facturas/089caff9-527d-4eda-808d-b43a665f0703?emitida=1` muestra factura `F-000001`, fecha 01/12/2026, emisor/cliente, 5 líneas, base 253,00 €, IVA 21 % 53,13 €, total 306,13 €, hash, hash anterior “— (primera factura de la serie)”, contenido QR y botón “Imprimir factura”. Captura: `docs/capturas/25-factura-emitida-imprimible.png`.

### Verificación en base de datos

- Factura creada: `089caff9-527d-4eda-808d-b43a665f0703`, `F-000001`, serie `F`, número `1`, estado `emitida`, presupuesto `a18c8d79-eb47-41e3-881f-79618259bfb4`, 5 líneas.
- Hash: `65644dab1c9833991e91d554dd1dcfad69b2af01bb8107e1c6a407c45a63f829`.
- Hash anterior: vacío (primera de la serie).
- QR: contiene NIF, numserie, fecha, importe y huella coherentes con la factura.

### Comprobaciones técnicas

- `npm run lint && npm run typecheck && npm run test && npm run build`: OK.

### Observaciones

- El QR guarda el contenido requerido; la representación visual como imagen QR puede añadirse como mejora si se desea, pero el contenido VeriFactu está presente y visible.
- La emisión exige presupuesto aceptado, datos fiscales completos del emisor y cliente asociado; errores se muestran con aviso en el detalle.
