# AGENTS.md

## 1. Descripción y objetivos del proyecto

**Presupuesta**: web para autónomos de reformas y reparaciones (fontaneros, electricistas, albañiles).

**Objetivo**: Permitir a profesionales autónomos crear presupuestos detallados para clientes, desde la descripción de la avería hasta la validación y conversión a factura. El flujo completo es:

1. El profesional describe la avería con texto.
2. La IA (Groq, estructurado) propone materiales, horas y precios orientativos.
3. El profesional revisa y confirma los precios.
4. Se valida el presupuesto.
5. Se envía al cliente por un enlace.
6. El cliente lo acepta.
7. El presupuesto aceptado se convierte en factura.

El análisis de fotos queda fuera de esta versión; el bucket privado se conserva para el futuro.

---

## 2. Arquitectura y tecnologías

- **Next.js 16.x (App Router) + TypeScript + Tailwind CSS 4**, en `web/` (dentro de este repo).
- **Supabase**: base de datos PostgreSQL, autenticación y bucket privado de fotos.
- **Groq** solo desde el servidor (Route Handlers / Server Actions), vía su API compatible con OpenAI. Nunca desde el cliente ni se expone la clave.
- `lib/ia` es independiente del proveedor: interfaz `ProveedorIA`, adaptador `groq` y fábrica controlada por `IA_PROVEEDOR`. Para volver a Gemini solo hace falta añadir un adaptador.
- Despliegue en **Vercel**.
- Integración con **OpenSpec** para definición de capacidades y cambios.

---

## 3. Estructura de directorios

```
/ (raíz del repo)
  .agents/skills/            <-- skills del proyecto (frontend-design, web-design-guidelines, nex-einvoice-es y openspec-*)
  skills-lock.json            <-- versión fijada de las skills externas
  .env                        <-- gitignoreado
  .env.local                  <-- gitignoreado, lectura Next.js
  .gitignore
  AGENTS.md                   <-- este archivo: contexto común que leen todos los agentes
  opencode.json               <-- config de OpenCode (modelo, plugins, MCP)
  openspec/                   <-- especificación OpenSpec (config.yaml, specs/, changes/)
    config.yaml
    specs/                    <-- .gitkeep
    changes/                  <-- cambios en curso; archive/ guarda los terminados
  docs/                       <-- documentación del proyecto
    agentes.md
    auditoria.md
    capturas/
    capturas-agentes/
    pruebas.md
  supabase/
    migrations/               <-- migraciones SQL (solo añadir/ modificar, aplicar con apply_migration)
      *.sql
  .opencode/
    agents/                   <-- definiciones de roles por agente (arquitecto, backend, frontend, qa-seguridad, orquestador)
    agents/orquestador.md
    agents/arquitecto.md
    agents/backend.md
    agents/frontend.md
    agents/qa-seguridad.md
  web/
    AGENTS.md                 <-- se regenera next dev en cada arranque; no editar a mano
    src/
      app/                    <-- Next.js App Router
        (auth)/               <-- rutas de auth
        (app)/                <-- panel principal
          panel/
            clientes/
            presupuestos/
            facturas/
      components/           <-- componentes UI (con diseño mobile-first)
      lib/
        ia/                   <-- adaptadores de IA (zod + prompt + Groq)
        supabase/           <-- helpers y cliente Supabase
        format/
        facturas/
        validacion/
      actions/              <-- Server Actions
      types/                <-- tipos TypeScript, incluyendo Database (desde supabase types)
    .env.example              <-- plantilla sin valores (versioneada)
    package.json
    eslint.config.mjs
    next.config.ts
    tsconfig.json
```

---

## 4. Normas y convenciones de programación

- **Idioma**: Español de España en toda la interfaz y todos los textos.
- **Humanos en el bucle**: nada se envía al cliente sin la validación previa del profesional.
- **Niveles de confianza**: cada partida generada por la IA lleva un nivel (alto / medio / bajo). Las de nivel bajo deben recomendar visita presencial.
- **Nombres de archivos y carpetas**: kebab-case para archivos de componente/página; PascalCase para componentes React; camelCase para variables y funciones.
- **Carpetas**: `src/components/` para UI, `src/lib/` para lógica auxiliar, `src/app/` para páginas y route handlers.
- **Tests**: se escriben tests unitarios y de integración en los respectivos directorios; se ejecuta `npm run test` antes de commits.
- **Commits**: mensaje descriptivo en español; rama `feature/<nombre>` por funcionalidad (nunca commits directos a `main` sin pull request y revisión).
- **Antes de cada commit**: `npm run lint && npm run typecheck && npm run test && npm run build`.
- **MCP**: los Model Context Protocol servers (Supabase, Chrome DevTools) se usan solo a través de sus herramientas definidas; no se accede directamente a la base de datos ni se ejecutan comandos `psql`.

---

## 5. Criterios de diseño y seguridad

### Diseño
- **Mobile-first**: todo el desarrollo empieza por móvil (390x844 px); después se adapta a escritorio.
- **Accesibilidad**: contrastes suficientes, etiquetas semánticas, navegación con teclado, roles ARIA cuando sea necesario.
- **Formato español**: uso de formato de fechas, monedas y unidades según ES-ES.

### Seguridad
- **RLS + grants**: cada tabla nueva en Supabase necesita sus políticas Row Level Security **y** sus `grant select, insert, update, delete on table ... to authenticated` (RLS por sí solo no basta). El `service_role` también necesita los privilegios de tabla.
- **Claves solo en servidor**: nunca se escriben API keys en el código; las variables de entorno van en `web/.env.local` y se leen desde acciones de servidor o route handlers.
- **Facturas inmutables**: presupuestos en estado `aceptado` o `facturado` no permiten cambios en partidas, IVA, datos ni borrado (protegido por triggers y políticas RLS).
- **Migraciones**: cambios de esquema (tablas, RLS, buckets) → MCP de Supabase con `apply_migration` y un nombre descriptivo (p. ej. `add_clientes_notas`). `execute_sql` solo para consultas; nunca para DDL.
- **Secretos — EnvSitter Guard**: los comandos de shell que referencian archivos `.env*` están bloqueados por el plugin `envsitter-guard`. Nunca imprimir valores de secretos; usar herramientas `envsitter_*` o la CLI `envsitter`.

---

## 6. Instrucciones generales para los agentes

- Leer y cumplir todas las reglas de este archivo.
- Trabajar dentro del alcance (`Presupuesta-Opencode/`); no modificar la carpeta padre ni `probarApi/`.
- Usar español de España en toda la interfaz y textos.
- Mantener humanos en el bucle: nada se envía al cliente sin validación previa del profesional.
- Cada partida IA lleva nivel de confianza; las de nivel bajo recomiendan visita presencial.
- No escribir API keys en el código; usar variables de entorno en `web/.env.local`.
- Usar las habilidades y MCP correspondientes para cada tarea:
  - `frontend-design` → cualquier interfaz.
  - `nex-einvoice-es` → cualquier lógica de facturas.
  - `web-design-guidelines` → revisar la interfaz al terminar cada pantalla.
  - MCP Supabase → crear y modificar tablas, RLS, migraciones.
  - MCP Chrome DevTools → comprobar visualmente cada pantalla en tamaño móvil.
- Antes de cualquier commit: `npm run lint && npm run typecheck && npm run test && npm run build`.
- No tocar archivos `.env*`.

---

## 7. Sistema multiagente

| Agente | Tipo | Responsabilidad | Skills | MCP |
|--------|------|-----------------|--------|-----|
| **orquestador** | primary | Analiza la petición, reparte las tareas del `tasks.md` entre los subagentes, supervisa y archiva. No edita código; solo git y el CLI de openspec. | `openspec`, `openspec-explore`, `openspec-archive-change` | Ninguno |
| **arquitecto** | subagent | Convierte la petición en un change de OpenSpec (proposal, design, specs delta y tasks) y sincroniza las specs. Solo escribe en `openspec/`. | `openspec`, `openspec-explore`, `openspec-propose`, `openspec-update-change`, `openspec-sync-specs` | Supabase solo lectura (sin `apply_migration`) |
| **backend** | subagent | Migraciones, RLS, funciones SQL, acciones de servidor, capa de IA y facturación Verifactu. No toca páginas ni componentes. | `openspec`, `openspec-apply-change`, `nex-einvoice-es` | Supabase |
| **frontend** | subagent | Páginas, componentes, formularios, responsive y accesibilidad. No crea migraciones. | `openspec`, `openspec-apply-change`, `frontend-design`, `web-design-guidelines` | Chrome DevTools |
| **qa-seguridad** | subagent | Lint, typecheck, test y build; prueba en móvil (390x844); RLS y advisors; verifica lo implementado contra las specs y lo documenta en `docs/pruebas.md`. Solo edita tests y docs. | `openspec`, `web-design-guidelines` | Chrome DevTools y Supabase solo lectura |

Los permisos están en la cabecera de cada archivo de `.opencode/agents/`: el orquestador tiene `edit: deny`, solo él puede lanzar subagentes (`task`), los subagentes no pueden llamarse entre sí (`task: deny`) y cada agente solo puede cargar sus skills y usar sus MCP. El detalle de cada agente está en `docs/agentes.md`.

---

## 8. Flujo OpenSpec

1. **Explorar** (orquestador + arquitecto, skill `openspec-explore`): investigar el problema, revisar las specs existentes y el código.
2. **Proponer** (arquitecto, skill `openspec-propose`): crear el change en `openspec/changes/<nombre>/` con `proposal.md`, `design.md`, specs delta y `tasks.md`, con cada tarea marcada con su agente. El usuario da el OK.
3. **Implementar** (backend y frontend, skill `openspec-apply-change`): cada agente hace sus tareas y las marca como hechas en `tasks.md`.
4. **Verificar** (qa-seguridad): `npm run lint && npm run typecheck && npm run test && npm run build`, prueba en móvil y comprobación requisito a requisito contra las specs del change.
5. **Archivar** (arquitecto con `openspec-sync-specs` y orquestador con `openspec-archive-change`): las specs pasan a `openspec/specs/` y el change se mueve a `openspec/changes/archive/`. El usuario da el OK antes.

`openspec/specs/` es la fuente de verdad común que define las capacidades del proyecto. Todo cambio nuevo debe apuntar a un spec existente o crear uno nuevo si es una funcionalidad nueva.

---

## 9. Comandos y despliegue

### Comandos (dentro de `web/`)

- `npm run dev` — servidor de desarrollo con recarga hot.
- `npm run build` — compilación de producción.
- `npm start` — sirve la compilación de producción.
- `npm run lint` — ESLint.
- `npm run typecheck` — `tsc --noEmit`.
- `npm run test` — tests con `node --test` (archivos `*.test.mjs`).
- Antes de cada commit: `npm run lint && npm run typecheck && npm run test && npm run build`.

### Despliegue

- **Vercel**: **Root Directory = `web`** (la app no está en la raíz del repo). Preset Next.js y comandos por defecto.
- No hay `vercel.json`: la detección automática basta.
- `NEXT_PUBLIC_SITE_URL` debe apuntar a la URL de producción (https://presupuestasaa.vercel.app).
- El dominio personalizado y los secrets de Vercel (incluyendo `GROQ_MODEL` y variables de Supabase) se configuran en el panel de Vercel.

---

## Secretos — EnvSitter Guard

- Los comandos de shell que referencian archivos `.env*` (incluido `.env.local`) están **bloqueados** por el plugin `envsitter-guard` (comprobado). No insistas ni busques rodeos.
- Nunca imprimas valores de secretos. Usa las herramientas `envsitter_*` o la CLI `envsitter`, que solo exponen metadatos (`envsitter_keys`, `envsitter_match`, `envsitter_fingerprint`, `envsitter_validate`, `envsitter_scan`).
- `web/.env.local` es el archivo que lee Next.js; **el `.env` de la raíz no lo lee**. Ambos están gitignoreados; la plantilla sin valores es `web/.env.example`.

---

## Supabase

- Estado actual: 8 tablas en `public` con RLS (entre ellas `profiles`, `clientes`, `presupuestos`, `partidas`, `presupuesto_eventos`, `series_factura`, `facturas` y `factura_lineas`; la lista exacta está en `supabase/migrations/`), enums del dominio (`estado_presupuesto`, `tipo_partida`, `nivel_confianza`, `origen_partida`, `estado_factura`), RLS activo y bucket privado `presupuestos-fotos` (10 MB; solo JPEG, PNG y WebP). Los totales de cada presupuesto los recalcula un trigger al cambiar partidas o el IVA.
- **RLS no basta**: sin `grant select, insert, update ... to authenticated` PostgREST devuelve «permission denied for table profiles». Cada tabla nueva necesita sus grants además de sus políticas. Nunca dar `truncate` a `authenticated` (RLS no lo cubre). `service_role` (cliente admin del servidor) también necesita `select, insert, update, delete`: RLS no se le aplica, pero los privilegios de tabla sí.
- Migraciones aplicadas y versionadas en `supabase/migrations/`; nuevas migraciones con `apply_migration` y nombre descriptivo.
- `execute_sql` **solo para consultas**; nunca para DDL.
- Nada de `psql` ni conexión directa a la base de datos.