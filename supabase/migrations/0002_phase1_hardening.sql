-- Gamenjoy MVP — Endurecimiento Fase 1
-- 1) Restricciones de integridad en perfiles.
-- 2) Perfil público sin columnas privadas (steam_id / preferred_locale).
-- 3) Búsqueda FTS por idioma e índice trigram sobre alias.

-- ============================================================================
-- 1. RESTRICCIONES DE PERFIL (defensa en profundidad frente a cliente)
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_display_name_len'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_display_name_len
      check (char_length(display_name) <= 50);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_bio_len'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_bio_len
      check (char_length(bio) <= 280);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_steam_id_format'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_steam_id_format
      check (steam_id is null or steam_id ~ '^[0-9]{17}$');
  end if;
end $$;

-- ============================================================================
-- 2. PRIVACIDAD DE PERFILES: LECTURA PROPIETARIO + VISTA PÚBLICA ACOTADA
-- ============================================================================
drop policy if exists "Profiles are readable by everyone" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- El borrado de perfil queda reservado al flujo privilegiado DELETE /api/account
-- (auth.admin.deleteUser), que elimina auth.users y arrastra profiles por ON DELETE CASCADE.
drop policy if exists "Users can delete their own profile" on public.profiles;

create or replace view public.profiles_public
with (security_barrier = true) as
select id, handle, display_name, bio, avatar_url, created_at
from public.profiles;

grant select on public.profiles_public to anon, authenticated;

-- ============================================================================
-- 3. BÚSQUEDA: CONFIGURACIÓN FTS POR IDIOMA E ÍNDICE TRIGRAM DE ALIAS
-- ============================================================================
create or replace function public.update_game_localization_search_vector()
returns trigger
language plpgsql
as $$
declare
  ts_config regconfig;
begin
  ts_config := case
    when new.locale = 'en' then 'english'::regconfig
    else 'spanish'::regconfig
  end;

  new.search_vector :=
    setweight(to_tsvector(ts_config, coalesce(new.localized_title, '')), 'A') ||
    setweight(
      to_tsvector(ts_config, array_to_string(coalesce(new.aliases, '{}'), ' ')),
      'A'
    ) ||
    setweight(to_tsvector(ts_config, coalesce(new.synopsis, '')), 'C');
  new.updated_at := now();
  return new;
end;
$$;

-- Función IMMUTABLE auxiliar para poder indexar la expresión de alias con pg_trgm.
create or replace function public.aliases_to_text(aliases text[])
returns text
language sql
immutable
strict
parallel safe
as $$
  select array_to_string(coalesce(aliases, '{}'), ' ');
$$;

create index if not exists idx_game_localizations_aliases_trgm
  on public.game_localizations
  using gin (public.aliases_to_text(aliases) gin_trgm_ops);
