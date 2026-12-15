# design.md: Decisiones de diseño para "filtros-presupuestos"

## Mobile-first y Spanish locale

- La interfaz de filtros y el resumen se diseñan prioritariamente para móvil (390x844 px) y luego se adaptan a escritorio.
- Todos los textos, etiquetas, fechas y monetarios están en formato ES-ES: euros (€), fechas dd/mm/yyyy, miles con punto y decimales con coma.

## Patrón componente de servidor + componente de cliente

- La página `page.tsx` sigue siendo un Server Component que lee `searchParams` y ejecuta las consultas a Supabase respetando RLS.
- El formulario de filtros se extrae a un componente cliente separado (`"use client"`) que usa `useRouter` y `useSearchParams` para actualizar la URL sin recargar la página.
- Nunca se pasan funciones de servidor (actions, consultas) como props al componente cliente. El cliente solo lee y escribe parámetros de URL.
- El formulario usa `<form action={...}>` con `useActionState` cuando corresponda; nunca se llama a la acción a mano.

## Validación de parámetros de URL

- Los valores de `searchParams` (`q`, `estado`, `sort`, `direction`) se validan en el servidor con Zod.
- Se usa `z.coerce` para los valores de la URL.
- Los valores `null` y `""` se convierten a `undefined` antes de validar, de modo que los parámetros ausentes o vacíos se tratan como "sin filtro".

## Consultas y resumen sin migraciones

- Las consultas se apoyan exclusivamente en tablas existentes: `presupuestos`, `clientes` y `facturas`.
- El resumen de 3 cifras se calcula con consultas agregadas (suma de `total`) filtradas por estado y por existencia de factura, todo del lado del servidor.
- No se crean ni modifican tablas, columnas, enums ni políticas RLS.

## RLS y seguridad

- Las consultas se ejecutan con el cliente de Supabase de servidor (usuario autenticado), por lo que RLS aísla los presupuestos de cada profesional automáticamente.
- No se requiere `apply_migration` ni cambios de esquema.
- Las facturas inmutables (presupuestos en `aceptado` o `facturado`) siguen protegidas por los triggers y políticas existentes; este cambio solo lee.

## Ordenación visual

- El componente cliente expone los controles de orden (campo y dirección) como parámetros de URL (`sort`, `direction`).
- El servidor aplica el orden recibido tras validarlo contra los campos permitidos (`creado_en`, `total`).
