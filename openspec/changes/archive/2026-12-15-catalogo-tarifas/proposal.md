# proposal.md: Cambio "catalogo-tarifas"

## Por qué

Hoy la IA estima todos los precios, aunque el profesional ya tenga sus precios habituales de materiales y mano de obra. Con un catálogo de tarifas propias, la IA reutiliza esos precios reales y el profesional corrige menos antes de enviar.

## Descripción del cambio

1. **Nuevo campo para el enum `origen_partida`**: Se añade el valor `"catalogo"` (sin tilde) al enum existente de origen de partida. Esto permite identificar las partidas que provienen del catálogo de tarifas.

2. **Nueva tabla `tarifas`**:
   - `id`: UUID primary key.
   - `propietario_id`: UUID referente a `profiles.id` (propietario/ profesional).
   - `nombre`: texto, nombre de la tarifa (p. ej. "Pintura interior", "Mano de obra electricista").
   - `tipo`: reutiliza el enum existente `public.tipo_partida` (material, mano_obra, desplazamiento, otro).
   - `unidad`: text con check (`ud`, `h`, `m`, `m²`, `servicio`), igual que `partidas.unidad`, que también es text.
   - `precio_sin_iva`: numeric(precision=12, scale=2).
   - `activa`: boolean, por defecto `true`.
   - `creado_en`: timestamp with time zone.
   - `actualizado_en`: timestamp with time zone.

3. **Policies RLS para la tabla `tarifas`**:
   - Solo el profesional propietario (`propietario_id`) puede ver, insertar, actualizar y borrar sus propias tarifas.
   - Políticas:
     - `SELECT` sobre `tarifas` filtro `propietario_id = auth.uid()`.
     - `INSERT` con `propietario_id = auth.uid()`.
     - `UPDATE` y `DELETE` con mismo filtro.

4. **Integración con IA**:
   - La IA (Groq) devuelve opcionalmente un `tarifa_id` por cada partida generada.
   - El servidor lee el precio de la tarifa asociada y lo utiliza para llenar el campo `precio` de la partida, si la tarifa pertenece al profesional actual.

5. **Copia de precio y FK opcional**:
   - Cuando se crea una partida con un `tarifa_id` válido, el precio se copia a la columna `precio_unitario` de `partidas` y el `tarifa_id` se almacena de forma opcional.
   - La foreign key `tarifa_id` en la tabla `partidas` tiene `ON DELETE SET NULL`, por lo que si se desactiva o borra la tarifa, la partida conserva el precio que ya tenía y `tarifa_id` pasa a `null`.

6. **Editar/desactivar tarifa no cambia presupuestos existentes**:
   - Modificar el campo `activa` o los datos de una tarifa existente no afecta a presupuestos ya generados ni a sus partidas; el precio copiado permanece tal cual.

7. **IA solo recibe tarifas activas máx 100**:
   - Al consultar tarifas para incluir en el prompt de la IA, se aplica un límite de 100 registros y filtro `activa = true`, evitando inflar el prompt con muchas tarifas.

8. **Fuera de alcance**: Importar CSV/Excel no está incluido en esta versión.
