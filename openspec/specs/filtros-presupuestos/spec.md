# filtros-presupuestos Specification

## Purpose

TBD - created by archiving change filtros-presupuestos. Update Purpose after archive.

## Requirements

### Requirement: El sistema DEBE (MUST) permitir buscar presupuestos por nombre de cliente o descripción (título)
El profesional DEBE (MUST) poder buscar presupuestos escribiendo un texto que coincida con el título del presupuesto o con el nombre del cliente asociado.
#### Scenario: Búsqueda por título de presupuesto
- **WHEN** el profesional escriba en el campo de búsqueda una palabra que coincida con el título de un presupuesto
- **THEN** el listado DEBE (MUST) mostrar solo los presupuestos cuyo título contenga ese texto
- **AND** la búsqueda debe ser insensible a mayúsculas y minúsculas
#### Scenario: Búsqueda por nombre de cliente
- **WHEN** el profesional escriba en el campo de búsqueda el nombre o parte del nombre de un cliente
- **THEN** el listado DEBE (MUST) mostrar los presupuestos de ese cliente
- **AND** si no hay clientes que coincidan, no DEBE (MUST) devolverse filas por esa vía de clientes
#### Scenario: Búsqueda vacía muestra todos
- **WHEN** el campo de búsqueda está vacío o no se proporciona
- **THEN** el listado DEBE (MUST) mostrar todos los presupuestos del profesional sin filtrar por texto

### Requirement: El sistema DEBE (MUST) permitir filtrar presupuestos por estado
El profesional DEBE (MUST) poder filtrar el listado por uno de los estados: borrador, enviado, aceptado, rechazado, caducado o facturado.
#### Scenario: Filtrar por un estado concreto
- **WHEN** el profesional seleccione el estado "enviado" como filtro
- **THEN** el listado DEBE (MUST) mostrar solo los presupuestos con estado "enviado"
- **AND** la insignia de estado de cada fila mostrada debe coincidir con el filtro aplicado
#### Scenario: Sin filtro de estado muestra todos
- **WHEN** no se selecciona ningún estado (filtro "todos" o parámetro ausente)
- **THEN** el listado DEBE (MUST) mostrar presupuestos de cualquier estado
#### Scenario: Estado inválido se ignora
- **WHEN** el parámetro de estado de la URL tiene un valor no permitido
- **THEN** el sistema DEBE (MUST) ignorar ese valor y no aplicarlo como filtro

### Requirement: El sistema DEBE (MUST) permitir ordenar los presupuestos por fecha o importe
El profesional DEBE (MUST) poder ordenar el listado por fecha de creación o por importe total, en sentido ascendente o descendente.
#### Scenario: Ordenar por fecha descendente (por defecto)
- **WHEN** el profesional accede al listado sin indicar orden
- **THEN** los presupuestos DEBE (MUST) ordenarse por fecha de creación descendente (más reciente primero)
#### Scenario: Ordenar por importe ascendente
- **WHEN** el profesional elige ordenar por importe ascendente
- **THEN** los presupuestos DEBE (MUST) ordenarse por `total` de menor a mayor
#### Scenario: Ordenar por importe descendente
- **WHEN** el profesional elige ordenar por importe descendente
- **THEN** los presupuestos DEBE (MUST) ordenarse por `total` de mayor a menor
#### Scenario: Campo de orden inválido se ignora
- **WHEN** el parámetro de orden de la URL no es un campo permitido
- **THEN** el sistema DEBE (MUST) usar el orden por defecto (fecha descendente)

### Requirement: El sistema DEBE (MUST) mostrar un resumen con 3 cifras clave arriba del listado
El sistema DEBE (MUST) mostrar un resumen ejecutivo con tres cifras de importe antes del listado de presupuestos.
#### Scenario: Importe pendiente de respuesta (enviados)
- **WHEN** existen presupuestos con estado "enviado" sin respuesta del cliente
- **THEN** el resumen DEBE (MUST) mostrar la suma de sus importes como "pendiente de respuesta"
- **AND** la cifra debe formatearse en euros (€) con formato ES-ES
#### Scenario: Importe aceptado sin facturar
- **WHEN** existen presupuestos con estado "aceptado" que aún no tienen factura asociada
- **THEN** el resumen DEBE (MUST) mostrar la suma de sus importes como "aceptado sin facturar"
- **AND** se considera sin facturar cuando no existe una fila en `facturas` vinculada a ese presupuesto
#### Scenario: Importe facturado
- **WHEN** existen presupuestos con estado "facturado"
- **THEN** el resumen DEBE (MUST) mostrar la suma de sus importes como "facturado"
- **AND** las tres cifras DEBE (MUST) mostrarse arriba del listado, antes del conteo de filas

### Requirement: El cambio NO DEBE (MUST) requerir migraciones de base de datos
El sistema DEBE (MUST) implementar el filtrado, la ordenación y el resumen sin crear ni modificar tablas, columnas, enums ni políticas RLS.
#### Scenario: Consultas solo sobre tablas existentes
- **WHEN** el servidor ejecute las consultas de listado, resumen y ordenación
- **THEN** solo DEBE (MUST) consultar las tablas existentes `presupuestos`, `clientes` y `facturas`
- **AND** no DEBE (MUST) ejecutar ninguna sentencia DDL (CREATE, ALTER, DROP)

### Requirement: El sistema DEBE (MUST) respetar el aislamiento RLS por profesional
El sistema DEBE (MUST) garantizar que cada profesional solo vea y resuma sus propios presupuestos mediante RLS.
#### Scenario: Aislamiento de presupuestos por profesional
- **WHEN** el profesional X consulta el listado de presupuestos
- **THEN** solo DEBE (MUST) ver los presupuestos cuyo propietario sea X según las políticas RLS existentes
- **AND** el resumen de 3 cifras DEBE (MUST) calcularse solo sobre los presupuestos de X

### Requirement: El sistema DEBE (MUST) usar el patrón servidor/cliente separado para los filtros
El sistema DEBE (MUST) separar la lógica de servidor (consultas a Supabase) de los controles de filtro (componente cliente).
#### Scenario: Página como componente de servidor
- **WHEN** se renderiza la página de presupuestos
- **THEN** la página DEBE (MUST) ser un componente de servidor que lea `searchParams`
- **AND** las consultas a Supabase DEBE (MUST) ejecutarse en el servidor
#### Scenario: Controles de filtro en componente cliente
- **WHEN** el profesional interactúe con los controles de búsqueda, estado o orden
- **THEN** los controles DEBE (MUST) estar en un componente cliente separado (`"use client"`)
- **AND** el componente cliente DEBE (MUST) actualizar la URL con `useRouter`/`useSearchParams`
#### Scenario: No se pasan funciones de servidor al cliente
- **WHEN** se renderiza el componente cliente de filtros
- **THEN** no DEBE (MUST) recibir funciones de servidor (actions o consultas) como props
- **AND** el cliente solo DEBE (MUST) leer y escribir parámetros de URL
