# AGENTS.md

## Alcance
- La raíz de este proyecto es **este directorio** (`Presupuesta-Opencode/`). Todo el trabajo ocurre aquí dentro.
- La carpeta padre y `probarApi/` pertenecen a otra práctica: **no trabajes fuera de `Presupuesta-Opencode/`** ni los modifiques.

## Proyecto
**Presupuesta**: web para autónomos de reformas y reparaciones (fontaneros, electricistas, albañiles).

Flujo: el profesional describe la avería con texto → Groq (salida estructurada) propone materiales, horas y precios orientativos → el profesional revisa y confirma los precios → valida → se envía al cliente por un enlace → el cliente lo acepta → el presupuesto aceptado se convierte en factura. El análisis de fotos queda fuera de esta versión; el bucket privado se conserva para el futuro.

## Stack
- **Next.js (App Router) + TypeScript + Tailwind**, en `web/` (dentro de este repo). Ya creado.
- **Supabase**: base de datos, autenticación y bucket privado de fotos (sin uso en la fase 3; reservado para una versión futura).
- **Groq solo desde el servidor** (Route Handlers / Server Actions), vía su API compatible con OpenAI. Nunca llamarlo desde el cliente ni exponer la clave.
- `lib/ia` es independiente del proveedor: interfaz `ProveedorIA`, adaptador `groq` y fábrica controlada por `IA_PROVEEDOR`. Para volver a Gemini solo hace falta añadir un adaptador.
- Despliegue en **Vercel**.

## Reglas no negociables
- **Español de España** en toda la interfaz y todos los textos.
- **Humano en el bucle**: nada se envía al cliente sin la validación previa del profesional.
- Cada partida generada por la IA lleva un **nivel de confianza** (alto / medio / bajo). Las de nivel bajo deben recomendar visita presencial.
- **Nunca** escribas API keys en el código: variables de entorno en `web/.env.local`.

## Skills y MCP obligatorios
- `frontend-design` → cualquier interfaz.
- `nex-einvoice-es` → cualquier lógica de facturas.
- `web-design-guidelines` → revisar la interfaz al terminar cada pantalla.
- MCP de **Supabase** → crear y modificar tablas.
- MCP de **Chrome DevTools** → comprobar visualmente cada pantalla en tamaño móvil.

## Sistema multiagente OpenCode
El sistema usa agentes definidos en `.opencode/agents/` como guía de roles y responsabilidades. Los agentes están documentados en `docs/agentes.md`. El flujo de trabajo es:

- **Orquestador:** Analiza la petición, la divide según OpenSpec `tasks.md` y delega en los subagentes. No edita código (edit: deny); solo usa git y el CLI de openspec. Muestra el reparto antes de delegar y espera OK tras la propuesta y antes de archivar.
- **Arquitecto:** Convierte la petición en un change de OpenSpec. Solo escribe en `openspec/`.
- **Backend:** Maneja migraciones, RLS, funciones SQL, acciones de servidor, capa de IA y facturación. No toca componentes ni páginas.
- **Frontend:** Encarga páginas, componentes, formularios, responsive y accesibilidad. No crea migraciones.
- **QA-Seguridad:** Verifica lint, typecheck, test, build, flujo móvil (390x844), RLS y advisors de Supabase. Documenta en `docs/pruebas.md`. No edita código de producción.

**Artefactos generados:**
- `.opencode/agents/orquestador.md`
- `.opencode/agents/arquitecto.md`
- `.opencode/agents/backend.md`
- `.opencode/agents/frontend.md`
- `.opencode/agents/qa-seguridad.md`
- `docs/agentes.md`
- `docs/capturas-agentes/{orquestador,arquitecto,backend,frontend,qa-seguridad}/` con `.gitkeep`

**Skills y MCP por agente** (consultar `docs/agentes.md` y los archivos correspondientes en `.opencode/agents/`).

## Estado real del repo (verificado)
- Repo git local con remoto `origin` (`github.com/jesuszamoranorodriguez/Sistemas-de-Aprendizaje-Autom-tico`).
- `web/` existe: Next.js **16.4.6**, React 19, Tailwind 4, App Router con `src/`. Fases 0 y 1 hechas: portada, acceso con email/contraseña, onboarding fiscal, `profiles` con RLS y bucket privado de fotos.
- Fase 3: `lib/ia` (zod + prompt en español + adaptador Groq), `POST /api/ia/generar`, formulario de revisión en el detalle del presupuesto y partidas guardadas con `origen='ia'`, `confianza` y `precio_confirmado=false`. Modelo recomendado: `openai/gpt-oss-120b` (structured outputs `strict`). La validación está bloqueada mientras queden precios sin confirmar.
- `web/src/proxy.ts` refresca la sesión de Supabase (Next 16 renombró `middleware.ts` a `proxy.ts`; con `src/` va dentro de `src/`).
- `web/AGENTS.md` lo regenera `next dev` en cada arranque: se versiona y no se edita a mano.
- Config de OpenCode en `opencode.json` (raíz del repo): plugins `@plannotator/opencode` y `envsitter-guard`; MCP `supabase` (remoto, `project_ref=hzdvmjvnruilepdpajvg`) y `chrome-devtools` (local, vía `npx`).
- `.agents/skills/` está vendorizado y fijado por `skills-lock.json` (fuente + commit + hash). No editar a mano; se regenera desde el lock.
- `.gitignore` raíz ignora `.env`, `.env.local` y `.env.*.local`; `web/.gitignore` exceptúa `.env.example` para que la plantilla se versione.

## Comandos (dentro de `web/`)
- `npm run dev` — servidor de desarrollo.
- `npm run build` — compilación de producción.
- `npm start` — sirve la compilación.
- `npm run lint` — ESLint.
- `npm run typecheck` — `tsc --noEmit`.
- Antes de cada commit: `npm run lint && npm run typecheck && npm run build`.

## Despliegue
- Vercel: **Root Directory = `web`** (la app no está en la raíz del repo). Preset Next.js y comandos por defecto.
- No hay `vercel.json`: la detección automática basta.
- `NEXT_PUBLIC_SITE_URL` debe apuntar a la URL de producción.

## Secretos — EnvSitter Guard
- Los comandos de shell que referencian archivos `.env*` (incluido `.env.local`) están **bloqueados** por el plugin `envsitter-guard` (comprobado). No insistas ni busques rodeos.
- Nunca imprimas valores de secretos. Usa las herramientas `envsitter_*` o la CLI `envsitter`, que solo exponen metadatos (`envsitter_keys`, `envsitter_match`, `envsitter_fingerprint`, `envsitter_validate`, `envsitter_scan`).
- `web/.env.local` es el archivo que lee Next.js; **el `.env` de la raíz no lo lee**. Ambos están gitignoreados; la plantilla sin valores es `web/.env.example`.

## Supabase
- Estado tras la fase 2: 4 tablas en `public` (`profiles`, `clientes`, `presupuestos`, `partidas`), 5 enums del dominio (`estado_presupuesto`, `tipo_partida`, `nivel_confianza`, `origen_partida`, `estado_factura`), trigger `on_auth_user_created`, RLS activo y bucket privado `presupuestos-fotos` (10 MB; solo JPEG, PNG y WebP). Los totales de cada presupuesto los recalcula un trigger al cambiar partidas o el IVA. Migraciones aplicadas: `add_profiles_rls_storage_fotos`, `add_profiles_grants`, `restrict_profiles_grants`, `add_profiles_service_role_grants` y `add_clientes_presupuestos_partidas`; copias versionadas en `supabase/migrations/`.
- **RLS no basta**: sin `grant select, insert, update ... to authenticated` PostgREST devuelve «permission denied for table profiles». Cada tabla nueva necesita sus grants además de sus políticas. Nunca dar `truncate` a `authenticated` (RLS no lo cubre). `service_role` (cliente admin del servidor) también necesita `select, insert, update, delete`: RLS no se le aplica, pero los privilegios de tabla sí.
- Fase 1 verificada con dos usuarios reales: alta sin confirmar email, fila en `profiles` creada por el trigger, aislamiento RLS (cada cuenta solo ve y edita su fila) y sesión que sobrevive a la recarga.
- Fase 2 verificada en BD y navegador: alta y edición de clientes, presupuestos manuales con partidas y totales, IVA 21 %/10 %, validación a `revisado`, filtros y búsqueda, aislamiento RLS entre dos cuentas y protección SQL de presupuestos `aceptado`/`facturado` (no se pueden cambiar partidas, IVA, datos ni borrar). `partidas` no tiene `propietario_id`: su RLS se resuelve por `presupuesto_id`.
- Auth: email + contraseña, **confirmación de email desactivada** durante el desarrollo (reactivar antes de entregar). El alta de nuevos usuarios debe estar habilitada en *Authentication → Providers → Email*; si se apaga, `signUp` devuelve «Email signups are disabled». Antes de entregar, activar también la protección de contraseñas filtradas (aviso del advisor de seguridad de Supabase).
- Cambios de esquema (crear o modificar tablas, RLS, buckets) → MCP de Supabase con `apply_migration` y un **nombre descriptivo** (p. ej. `add_presupuestos_partidas`).
- `execute_sql` **solo para consultas**; nunca para DDL.
- Nada de `psql` ni conexión directa a la base de datos.
