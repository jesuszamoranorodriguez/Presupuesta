-- A-01: evitar evento "facturado" duplicado.
-- El trigger de estado ya registra el cambio; se enriquece con datos de factura
-- y se elimina la inserción manual en emitir_factura.

create or replace function public.trg_presupuestos_evento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_tipo text;
  v_actor text;
  v_actor_id uuid;
  v_factura_id uuid;
  v_numero_completo text;
begin
  if tg_op = 'INSERT' then
    v_actor := case when auth.uid() is null then 'sistema' else 'profesional' end;

    insert into public.presupuesto_eventos
      (presupuesto_id, tipo, actor, actor_id, datos)
    values
      (new.id, 'creado', v_actor, auth.uid(),
       jsonb_build_object('estado', new.estado::text));

    return new;
  end if;

  if new.estado is distinct from old.estado then
    v_tipo := case new.estado::text
      when 'revisado' then 'validado'
      when 'enviado' then 'enviado'
      when 'aceptado' then 'aceptado'
      when 'rechazado' then 'rechazado'
      when 'caducado' then 'caducado'
      when 'facturado' then 'facturado'
      else null
    end;

    if v_tipo is not null then
      v_actor := case
        when new.estado::text in ('aceptado', 'rechazado') then 'cliente'
        when new.estado::text = 'caducado' then 'sistema'
        else 'profesional'
      end;

      v_actor_id := case
        when v_actor = 'profesional' then auth.uid()
        else null
      end;

      if v_tipo = 'facturado' then
        select f.id, f.numero_completo
        into v_factura_id, v_numero_completo
        from public.facturas f
        where f.presupuesto_id = new.id
        limit 1;

        insert into public.presupuesto_eventos
          (presupuesto_id, tipo, actor, actor_id, datos)
        values
          (new.id, v_tipo, v_actor, v_actor_id,
           jsonb_build_object(
             'estado_anterior', old.estado::text,
             'estado', new.estado::text,
             'factura_id', v_factura_id,
             'numero_completo', v_numero_completo
           ));
      else
        insert into public.presupuesto_eventos
          (presupuesto_id, tipo, actor, actor_id, datos)
        values
          (new.id, v_tipo, v_actor, v_actor_id,
           jsonb_build_object(
             'estado_anterior', old.estado::text,
             'estado', new.estado::text
           ));
      end if;
    end if;
  end if;

  if new.ia_generado_en is distinct from old.ia_generado_en then
    insert into public.presupuesto_eventos
      (presupuesto_id, tipo, actor, actor_id, datos)
    values
      (new.id, 'ia_generada',
       case when auth.uid() is null then 'sistema' else 'profesional' end,
       auth.uid(),
       jsonb_build_object('modelo', new.ia_modelo));
  end if;

  return new;
end;
$function$;

create or replace function public.emitir_factura(p_presupuesto_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_presupuesto public.presupuestos%rowtype;
  v_profile public.profiles%rowtype;
  v_cliente public.clientes%rowtype;
  v_serie public.series_factura%rowtype;
  v_factura public.facturas%rowtype;
  v_serie_nombre text;
  v_numero integer;
  v_numero_completo text;
  v_hash_anterior text;
  v_canonical text;
  v_hash text;
  v_qr text;
  v_fecha date := current_date;
  v_base numeric(12,2);
  v_cuota numeric(12,2);
  v_total numeric(12,2);
  v_tiene_partidas boolean;
begin
  if v_uid is null then
    raise exception 'No autenticado.' using errcode = '42501';
  end if;

  select * into v_presupuesto
  from public.presupuestos
  where id = p_presupuesto_id
  for update;

  if not found then
    raise exception 'Presupuesto no encontrado.' using errcode = 'P0002';
  end if;

  if v_presupuesto.propietario_id <> v_uid then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  if v_presupuesto.estado <> 'aceptado' then
    raise exception 'Solo se pueden facturar presupuestos aceptados.'
      using errcode = 'check_violation';
  end if;

  if exists (select 1 from public.facturas f where f.presupuesto_id = p_presupuesto_id) then
    raise exception 'Este presupuesto ya tiene una factura.'
      using errcode = 'check_violation';
  end if;

  select exists (
    select 1 from public.partidas p where p.presupuesto_id = p_presupuesto_id
  ) into v_tiene_partidas;

  if not v_tiene_partidas then
    raise exception 'El presupuesto no tiene partidas.' using errcode = 'check_violation';
  end if;

  select * into v_profile
  from public.profiles
  where id = v_uid;

  if coalesce(trim(v_profile.nombre_fiscal), '') = '' or coalesce(trim(v_profile.nif), '') = '' then
    raise exception 'Completa tus datos fiscales antes de emitir una factura.'
      using errcode = 'check_violation';
  end if;

  if v_presupuesto.cliente_id is null then
    raise exception 'El presupuesto no tiene cliente.' using errcode = 'check_violation';
  end if;

  select * into v_cliente
  from public.clientes
  where id = v_presupuesto.cliente_id and propietario_id = v_uid;

  if not found then
    raise exception 'Cliente no encontrado.' using errcode = 'P0002';
  end if;

  v_serie_nombre := coalesce(nullif(trim(v_profile.serie_factura_defecto), ''), 'F');

  insert into public.series_factura (propietario_id, serie, ultimo_numero)
  values (v_uid, v_serie_nombre, 0)
  on conflict (propietario_id, serie) do nothing;

  select * into v_serie
  from public.series_factura
  where propietario_id = v_uid and serie = v_serie_nombre
  for update;

  v_numero := v_serie.ultimo_numero + 1;
  v_numero_completo := v_serie_nombre || '-' || lpad(v_numero::text, 6, '0');

  update public.series_factura
  set ultimo_numero = v_numero
  where id = v_serie.id;

  select hash into v_hash_anterior
  from public.facturas
  where propietario_id = v_uid and serie_id = v_serie.id
  order by numero desc
  limit 1;

  v_hash_anterior := coalesce(v_hash_anterior, '');

  v_base := v_presupuesto.base_imponible;
  v_cuota := v_presupuesto.cuota_iva;
  v_total := v_presupuesto.total;

  v_canonical := concat_ws('|',
    trim(v_profile.nif),
    v_serie_nombre,
    v_numero::text,
    to_char(v_fecha, 'YYYY-MM-DD'),
    to_char(v_base, 'FM9999999990.00'),
    to_char(v_cuota, 'FM9999999990.00'),
    to_char(v_total, 'FM9999999990.00'),
    v_hash_anterior
  );

  v_hash := encode(extensions.digest(v_canonical, 'sha256'), 'hex');

  v_qr := 'https://www2.agenciatributaria.gob.es/wlpl/TIKE-CONT/ValidarQR?'
    || 'nif=' || encode(convert_to(trim(v_profile.nif), 'UTF8'), 'escape')
    || '&numserie=' || encode(convert_to(v_numero_completo, 'UTF8'), 'escape')
    || '&fecha=' || encode(convert_to(to_char(v_fecha, 'DD-MM-YYYY'), 'UTF8'), 'escape')
    || '&importe=' || encode(convert_to(to_char(v_total, 'FM9999999990.00'), 'UTF8'), 'escape')
    || '&huella=' || encode(convert_to(left(v_hash, 64), 'UTF8'), 'escape');

  v_qr := replace(v_qr, ' ', '%20');

  insert into public.facturas (
    propietario_id, presupuesto_id, serie_id, serie, numero, numero_completo,
    fecha_emision, estado,
    emisor_nombre, emisor_nif, emisor_direccion, emisor_cp, emisor_ciudad,
    emisor_provincia, emisor_email, emisor_telefono, emisor_iban,
    cliente_nombre, cliente_nif, cliente_direccion, cliente_cp, cliente_ciudad,
    cliente_email, cliente_telefono,
    iva_porcentaje, base_imponible, cuota_iva, total,
    hash_anterior, hash, qr_contenido
  ) values (
    v_uid, p_presupuesto_id, v_serie.id, v_serie_nombre, v_numero, v_numero_completo,
    v_fecha, 'emitida',
    trim(v_profile.nombre_fiscal), trim(v_profile.nif), v_profile.direccion, v_profile.cp,
    v_profile.ciudad, v_profile.provincia, v_profile.email_contacto, v_profile.telefono, v_profile.iban,
    v_cliente.nombre, v_cliente.nif, v_cliente.direccion, v_cliente.cp, v_cliente.ciudad,
    v_cliente.email, v_cliente.telefono,
    v_presupuesto.iva_porcentaje, v_base, v_cuota, v_total,
    v_hash_anterior, v_hash, v_qr
  )
  returning * into v_factura;

  insert into public.factura_lineas (
    factura_id, orden, tipo, descripcion, cantidad, unidad, precio_unitario, importe
  )
  select
    v_factura.id, p.orden, p.tipo, p.descripcion, p.cantidad, p.unidad, p.precio_unitario, p.importe
  from public.partidas p
  where p.presupuesto_id = p_presupuesto_id
  order by p.orden asc, p.creado_en asc;

  update public.presupuestos
  set estado = 'facturado'
  where id = p_presupuesto_id;

  return jsonb_build_object(
    'id', v_factura.id,
    'numero_completo', v_factura.numero_completo,
    'hash', v_factura.hash
  );
end;
$$;

revoke all on function public.emitir_factura(uuid) from public, anon;
grant execute on function public.emitir_factura(uuid) to authenticated;
grant execute on function public.emitir_factura(uuid) to service_role;
