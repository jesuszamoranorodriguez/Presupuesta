# Presupuesta

## Demo
Demo: https://presupuestasaa.vercel.app

Web para autónomos de reformas y reparaciones (fontaneros, electricistas, albañiles).

Flujo: el profesional describe la avería con texto → Groq (salida estructurada) propone materiales, horas y precios orientativos → el profesional revisa y confirma los precios → valida → envía el presupuesto al cliente por un enlace público → el cliente lo acepta o rechaza → el presupuesto aceptado se convierte en factura con numeración correlativa, hash SHA-256 encadenado y QR VeriFactu.

## Estado

- **Fases 0-5 implementadas**: Supabase conectado, acceso con email y contraseña, perfil fiscal, clientes, presupuestos con partidas/IVA/totales, generación IA con revisión humana obligatoria, envío por enlace público, aceptación/rechazo del cliente, facturación con `series_factura`, `facturas`, `factura_lineas`, `emitir_factura` atómica, numeración sin huecos, hash encadenado, QR y vista imprimible.
- **Fase 6 (versión corta)**: revisión rápida de UI con `web-design-guidelines`, revisión de estados vacíos/errores y comprobación E2E en móvil con Chrome DevTools.
- La confirmación de email sigue **desactivada** durante el desarrollo (no reactivar todavía).
- El bucket privado de fotos se conserva para una versión futura; el análisis de fotos queda fuera de esta versión.


## Filtros de presupuestos

El listado de presupuestos (`/panel/presupuestos`) permite buscar por nombre de cliente o descripción, filtrar por estado (borrador, enviado, aceptado, rechazado, caducado, facturado) y ordenar por fecha o importe. Arriba del listado se muestra un resumen con 3 cifras: importe pendiente de respuesta (enviados), importe aceptado sin facturar e importe facturado. No se requieren migraciones: solo consultas sobre tablas existentes respetando RLS.

## Catálogo de tarifas

El profesional dispone de una sección "Tarifas" en el panel para guardar sus conceptos habituales:
nombre, tipo (material, mano de obra o desplazamiento), unidad (ud, h, m, m², servicio) y precio sin IVA.
Se pueden crear, editar, desactivar y buscar tarifas. Cada profesional solo ve sus propias tarifas (RLS).
Al generar un presupuesto con IA, se envían las tarifas activas al modelo; si una partida coincide con
una tarifa, se usa su precio, se marca su origen como "catalogo" y lleva confianza alta. Las demás siguen
siendo estimaciones. El profesional sigue confirmando los precios antes de enviar (humano en el bucle).
Fuera de alcance: importar tarifas desde CSV o Excel.
## Requisitos

- Node.js 20.9 o superior (probado con 22)
- npm

## Puesta en marcha

```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

Abre <http://localhost:3001>. Rellena `web/.env.local` con las claves reales;
ese archivo no se versiona.

## Scripts

Todos se ejecutan dentro de `web/`.

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm start` | Sirve la compilación de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript sin emitir |
| `npm run test` | Tests (cadena de hash de facturas) |

Orden de verificación antes de subir cambios:

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

## Variables de entorno

Están documentadas en `web/.env.example`:

| Variable | Ámbito |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Público |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Público |
| `SUPABASE_SECRET_KEY` | Solo servidor |
| `IA_PROVEEDOR` | Solo servidor (`groq`) |
| `GROQ_API_KEY` | Solo servidor |
| `GROQ_MODEL` | Solo servidor (`openai/gpt-oss-120b`) |
| `NEXT_PUBLIC_SITE_URL` | Público |

`NEXT_PUBLIC_SITE_URL` debe ser la URL final en producción: se usa para los
enlaces que se comparten con el cliente.

## Despliegue en Vercel

1. Importa el repositorio desde la web de Vercel.
2. En *Root Directory*, elige `web` (la app vive ahí, no en la raíz del repo).
3. Deja el preset *Next.js* y los comandos por defecto.
4. Añade las variables de entorno en *Settings > Environment Variables*.
5. Despliega.

No hace falta `vercel.json`: la detección automática de Next.js es suficiente.

## Documentación

- `AGENTS.md`: contexto del proyecto e instrucciones para agentes.
- `web/AGENTS.md`: lo genera `next dev`; se versiona y no se edita a mano.
