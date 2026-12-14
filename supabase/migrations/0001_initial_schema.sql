-- Gamenjoy MVP — Esquema inicial PostgreSQL / Supabase
-- Incluye catálogo canónico (Obra vs Edición), localización España/Latam,
-- biblioteca sin duplicados, playthroughs, sesiones, reseñas, Top 4, listas, follows y RLS.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ============================================================================
-- 1. PERFILES DE USUARIO
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  steam_id text,
  preferred_locale text not null default 'es' check (preferred_locale in ('es', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Trigger para crear perfil automáticamente al registrarse en auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_handle text;
  final_handle text;
begin
  raw_handle := lower(coalesce(new.raw_user_meta_data ->> 'handle', ''));
  if raw_handle ~ '^[a-z0-9_]{3,24}$' then
    final_handle := raw_handle;
  else
    final_handle := 'user_' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;

  insert into public.profiles (id, handle, display_name, preferred_locale)
  values (
    new.id,
    final_handle,
    coalesce(new.raw_user_meta_data ->> 'display_name', final_handle),
    case
      when (new.raw_user_meta_data ->> 'preferred_locale') in ('es', 'en')
        then new.raw_user_meta_data ->> 'preferred_locale'
      else 'es'
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 2. CATÁLOGO CANÓNICO: OBRA ABSTRACTA, LOCALIZACIÓN Y EDICIONES
-- ============================================================================
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  igdb_id bigint unique,
  slug text unique not null,
  canonical_title text not null,
  category text not null default 'main' check (category in ('main', 'remake', 'dlc')),
  parent_game_id uuid references public.games(id) on delete set null,
  cover_url text,
  release_year int,
  developer text,
  created_at timestamptz not null default now()
);

create table if not exists public.game_localizations (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  locale text not null check (locale in ('es-ES', 'es-419', 'en')),
  localized_title text not null,
  aliases text[] not null default '{}',
  synopsis text,
  is_auto_translated boolean not null default false,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, locale)
);

create or replace function public.update_game_localization_search_vector()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('spanish', coalesce(new.localized_title, '')), 'A') ||
    setweight(to_tsvector('spanish', array_to_string(coalesce(new.aliases, '{}'), ' ')), 'A') ||
    setweight(to_tsvector('spanish', coalesce(new.synopsis, '')), 'C');
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_game_localizations_search on public.game_localizations;
create trigger trg_game_localizations_search
  before insert or update on public.game_localizations
  for each row execute function public.update_game_localization_search_vector();

create index if not exists idx_game_localizations_search_gin
  on public.game_localizations using gin (search_vector);

create index if not exists idx_game_localizations_title_trgm
  on public.game_localizations using gin (localized_title gin_trgm_ops);

create table if not exists public.game_editions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  platform text not null check (platform in ('steam', 'ps5', 'ps4', 'xbox_series', 'xbox_one', 'other')),
  edition_name text not null,
  external_store_id text,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_game_editions_platform_external
  on public.game_editions (platform, external_store_id)
  where external_store_id is not null;

-- ============================================================================
-- 3. BIBLIOTECA DEL USUARIO, PLAYTHROUGHS Y SESIONES DIARIAS
-- ============================================================================
create table if not exists public.user_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_edition_id uuid not null references public.game_editions(id) on delete cascade,
  playtime_minutes int not null default 0 check (playtime_minutes >= 0),
  source text not null default 'manual' check (source in ('steam_sync', 'assisted', 'manual')),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, game_edition_id)
);

create table if not exists public.playthroughs (
  id uuid primary key default gen_random_uuid(),
  user_game_id uuid not null references public.user_games(id) on delete cascade,
  status text not null default 'playing' check (status in ('playing', 'completed', 'dropped', 'paused', 'replaying')),
  started_at date,
  finished_at date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.play_sessions (
  id uuid primary key default gen_random_uuid(),
  playthrough_id uuid not null references public.playthroughs(id) on delete cascade,
  session_date date not null default current_date,
  duration_minutes int not null check (duration_minutes > 0),
  note text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. RESEÑAS, TOP 4, LISTAS Y SEGUIMIENTO SOCIAL
-- ============================================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  rating numeric(2, 1) not null check (
    rating >= 0.5 and rating <= 5.0 and mod((rating * 10)::int, 5) = 0
  ),
  body text not null default '',
  has_spoilers boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id)
);

create table if not exists public.user_top4 (
  user_id uuid not null references public.profiles(id) on delete cascade,
  slot int not null check (slot between 1 and 4),
  game_id uuid not null references public.games(id) on delete cascade,
  primary key (user_id, slot),
  unique (user_id, game_id)
);

create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  position int not null default 0,
  unique (list_id, game_id)
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.game_localizations enable row level security;
alter table public.game_editions enable row level security;
alter table public.user_games enable row level security;
alter table public.playthroughs enable row level security;
alter table public.play_sessions enable row level security;
alter table public.reviews enable row level security;
alter table public.user_top4 enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.follows enable row level security;

-- Catálogo: lectura pública; escritura reservada a service_role (servidor)
create policy "Catalog games are readable by everyone"
  on public.games for select using (true);

create policy "Catalog localizations are readable by everyone"
  on public.game_localizations for select using (true);

create policy "Catalog editions are readable by everyone"
  on public.game_editions for select using (true);

-- Perfiles: lectura pública; mutación solo propietario
create policy "Profiles are readable by everyone"
  on public.profiles for select using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can delete their own profile"
  on public.profiles for delete using (auth.uid() = id);

-- Biblioteca, playthroughs y sesiones: solo propietario
create policy "Users can view their own games"
  on public.user_games for select using (auth.uid() = user_id);

create policy "Users can manage their own games"
  on public.user_games for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage their own playthroughs"
  on public.playthroughs for all
  using (
    exists (
      select 1 from public.user_games ug
      where ug.id = playthroughs.user_game_id and ug.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.user_games ug
      where ug.id = playthroughs.user_game_id and ug.user_id = auth.uid()
    )
  );

create policy "Users can manage their own play sessions"
  on public.play_sessions for all
  using (
    exists (
      select 1
      from public.playthroughs pt
      join public.user_games ug on ug.id = pt.user_game_id
      where pt.id = play_sessions.playthrough_id and ug.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.playthroughs pt
      join public.user_games ug on ug.id = pt.user_game_id
      where pt.id = play_sessions.playthrough_id and ug.user_id = auth.uid()
    )
  );

-- Reseñas y Top 4: lectura pública; escritura propietario
create policy "Reviews are readable by everyone"
  on public.reviews for select using (true);

create policy "Users can manage their own reviews"
  on public.reviews for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Top 4 is readable by everyone"
  on public.user_top4 for select using (true);

create policy "Users can manage their own Top 4"
  on public.user_top4 for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Listas: lectura pública si is_public=true o propietario; escritura propietario
create policy "Public lists or own lists are readable"
  on public.lists for select
  using (is_public = true or auth.uid() = user_id);

create policy "Users can manage their own lists"
  on public.lists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "List items are readable if list is accessible"
  on public.list_items for select
  using (
    exists (
      select 1 from public.lists l
      where l.id = list_items.list_id and (l.is_public = true or l.user_id = auth.uid())
    )
  );

create policy "Users can manage items in their own lists"
  on public.list_items for all
  using (
    exists (
      select 1 from public.lists l
      where l.id = list_items.list_id and l.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.lists l
      where l.id = list_items.list_id and l.user_id = auth.uid()
    )
  );

-- Follows: lectura pública; escritura solo follower_id = auth.uid()
create policy "Follows are readable by everyone"
  on public.follows for select using (true);

create policy "Users can manage their own follows"
  on public.follows for all
  using (auth.uid() = follower_id)
  with check (auth.uid() = follower_id);
