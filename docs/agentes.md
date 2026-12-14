# Sistema multiagente de Presupuesta

Un orquestador y cuatro subagentes especializados, definidos en `.opencode/agents/`. OpenSpec es la referencia común: el arquitecto escribe el change, el orquestador reparte las tareas de su `tasks.md` y qa-seguridad verifica contra sus specs. Las funciones, tareas e instrucciones completas de cada agente están en su archivo; los permisos reales, en su cabecera.

## Orquestador (mode primary)
- **Archivo:** `.opencode/agents/orquestador.md`
- **Responsabilidades:** Analiza cada petición, la divide según el `tasks.md` de OpenSpec, delega en los subagentes con la herramienta `task`, revisa lo que devuelven y decide el siguiente paso. No edita código (edit: deny); solo usa git y el CLI de openspec. Muestra siempre el reparto antes de delegar y espera el OK del usuario tras la propuesta y antes de archivar.
- **Skills:** openspec (guía del flujo), openspec-explore (analizar la petición) y openspec-archive-change (cerrar el change).
- **MCP:** ninguno. **Permisos:** `edit: deny`; puede lanzar los cuatro subagentes con `task`.

## Arquitecto
- **Archivo:** `.opencode/agents/arquitecto.md`
- **Responsabilidades:** Convierte la petición en un change de OpenSpec. Solo escribe en openspec/.
- **Skills:** openspec-explore, openspec-propose (proposal.md, design.md, specs delta con requisitos y escenarios, tasks.md con cada tarea asignada a un agente) openspec-update-change (corregir la propuesta si el usuario pide cambios) y openspec-sync-specs (pasar las specs del change a openspec/specs/ antes de archivar).
- **MCP:** Supabase solo para consultar el esquema (sin apply_migration).

## Backend
- **Archivo:** `.opencode/agents/backend.md`
- **Responsabilidades:** Migraciones, RLS, funciones SQL, acciones de servidor, capa de IA y facturación. No toca componentes ni páginas.
- **Skills:** openspec-apply-change (implementar sus tareas y marcarlas en tasks.md) y nex-einvoice-es (todo lo fiscal y Verifactu).
- **MCP:** Supabase (apply_migration para el esquema, execute_sql solo para consultas).

## Frontend
- **Archivo:** `.opencode/agents/frontend.md`
- **Responsabilidades:** Páginas, componentes, formularios, responsive y accesibilidad. No crea migraciones.
- **Skills:** openspec-apply-change, frontend-design (diseño con identidad propia) y web-design-guidelines (revisar su propia interfaz).
- **MCP:** Chrome DevTools para comprobar sus pantallas.

## QA-Seguridad
- **Archivo:** `.opencode/agents/qa-seguridad.md`
- **Responsabilidades:** Verificación. Ejecuta lint, typecheck, test y build; añade tests; prueba el flujo en móvil (390x844); revisa RLS y los advisors de Supabase; comprueba requisito por requisito y escenario por escenario que lo implementado cumple las specs del change, y lo documenta en docs/pruebas.md. No edita código de producción, solo tests y docs.
- **Skills:** openspec (flujo y estructura de specs para verificar requisito a requisito) y web-design-guidelines (auditoría de interfaz).
- **MCP:** Chrome DevTools y Supabase en solo lectura.

---

Los subagentes tienen `task: deny`: no se llaman entre sí y toda la coordinación pasa por el orquestador. Cada uno responde con un resumen corto (qué hizo, archivos tocados y pendientes).

Las capturas de cada agente trabajando están en `docs/capturas-agentes/<agente>/`.