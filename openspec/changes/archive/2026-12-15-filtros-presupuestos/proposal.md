# proposal.md: Cambio "filtros-presupuestos"

## Por qué

El listado de presupuestos (`web/src/app/(app)/panel/presupuestos/page.tsx`) ya permite buscar por texto y filtrar por estado, pero es insuficiente para que el profesional organice su cartera: no hay ordenación por importe, no hay resumen ejecutivo de la situación de los presupuestos y los controles de filtro están mezclados con la lógica de servidor. Se quiere un listado más usable, con búsqueda unificada por cliente o título, filtro por estados, ordenación por fecha o importe y un resumen arriba con tres cifras clave (pendiente de respuesta, aceptado sin facturar, facturado).

## Descripción del cambio

1. **Búsqueda por nombre de cliente o descripción (título)**: un único campo de búsqueda que filtre por el título del presupuesto y por el nombre del cliente asociado.
2. **Filtro por estado**: estados borrador, enviado, aceptado, rechazado, caducado y facturado, con posibilidad de elegir uno o ninguno (todos).
3. **Ordenación**: por fecha (`creado_en`, descendente por defecto) o por importe (`total`, ascendente o descendente).
4. **Resumen de 3 cifras** mostrado arriba del listado:
   - Importe pendiente de respuesta (estado `enviado`).
   - Importe aceptado sin facturar (estado `aceptado` y sin factura asociada).
   - Importe facturado (estado `facturado`).
5. **Patrón servidor/cliente separado**: la página sigue siendo un componente de servidor que lee `searchParams`. Los controles de filtro se extraen a un componente cliente aparte (`"use client"`) que actualiza la URL con `useRouter`/`useSearchParams`. Nunca se pasan funciones de servidor como props al cliente.
6. **Validación de URL con Zod**: los parámetros de la URL se validan con Zod usando `z.coerce`; los valores `null` y `""` se convierten a `undefined` antes de validar.
7. **Sin migraciones**: solo se consultan tablas existentes (`presupuestos`, `clientes`, `facturas`), respetando RLS.
8. **RLS**: las consultas se ejecutan con el cliente de servidor autenticado, por lo que el profesional solo ve sus propios presupuestos según las políticas RLS existentes.

## Fuera de alcance

- Importar o exportar CSV/Excel de presupuestos.
- Crear, editar o eliminar presupuestos desde el listado (solo lectura y filtrado).
- Cambios en el esquema de base de datos (tablas, columnas, enums, RLS, buckets).
- Análisis de fotos ni bucket privado.
- Conversión de presupuesto a factura desde el listado.

## Reglas del cambio

- Cada requisito del spec debe llevar la palabra clave **MUST** en el cuerpo.
- Cada requisito debe tener al menos un escenario con `WHEN` / `THEN` / `AND`.
- Las tareas se agrupan en secciones numeradas con el agente responsable entre corchetes: `[backend]`, `[frontend]`, `[qa-seguridad]`.
- La última sección es siempre la verificación de `qa-seguridad` contra las specs.
- Todo el contenido se escribe en español de España.
