-- Fase 3: catálogo de tarifas del profesional.
-- Migración: add_tarifas
-- Crear tabla tarifas con RLS, policies, grants y trigger de actualizado_en.

create table public.tarifas (
  id uuid primary key default gen_random_uuid(),
  propietario_id uuid not null references public.profiles (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  tipo public.tipo_partida not null default 'material',
  unidad text not null default 'ud' check (
    trim(unidad) in ('ud', 'h', 'm', 'm²', 'servicio')
  ),
  precio_sin_iva numeric(12, 2) not null default 0 check (precio_sin_iva >= 0),
  activa boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

comment on table public.tarifas is 'Tarifas propias del profesional para materiales, mano de obra y otros conceptos.';

create index tarifas_propietario_idx
  on public.tarifas (propietario_id);

create index tarifas_propietario_activa_idx
  on public.tarifas (propietario_id, activa)
  where activa = true;

-- Trigger para actualizar actualizado_en
create trigger tarifas_actualizado_en
  before update on public.tarifas
  for each row execute function public.marcar_actualizado_en();

-- RLS
alter table public.tarifas enable row level security;

create policy "tarifas_select_propias"
  on public.tarifas for select
  to authenticated
  using (propietario_id = (select auth.uid()));

create policy "tarifas_insert_propias"
  on public.tarifas for insert
  to authenticated
  with check (propietario_id = (select auth.uid()));

create policy "tarifas_update_propias"
  on public.tarifas for update
  to authenticated
  using (propietario_id = (select auth.uid()))
  with check (propietario_id = (select auth.uid()));

create policy "tarifas_delete_propias"
  on public.tarifas for delete
  to authenticated
  using (propietario_id = (select auth.uid()));

-- Grants (RLS no basta)
grant select, insert, update, delete on table public.tarifas to authenticated;
grant select, insert, update, delete on table public.tarifas to service_role;

revoke all on table public.tarifas from anon;
revoke truncate, references, trigger on table public.tarifas from authenticated, anon;