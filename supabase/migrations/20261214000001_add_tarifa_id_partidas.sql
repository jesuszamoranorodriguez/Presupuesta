-- Fase 3: añadir tarifa_id a partidas y valor "catalogo" al enum origen_partida.
-- Migración: add_tarifa_id_partidas

-- Añadir "catalogo" al enum origen_partida (PostgreSQL no permite ALTER TYPE ... ADD VALUE en transacción,
-- así que usamos el método seguro con enum_range).
alter type public.origen_partida add value 'catalogo';

-- Añadir columna tarifa_id a partidas (FK con ON DELETE SET NULL)
alter table public.partidas
  add column tarifa_id uuid references public.tarifas (id) on delete set null;

create index partidas_tarifa_id_idx
  on public.partidas (tarifa_id);