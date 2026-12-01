-- Fase 4: envío, enlace público y respuesta del cliente.
-- Copia versionada de la migración aplicada con el MCP de Supabase
-- (add_presupuesto_eventos_y_respuesta_publica). El esquema de verdad vive en Supabase.

-- Historial del bucle humano: quién hizo qué y cuándo.
create table public.presupuesto_eventos (
  id uuid primary key default gen_random_uuid(),
  presupuesto_id uuid not null references public.presupuestos (id) on delete cascade,
  tipo text not null check (
    tipo in (
      'creado',
      'ia_generada',
      'editado',
      'validado',
      'enviado',
      'aceptado',
      'rechazado',
      'caducado',
      'facturado'
    )
  ),
  actor text not null check (actor in ('profesional', 'cliente', 'sistema')),
  actor_id uuid,
  datos jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);

comment on table public.presupuesto_eventos is
  'Auditoría del presupuesto: creación, generación con IA, validación, envío y respuesta.';

create index presupuesto_eventos_presupuesto_idx
  on public.presupuesto_eventos (presupuesto_id, creado_en);

-- Los eventos de ciclo de vida se registran solos, también cuando la respuesta
-- llega por una función pública sin sesión.
create or replace function public.trg_presupuestos_evento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tipo text;
  v_actor text;
  v_actor_id uuid;
begin
  if tg_op = 'INSERT' then
    v_actor := case when auth.uid() is null then 'sistema' else 'profesional' end;

    insert into public.presupuesto_eventos
      (presupuesto_id, tipo, actor, actor_id, datos)
    values
      (
        new.id,
        'creado',
        v_actor,
        auth.uid(),
        jsonb_build_object('estado', new.estado::text)
      );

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

      insert into public.presupuesto_eventos
        (presupuesto_id, tipo, actor, actor_id, datos)
      values
        (
          new.id,
          v_tipo,
          v_actor,
          v_actor_id,
          jsonb_build_object(
            'estado_anterior', old.estado::text,
            'estado', new.estado::text
          )
        );
    end if;
  end if;

  if new.ia_generado_en is distinct from old.ia_generado_en then
    insert into public.presupuesto_eventos
      (presupuesto_id, tipo, actor, actor_id, datos)
    values
      (
        new.id,
        'ia_generada',
        case when auth.uid() is null then 'sistema' else 'profesional' end,
        auth.uid(),
        jsonb_build_object('modelo', new.ia_modelo)
      );
  end if;

  return new;
end;
$$;

revoke all on function public.trg_presupuestos_evento() from public, anon, authenticated;

create trigger presupuestos_evento
  after insert or update on public.presupuestos
  for each row execute function public.trg_presupuestos_evento();

-- La caducidad se evalúa al leer: no hace falta pg_cron.
create or replace function public.caducar_presupuestos_vencidos()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.presupuestos
  set
    estado = 'caducado',
    respondido_en = now()
  where propietario_id = auth.uid()
    and estado = 'enviado'
    and enviado_en is not null
    and enviado_en + make_interval(days => validez_dias) < now();
$$;

revoke all on function public.caducar_presupuestos_vencidos() from public, anon, authenticated;
grant execute on function public.caducar_presupuestos_vencidos() to authenticated, service_role;

-- JSON curado para el cliente final. No expone ids, confianza ni datos internos.
create or replace function public.obtener_presupuesto_publico(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_presupuesto record;
  v_partidas jsonb;
  v_estado public.estado_presupuesto;
  v_limite timestamptz;
begin
  select
    p.*,
    pr.nombre_comercial as profesional_nombre_comercial,
    pr.nombre_fiscal as profesional_nombre_fiscal,
    pr.nif as profesional_nif,
    pr.direccion as profesional_direccion,
    pr.cp as profesional_cp,
    pr.ciudad as profesional_ciudad,
    pr.provincia as profesional_provincia,
    pr.telefono as profesional_telefono,
    pr.email_contacto as profesional_email,
    c.nombre as cliente_nombre
  into v_presupuesto
  from public.presupuestos p
  join public.profiles pr on pr.id = p.propietario_id
  left join public.clientes c on c.id = p.cliente_id
  where p.token_publico = p_token
    and p.estado in ('enviado', 'aceptado', 'rechazado', 'caducado', 'facturado');

  if not found then
    return null;
  end if;

  v_estado := v_presupuesto.estado;
  v_limite := case
    when v_presupuesto.enviado_en is not null
      then v_presupuesto.enviado_en + make_interval(days => v_presupuesto.validez_dias)
    else null
  end;

  if v_estado = 'enviado' and v_limite is not null and v_limite < now() then
    update public.presupuestos
    set
      estado = 'caducado',
      respondido_en = now()
    where id = v_presupuesto.id
      and estado = 'enviado';

    v_estado := 'caducado';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'orden', p.orden,
        'tipo', p.tipo::text,
        'descripcion', p.descripcion,
        'cantidad', p.cantidad,
        'unidad', p.unidad,
        'precio_unitario', p.precio_unitario,
        'importe', p.importe
      )
      order by p.orden, p.creado_en
    ),
    '[]'::jsonb
  )
  into v_partidas
  from public.partidas p
  where p.presupuesto_id = v_presupuesto.id;

  return jsonb_build_object(
    'titulo', v_presupuesto.titulo,
    'estado', v_estado::text,
    'profesional', jsonb_build_object(
      'nombre', coalesce(
        v_presupuesto.profesional_nombre_comercial,
        v_presupuesto.profesional_nombre_fiscal,
        'Profesional'
      ),
      'nombre_fiscal', v_presupuesto.profesional_nombre_fiscal,
      'nif', v_presupuesto.profesional_nif,
      'direccion', v_presupuesto.profesional_direccion,
      'cp', v_presupuesto.profesional_cp,
      'ciudad', v_presupuesto.profesional_ciudad,
      'provincia', v_presupuesto.profesional_provincia,
      'telefono', v_presupuesto.profesional_telefono,
      'email', v_presupuesto.profesional_email
    ),
    'cliente_nombre', v_presupuesto.cliente_nombre,
    'partidas', v_partidas,
    'base_imponible', v_presupuesto.base_imponible,
    'iva_porcentaje', v_presupuesto.iva_porcentaje,
    'cuota_iva', v_presupuesto.cuota_iva,
    'total', v_presupuesto.total,
    'validez_dias', v_presupuesto.validez_dias,
    'enviado_en', v_presupuesto.enviado_en,
    'fecha_limite', v_limite,
    'respondido_en', v_presupuesto.respondido_en,
    'notas', v_presupuesto.notas,
    'requiere_visita', v_presupuesto.requiere_visita,
    'puede_responder', v_estado = 'enviado'
      and (v_limite is null or v_limite >= now()),
    'caducado', v_estado = 'caducado'
  );
end;
$$;

revoke all on function public.obtener_presupuesto_publico(uuid) from public, anon, authenticated;
grant execute on function public.obtener_presupuesto_publico(uuid) to anon, authenticated, service_role;

-- El cliente solo puede aceptar o rechazar un presupuesto enviado y vigente.
create or replace function public.responder_presupuesto(
  p_token uuid,
  p_aceptado boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_presupuesto record;
  v_limite timestamptz;
  v_nuevo_estado public.estado_presupuesto;
  v_respondido_en timestamptz;
begin
  if p_aceptado is null then
    return jsonb_build_object('ok', false, 'motivo', 'respuesta_invalida');
  end if;

  select *
  into v_presupuesto
  from public.presupuestos
  where token_publico = p_token
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'motivo', 'no_existe');
  end if;

  v_limite := case
    when v_presupuesto.enviado_en is not null
      then v_presupuesto.enviado_en + make_interval(days => v_presupuesto.validez_dias)
    else null
  end;

  if v_presupuesto.estado = 'enviado'
    and v_limite is not null
    and v_limite < now()
  then
    update public.presupuestos
    set
      estado = 'caducado',
      respondido_en = now()
    where id = v_presupuesto.id
      and estado = 'enviado';

    return jsonb_build_object(
      'ok', false,
      'motivo', 'caducado',
      'estado', 'caducado',
      'fecha_limite', v_limite
    );
  end if;

  if v_presupuesto.estado <> 'enviado' then
    return jsonb_build_object(
      'ok', false,
      'motivo', 'no_disponible',
      'estado', v_presupuesto.estado::text
    );
  end if;

  v_nuevo_estado := case
    when p_aceptado then 'aceptado'::public.estado_presupuesto
    else 'rechazado'::public.estado_presupuesto
  end;

  v_respondido_en := now();

  update public.presupuestos
  set
    estado = v_nuevo_estado,
    respondido_en = v_respondido_en
  where id = v_presupuesto.id
    and estado = 'enviado';

  if not found then
    return jsonb_build_object('ok', false, 'motivo', 'no_disponible');
  end if;

  return jsonb_build_object(
    'ok', true,
    'estado', v_nuevo_estado::text,
    'respondido_en', v_respondido_en
  );
end;
$$;

revoke all on function public.responder_presupuesto(uuid, boolean) from public, anon, authenticated;
grant execute on function public.responder_presupuesto(uuid, boolean) to anon, authenticated, service_role;

-- RLS del historial: el profesional ve los eventos de sus presupuestos.
alter table public.presupuesto_eventos enable row level security;

create policy "presupuesto_eventos_select_propios"
  on public.presupuesto_eventos for select
  to authenticated
  using (
    exists (
      select 1 from public.presupuestos p
      where p.id = presupuesto_eventos.presupuesto_id
        and p.propietario_id = (select auth.uid())
    )
  );

grant select on table public.presupuesto_eventos to authenticated;
grant select, insert, update, delete on table public.presupuesto_eventos to service_role;

revoke all on table public.presupuesto_eventos from anon;
revoke truncate, references, trigger on table public.presupuesto_eventos
  from authenticated, anon;
