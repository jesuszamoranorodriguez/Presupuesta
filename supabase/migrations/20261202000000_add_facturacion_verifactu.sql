-- Fase 5: facturación con numeración correlativa, hash encadenado y QR.
-- Copia versionada de la migración aplicada con el MCP de Supabase.

create extension if not exists pgcrypto with schema extensions;

create table public.series_factura (
  id uuid primary key default gen_random_uuid(),
  propietario_id uuid not null references public.profiles (id) on delete cascade,
  serie text not null check (length(trim(serie)) > 0),
  ultimo_numero integer not null default 0 check (ultimo_numero >= 0),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (propietario_id, serie)
);

comment on table public.series_factura is
  'Series de numeración de facturas por profesional. ultimo_numero avanza de forma correlativa sin huecos.';

create table public.facturas (
  id uuid primary key default gen_random_uuid(),
  propietario_id uuid not null references public.profiles (id) on delete cascade,
  presupuesto_id uuid not null references public.presupuestos (id) on delete restrict,
  serie_id uuid not null references public.series_factura (id) on delete restrict,
  serie text not null check (length(trim(serie)) > 0),
  numero integer not null check (numero > 0),
  numero_completo text not null check (length(trim(numero_completo)) > 0),
  fecha_emision date not null default current_date,
  estado public.estado_factura not null default 'emitida',

  -- Instantánea del emisor (inmutable).
  emisor_nombre text not null,
  emisor_nif text not null,
  emisor_direccion text,
  emisor_cp text,
  emisor_ciudad text,
  emisor_provincia text,
  emisor_email text,
  emisor_telefono text,
  emisor_iban text,

  -- Instantánea del cliente (inmutable).
  cliente_nombre text not null,
  cliente_nif text,
  cliente_direccion text,
  cliente_cp text,
  cliente_ciudad text,
  cliente_email text,
  cliente_telefono text,

  iva_porcentaje numeric(5, 2) not null check (iva_porcentaje in (21, 10)),
  base_imponible numeric(12, 2) not null check (base_imponible >= 0),
  cuota_iva numeric(12, 2) not null check (cuota_iva >= 0),
  total numeric(12, 2) not null check (total >= 0),

  hash_anterior text not null default '',
  hash text not null check (length(hash) = 64),
  qr_contenido text not null,

  creado_en timestamptz not null default now(),

  unique (presupuesto_id),
  unique (propietario_id, serie, numero),
  unique (propietario_id, serie, numero_completo)
);

comment on table public.facturas is
  'Facturas emitidas. Inmutables: no se actualizan ni se borran. El hash se encadena con la factura anterior de la misma serie.';

create index facturas_propietario_fecha_idx
  on public.facturas (propietario_id, fecha_emision desc, creado_en desc);

create index facturas_serie_numero_idx
  on public.facturas (serie_id, numero desc);

create table public.factura_lineas (
  id uuid primary key default gen_random_uuid(),
  factura_id uuid not null references public.facturas (id) on delete restrict,
  orden integer not null default 0,
  tipo public.tipo_partida not null default 'material',
  descripcion text not null check (length(trim(descripcion)) > 0),
  cantidad numeric(12, 3) not null default 1 check (cantidad > 0),
  unidad text not null default 'ud' check (length(trim(unidad)) > 0),
  precio_unitario numeric(12, 2) not null default 0 check (precio_unitario >= 0),
  importe numeric(12, 2) not null check (importe >= 0),
  creado_en timestamptz not null default now()
);

comment on table public.factura_lineas is
  'Líneas de factura. Instantánea inmutable de las partidas facturadas.';

create index factura_lineas_factura_orden_idx
  on public.factura_lineas (factura_id, orden, creado_en);

create trigger series_factura_actualizado_en
  before update on public.series_factura
  for each row execute function public.marcar_actualizado_en();

-- Inmutabilidad: las facturas y sus líneas no se pueden modificar ni borrar.
create or replace function public.impedir_mutacion_factura()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'Las facturas son inmutables y no se pueden modificar ni borrar.'
    using errcode = 'check_violation';
end;
$$;

revoke all on function public.impedir_mutacion_factura() from public, anon, authenticated;

create trigger facturas_inmutables
  before update or delete on public.facturas
  for each row execute function public.impedir_mutacion_factura();

create trigger factura_lineas_inmutables
  before update or delete on public.factura_lineas
  for each row execute function public.impedir_mutacion_factura();

-- Emisión atómica: serie + número + líneas + hash + estado del presupuesto.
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

  -- URL-encode básico para el QR (espacios y caracteres seguros).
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

  insert into public.presupuesto_eventos (presupuesto_id, tipo, actor, datos)
  values (
    p_presupuesto_id,
    'facturado',
    'profesional',
    jsonb_build_object('factura_id', v_factura.id, 'numero_completo', v_factura.numero_completo)
  );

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

-- RLS
alter table public.series_factura enable row level security;
alter table public.facturas enable row level security;
alter table public.factura_lineas enable row level security;

create policy "series_factura_select_propias"
  on public.series_factura for select
  to authenticated
  using (propietario_id = (select auth.uid()));

create policy "facturas_select_propias"
  on public.facturas for select
  to authenticated
  using (propietario_id = (select auth.uid()));

create policy "factura_lineas_select_propias"
  on public.factura_lineas for select
  to authenticated
  using (
    exists (
      select 1 from public.facturas f
      where f.id = factura_lineas.factura_id
        and f.propietario_id = (select auth.uid())
    )
  );

-- Las escrituras las hace la función security definer; no damos insert/update/delete directos.
grant select on table public.series_factura, public.facturas, public.factura_lineas to authenticated;
grant select, insert, update, delete on table public.series_factura, public.facturas, public.factura_lineas to service_role;

revoke all on table public.series_factura, public.facturas, public.factura_lineas from anon;
revoke insert, update, delete, truncate, references, trigger on table public.series_factura, public.facturas, public.factura_lineas from authenticated, anon;
