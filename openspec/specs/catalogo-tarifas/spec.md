# catalogo-tarifas Specification

## Purpose

TBD - created by archiving change catalogo-tarifas. Update Purpose after archive.

## Requirements

### Requirement: El sistema DEBE (MUST) permitir al profesional crear una nueva tarifa
El profesional DEBE (MUST) poder crear una nueva tarifa desde el panel.
#### Scenario: Professional crea una nueva tarifa
- **WHEN** el profesional accede a la sección "Tarifas" en su panel
- **THEN** debe ver la opción de crear una nueva tarifa
- **AND** al llenar el formulario con nombre, tipo, unidad, precio_sin_iva y toggle "Activa"
- **AND** al guardar, la tarifa debe aparecer en su lista inmediatamente

### Requirement: El sistema DEBE (MUST) permitir al profesional editar una tarifa existente
El profesional DEBE (MUST) poder editar una tarifa existente.
#### Scenario: Professional edita una tarifa existente
- **WHEN** el profesional pulse el botón "Editar" en una tarifa de la lista
- **THEN** el formulario debe abrirse prellenado con los datos actuales
- **AND** al actualizar, los cambios deben reflejarse en la lista

### Requirement: El sistema DEBE (MUST) permitir al profesional desactivar una tarifa
El profesional DEBE (MUST) poder desactivar una tarifa.
#### Scenario: Professional desactiva una tarifa
- **WHEN** el profesional cambie el toggle "Activa" a false en una tarifa
- **THEN** la tarifa debe aparecer como "Inactiva" en el listado
- **AND** las partidas de presupuestos existentes que usaban esa tarifa no deben verse afectadas

### Requirement: El sistema DEBE (MUST) permitir al profesional buscar tarifas por nombre
El profesional DEBE (MUST) poder buscar tarifas por nombre.
#### Scenario: Professional busca una tarifa por nombre
- **WHEN** el profesional escriba en el campo de búsqueda el nombre o parte del nombre de una tarifa
- **THEN** el listado debe filtrarse mostrando solo las tarifas que coincidan con el texto buscado

### Requirement: El sistema DEBE (MUST) garantizar aislamiento RLS por profesional
El sistema DEBE (MUST) garantizar que cada profesional solo vea sus propias tarifas mediante RLS.
#### Scenario: Professional X isolation
- **WHEN** el profesional X entra a la sección "Tarifas"
- **THEN** solo debe ver las tarifas asignadas a su `propietario_id`
- **AND** al intentar ver tarifas de otro profesional, debe obtener "permission denied" o lista vacía

### Requirement: El sistema DEBE (MUST) permitir que la IA devuelva partidas con tarifa_id y que el servidor lea el precio
El sistema DEBE (MUST) permitir que la IA devuelva partidas con `tarifa_id` y que el servidor lea el precio de la tarifa correspondiente.
#### Scenario: IA sugiere partida con tarifa válida
- **WHEN** el sistema consulta las tarifas activas del profesional (máx 100) para el prompt de la IA
- **AND** la IA devuelve una partida con `tarifa_id`
- **THEN** el servidor DEBE (MUST) leer el precio de `tarifas.precio_sin_iva`
- **AND** la partida se guarda con ese precio copiado, `origen = 'catalogo'` y `confianza = 'alto'`

### Requirement: Si el tarifa_id no es válido, la partida se DEBE (MUST) tratar como estimación normal de IA
Si el `tarifa_id` no es válido, la partida DEBE (MUST) tratarse como estimación normal de IA.
#### Scenario: tarifa_id no existe en BD
- **WHEN** la IA devuelva un `tarifa_id` que no exista en la base de datos
- **THEN** el `tarifa_id` DEBE (MUST) ignorarse
- **AND** la partida se trata como estimación normal: `origen = 'ia'`, `confianza` según contenido, `precio_confirmado = false`
- **AND** `tarifa_id` queda en null en la partida

#### Scenario: tarifa_id ajeno
- **WHEN** la IA devuelva un `tarifa_id` que pertenezca a otro profesional (otro `propietario_id`)
- **THEN** no DEBE (MUST) usarse el precio de la tarifa ajena
- **AND** la partida se trata como estimación normal de IA con `origen = 'ia'`

### Requirement: El sistema DEBE (MUST) asegurar que editar o desactivar una tarifa no cambie presupuestos existentes
El sistema DEBE (MUST) asegurar que modificar una tarifa no afecte a presupuestos generados anteriormente.
#### Scenario: Modificar tarifa no afecta presupuestos generados antes
- **WHEN** ya exista un presupuesto con partidas que tuvieron `tarifa_id` válido y precio copiado
- **WHEN** el profesional edite los datos de la tarifa o la desactive
- **THEN** las partidas existentes DEBE (MUST) mantener el precio y datos copiados
- **AND** el `tarifa_id` en esas partidas DEBE (MUST) permanecer sin cambios

### Requirement: La confirmación humana DEBE (MUST) ser obligatoria aunque el precio venga del catálogo
La confirmación humana DEBE (MUST) ser obligatoria aunque el precio provenga del catálogo.
#### Scenario: Precio del catálogo requiere confirmación profesional
- **WHEN** la IA genere una partida con `tarifa_id` válido y el precio se lea del servidor
- **THEN** el precio debe aparecer como referencia, pero el profesional DEBE (MUST) confirmarlo manualmente
- **AND** no DEBE (MUST) poder validar ni enviar el presupuesto hasta que el profesional confirme todos los precios
- **AND** la interfaz muestra el origen "catálogo" pero el campo de precio DEBE (MUST) ser editable antes de confirmar
