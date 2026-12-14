# Documentación de Agentes Multiagente

## Orquestador (mode primary)
- **Archivo:** `.opencode/agents/orquestador.md`
- **Responsabilidades:** Analiza cada petición, la divide según el `tasks.md` de OpenSpec, delega en los subagentes con la herramienta `task`, revisa lo que devuelven y decide el siguiente paso. No edita código (edit: deny); solo usa git y el CLI de openspec. Muestra siempre el reparto antes de delegar y espera mi OK tras la propuesta y antes de archivar.
- **Skills:** openspec (guía del flujo), openspec-explore (analizar la petición), openspec-sync-specs y openspec-archive-change (cerrar el change).

## Arquitecto
- **Archivo:** `.opencode/agents/arquitecto.md`
- **Responsabilidades:** Convierte la petición en un change de OpenSpec. Solo escribe en openspec/.
- **Skills:** openspec-explore, openspec-propose (proposal.md, design.md, specs delta con requisitos y escenarios, tasks.md con cada tarea asignada a un agente) y openspec-update-change (corregir la propuesta si pido cambios).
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
- **Skills:** web-design-guidelines (auditoría de interfaz) y, si existe en .agents/skills, la skill openspec de verificación.
- **MCP:** Chrome DevTools y Supabase en solo lectura.

---

*Sistema multiagente creado. Cada agente cumple su rol aislado y reporta al orquestador antes de proceeding a la siguiente fase.*