-- Gamenjoy MVP — RPC de búsqueda localizada de catálogo (Fase 2)
-- Aprovecha search_vector (FTS spanish/english) e índices pg_trgm en títulos y alias
-- sin concatenar filtros dinámicos en el cliente PostgREST.

create or replace function public.search_games_catalog(
  search_query text,
  max_results int default 20
)
returns table (
  game_id uuid,
  score real
)
language sql
stable
security invoker
set search_path = public
as $$
  with params as (
    select
      trim(coalesce(search_query, '')) as q,
      least(greatest(coalesce(max_results, 20), 1), 50) as lim
  ),
  matched as (
    select
      g.id as game_id,
      greatest(
        similarity(g.canonical_title, p.q),
        case
          when g.canonical_title ilike '%' || p.q || '%' then 0.6::real
          else 0::real
        end
      ) as score
    from public.games g
    cross join params p
    where char_length(p.q) >= 2
      and (
        g.canonical_title ilike '%' || p.q || '%'
        or similarity(g.canonical_title, p.q) > 0.25
      )

    union all

    select
      gl.game_id,
      greatest(
        ts_rank_cd(
          gl.search_vector,
          websearch_to_tsquery(
            case when gl.locale = 'en' then 'english'::regconfig else 'spanish'::regconfig end,
            p.q
          )
        ),
        similarity(gl.localized_title, p.q),
        similarity(public.aliases_to_text(gl.aliases), p.q),
        case
          when gl.localized_title ilike '%' || p.q || '%'
            or public.aliases_to_text(gl.aliases) ilike '%' || p.q || '%'
          then 0.6::real
          else 0::real
        end
      ) as score
    from public.game_localizations gl
    cross join params p
    where char_length(p.q) >= 2
      and (
        gl.search_vector @@ websearch_to_tsquery(
          case when gl.locale = 'en' then 'english'::regconfig else 'spanish'::regconfig end,
          p.q
        )
        or gl.localized_title ilike '%' || p.q || '%'
        or public.aliases_to_text(gl.aliases) ilike '%' || p.q || '%'
        or similarity(gl.localized_title, p.q) > 0.25
        or similarity(public.aliases_to_text(gl.aliases), p.q) > 0.25
      )
  )
  select
    m.game_id,
    max(m.score)::real as score
  from matched m
  group by m.game_id
  order by score desc
  limit (select lim from params);
$$;

grant execute on function public.search_games_catalog(text, int) to anon, authenticated;
