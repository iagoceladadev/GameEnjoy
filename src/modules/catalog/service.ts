import type { SupabaseClient } from "@supabase/supabase-js";
import type { Locale } from "@/lib/i18n";
import { isIgdbConfigured, searchIgdbGames } from "@/lib/igdb/client";
import type { CanonicalGameInput, GameCategory, PlatformCode } from "@/lib/igdb/types";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { translationProvider } from "@/lib/translate/deepl";
import type {
  CatalogSearchItem,
  CatalogSearchResult,
  GameDetailView,
  GameLineageRef,
} from "./types";

interface DbLocalization {
  locale: string;
  localized_title: string;
  aliases: string[] | null;
  synopsis: string | null;
  is_auto_translated: boolean;
}

interface DbEdition {
  id: string;
  platform: PlatformCode;
  edition_name: string;
  external_store_id: string | null;
}

interface DbGameRow {
  id: string;
  igdb_id: number | null;
  slug: string;
  canonical_title: string;
  category: GameCategory;
  parent_game_id: string | null;
  cover_url: string | null;
  release_year: number | null;
  developer: string | null;
  game_localizations: DbLocalization[] | null;
  game_editions: DbEdition[] | null;
}

function pickDisplayTitle(
  canonicalTitle: string,
  localizations: DbLocalization[],
  locale: Locale
): { displayTitle: string; aliases: string[] } {
  const esES = localizations.find((l) => l.locale === "es-ES");
  const es419 = localizations.find((l) => l.locale === "es-419");
  const enLoc = localizations.find((l) => l.locale === "en");

  const displayTitle =
    locale === "es"
      ? esES?.localized_title || es419?.localized_title || canonicalTitle
      : enLoc?.localized_title || canonicalTitle;

  const aliasSet = new Set<string>();
  for (const loc of localizations) {
    if (loc.localized_title && loc.localized_title !== displayTitle) {
      aliasSet.add(loc.localized_title);
    }
    for (const alias of loc.aliases ?? []) {
      if (alias && alias !== displayTitle) {
        aliasSet.add(alias);
      }
    }
  }
  if (canonicalTitle !== displayTitle) {
    aliasSet.add(canonicalTitle);
  }

  return {
    displayTitle,
    aliases: Array.from(aliasSet),
  };
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function mergeAliases(
  existing: string[] | null | undefined,
  incoming: string[],
  titleToExclude: string
): string[] {
  const excluded = titleToExclude.toLowerCase();
  const merged = new Set<string>();
  for (const alias of existing ?? []) {
    const clean = alias?.trim();
    if (clean && clean.toLowerCase() !== excluded) {
      merged.add(clean);
    }
  }
  for (const alias of incoming) {
    const clean = alias?.trim();
    if (clean && clean.toLowerCase() !== excluded) {
      merged.add(clean);
    }
  }
  return Array.from(merged);
}

async function upsertGameRow(
  admin: SupabaseClient,
  input: CanonicalGameInput,
  parentGameId: string | null,
  slug: string
): Promise<{ id: string | null; code?: string }> {
  const { data: gameRow, error: gameError } = await admin
    .from("games")
    .upsert(
      {
        igdb_id: input.igdbId,
        slug,
        canonical_title: input.canonicalTitle,
        category: input.category,
        parent_game_id: parentGameId,
        cover_url: input.coverUrl,
        release_year: input.releaseYear,
        developer: input.developer,
      },
      { onConflict: "igdb_id" }
    )
    .select("id")
    .single();

  if (gameError || !gameRow) {
    return { id: null, code: gameError?.code };
  }

  return { id: gameRow.id as string };
}

export async function upsertCanonicalGame(
  admin: SupabaseClient,
  input: CanonicalGameInput
): Promise<string | null> {
  let parentGameId: string | null = null;
  if (input.parentIgdbId) {
    const { data: parentRow, error: parentError } = await admin
      .from("games")
      .select("id")
      .eq("igdb_id", input.parentIgdbId)
      .maybeSingle();
    if (parentError) {
      console.error("[catalog] Error buscando juego padre:", parentError.message);
    }
    parentGameId = (parentRow?.id as string | undefined) ?? null;
  }

  let upsertResult = await upsertGameRow(admin, input, parentGameId, input.slug);
  if (!upsertResult.id && upsertResult.code === "23505") {
    const fallbackSlug = `${input.slug}-${input.igdbId}`;
    upsertResult = await upsertGameRow(admin, input, parentGameId, fallbackSlug);
  }

  if (!upsertResult.id) {
    console.error("[catalog] Error haciendo upsert en games:", upsertResult.code);
    return null;
  }

  const gameId = upsertResult.id;

  const { data: existingEn } = await admin
    .from("game_localizations")
    .select("aliases, synopsis")
    .eq("game_id", gameId)
    .eq("locale", "en")
    .maybeSingle();

  const enAliases = mergeAliases(
    existingEn?.aliases as string[] | null | undefined,
    input.spanishTitles.aliases,
    input.canonicalTitle
  );

  const { error: enLocError } = await admin.from("game_localizations").upsert(
    {
      game_id: gameId,
      locale: "en",
      localized_title: input.canonicalTitle,
      aliases: enAliases,
      synopsis: input.englishSynopsis ?? (existingEn?.synopsis as string | null) ?? null,
      is_auto_translated: false,
    },
    { onConflict: "game_id,locale" }
  );
  if (enLocError) {
    console.error("[catalog] Error en game_localizations (en):", enLocError.message);
  }

  const esTitle = input.spanishTitles.esES ?? input.canonicalTitle;
  const incomingEsAliases = [
    input.spanishTitles.es419,
    ...input.spanishTitles.aliases,
  ].filter((v): v is string => Boolean(v));

  const { data: existingEs } = await admin
    .from("game_localizations")
    .select("id, localized_title, aliases, synopsis, is_auto_translated")
    .eq("game_id", gameId)
    .eq("locale", "es-ES")
    .maybeSingle();

  if (!existingEs) {
    const esAliases = mergeAliases([], incomingEsAliases, esTitle);
    const { error: esInsertError } = await admin.from("game_localizations").insert({
      game_id: gameId,
      locale: "es-ES",
      localized_title: esTitle,
      aliases: esAliases,
      synopsis: null,
      is_auto_translated: false,
    });
    if (esInsertError) {
      console.error("[catalog] Error insertando game_localizations (es-ES):", esInsertError.message);
    }
  } else {
    const currentTitle = (existingEs.localized_title as string) || esTitle;
    const currentAliases = (existingEs.aliases as string[] | null) ?? [];
    const mergedAliases = mergeAliases(currentAliases, incomingEsAliases, currentTitle);
    if (mergedAliases.length !== currentAliases.length) {
      const { error: esUpdateError } = await admin
        .from("game_localizations")
        .update({ aliases: mergedAliases })
        .eq("id", existingEs.id);
      if (esUpdateError) {
        console.error("[catalog] Error actualizando alias (es-ES):", esUpdateError.message);
      }
    }
  }

  for (const edition of input.editions) {
    if (edition.externalStoreId) {
      const { error: edError } = await admin.from("game_editions").upsert(
        {
          game_id: gameId,
          platform: edition.platform,
          edition_name: edition.editionName,
          external_store_id: edition.externalStoreId,
        },
        { onConflict: "platform,external_store_id" }
      );
      if (edError) {
        console.error("[catalog] Error haciendo upsert en game_editions:", edError.message);
      }
    } else {
      const { data: existingEdition } = await admin
        .from("game_editions")
        .select("id")
        .eq("game_id", gameId)
        .eq("platform", edition.platform)
        .eq("edition_name", edition.editionName)
        .maybeSingle();

      if (!existingEdition) {
        const { error: edInsertError } = await admin.from("game_editions").insert({
          game_id: gameId,
          platform: edition.platform,
          edition_name: edition.editionName,
          external_store_id: null,
        });
        if (edInsertError) {
          console.error("[catalog] Error insertando game_editions:", edInsertError.message);
        }
      }
    }
  }

  return gameId;
}

const GAME_SELECT_FIELDS =
  "id, igdb_id, slug, canonical_title, category, parent_game_id, cover_url, release_year, developer, game_localizations(locale, localized_title, aliases, synopsis, is_auto_translated), game_editions(id, platform, edition_name, external_store_id)";

function mapDbRowsToSearchItems(
  rows: DbGameRow[],
  locale: Locale,
  orderedIds?: string[]
): CatalogSearchItem[] {
  const rankMap = new Map<string, number>();
  orderedIds?.forEach((id, idx) => rankMap.set(id, idx));

  const sorted = orderedIds
    ? [...rows].sort((a, b) => (rankMap.get(a.id) ?? 999) - (rankMap.get(b.id) ?? 999))
    : rows;

  return sorted.map((row) => {
    const { displayTitle, aliases } = pickDisplayTitle(
      row.canonical_title,
      row.game_localizations ?? [],
      locale
    );
    return {
      id: row.id,
      slug: row.slug,
      canonicalTitle: row.canonical_title,
      displayTitle,
      aliases,
      category: row.category,
      coverUrl: row.cover_url,
      releaseYear: row.release_year,
      editionsCount: row.game_editions?.length ?? 0,
    };
  });
}

async function queryLocalCatalog(
  supabase: SupabaseClient,
  query: string,
  locale: Locale
): Promise<CatalogSearchItem[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  // 1) Ruta preferida: RPC SQL parametrizada (FTS spanish/english + pg_trgm en títulos y alias).
  const { data: rpcRows, error: rpcError } = await supabase.rpc(
    "search_games_catalog",
    {
      search_query: clean,
      max_results: 20,
    }
  );

  if (!rpcError && Array.isArray(rpcRows)) {
    const orderedIds = rpcRows
      .map((row) => (row as { game_id?: string }).game_id)
      .filter((id): id is string => Boolean(id));

    if (orderedIds.length === 0) return [];

    const { data: gamesRows, error: gamesError } = await supabase
      .from("games")
      .select(GAME_SELECT_FIELDS)
      .in("id", orderedIds);

    if (gamesError) {
      console.error("[catalog] Error cargando resultados RPC:", gamesError.message);
      return [];
    }

    return mapDbRowsToSearchItems(
      (gamesRows ?? []) as unknown as DbGameRow[],
      locale,
      orderedIds
    );
  }

  // 2) Fallback seguro sin concatenar filtros .or(...) de PostgREST (si la migración 0004 aún no se aplicó).
  if (rpcError) {
    console.warn("[catalog] RPC search_games_catalog no disponible, usando fallback seguro:", rpcError.code);
  }

  const pattern = `%${escapeLikePattern(clean)}%`;
  const [{ data: locMatches }, { data: canonicalMatches }] = await Promise.all([
    supabase
      .from("game_localizations")
      .select("game_id")
      .ilike("localized_title", pattern)
      .limit(20),
    supabase
      .from("games")
      .select("id")
      .ilike("canonical_title", pattern)
      .limit(20),
  ]);

  const idSet = new Set<string>();
  for (const row of locMatches ?? []) {
    if (row.game_id) idSet.add(row.game_id as string);
  }
  for (const row of canonicalMatches ?? []) {
    if (row.id) idSet.add(row.id as string);
  }

  const matchedIds = Array.from(idSet).slice(0, 20);
  if (matchedIds.length === 0) return [];

  const { data: rows, error: fallbackError } = await supabase
    .from("games")
    .select(GAME_SELECT_FIELDS)
    .in("id", matchedIds);

  if (fallbackError) {
    console.error("[catalog] Error en fallback local:", fallbackError.message);
    return [];
  }

  return mapDbRowsToSearchItems(
    (rows ?? []) as unknown as DbGameRow[],
    locale,
    matchedIds
  );
}

export async function searchCatalog(
  query: string,
  locale: Locale
): Promise<CatalogSearchResult> {
  const clean = query.trim();
  if (clean.length < 2) {
    return { items: [], igdbStatus: "skipped" };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { items: [], igdbStatus: "unconfigured" };
  }

  const localItems = await queryLocalCatalog(supabase, clean, locale);
  if (localItems.length >= 5) {
    return { items: localItems, igdbStatus: "skipped" };
  }

  if (!isIgdbConfigured()) {
    return { items: localItems, igdbStatus: "unconfigured" };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { items: localItems, igdbStatus: "unconfigured" };
  }

  try {
    const igdbGames = await searchIgdbGames(clean, 10);
    // Insertar juegos base/remakes antes de DLCs para resolver parent_game_id dentro del mismo lote.
    const orderedGames = [...igdbGames].sort((a, b) => {
      const rank = (cat: GameCategory) => (cat === "main" ? 0 : cat === "remake" ? 1 : 2);
      return rank(a.category) - rank(b.category);
    });

    const igdbToUuid = new Map<number, string>();
    for (const game of orderedGames) {
      const savedId = await upsertCanonicalGame(admin, game);
      if (savedId) {
        igdbToUuid.set(game.igdbId, savedId);
      }
    }

    // Segunda pasada de linaje por si el padre no estaba al insertar el hijo.
    for (const game of orderedGames) {
      if (!game.parentIgdbId) continue;
      const childUuid = igdbToUuid.get(game.igdbId);
      const parentUuid = igdbToUuid.get(game.parentIgdbId);
      if (childUuid && parentUuid) {
        await admin
          .from("games")
          .update({ parent_game_id: parentUuid })
          .eq("id", childUuid)
          .is("parent_game_id", null);
      }
    }

    const refreshedItems = await queryLocalCatalog(supabase, clean, locale);
    return { items: refreshedItems, igdbStatus: "ok" };
  } catch (err) {
    console.error("[catalog] Error consultando IGDB:", err);
    return { items: localItems, igdbStatus: "error" };
  }
}

export async function getGameDetailBySlug(
  slug: string,
  locale: Locale
): Promise<GameDetailView | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: row } = await supabase
    .from("games")
    .select(GAME_SELECT_FIELDS)
    .eq("slug", slug)
    .maybeSingle();

  if (!row) return null;
  const game = row as unknown as DbGameRow;
  const localizations = game.game_localizations ?? [];
  const { displayTitle, aliases } = pickDisplayTitle(
    game.canonical_title,
    localizations,
    locale
  );

  const esLoc = localizations.find((l) => l.locale === "es-ES");
  const enLoc = localizations.find((l) => l.locale === "en");

  let synopsis: string | null = null;
  let synopsisStatus: GameDetailView["synopsisStatus"] = "missing";

  if (locale === "en") {
    if (enLoc?.synopsis) {
      synopsis = enLoc.synopsis;
      synopsisStatus = "english";
    }
  } else {
    if (esLoc?.synopsis) {
      synopsis = esLoc.synopsis;
      synopsisStatus = esLoc.is_auto_translated ? "auto_translated" : "spanish";
    } else if (enLoc?.synopsis) {
      const admin = createAdminSupabaseClient();
      if (admin) {
        const result = await translationProvider.translateToSpanish(
          enLoc.synopsis
        );
        if (result.translated && result.text) {
          const { error: cacheError } = await admin
            .from("game_localizations")
            .upsert(
              {
                game_id: game.id,
                locale: "es-ES",
                localized_title: esLoc?.localized_title ?? game.canonical_title,
                aliases: esLoc?.aliases ?? [],
                synopsis: result.text,
                is_auto_translated: true,
              },
              { onConflict: "game_id,locale" }
            );
          if (cacheError) {
            console.error("[catalog] Error cacheando traducción es-ES:", cacheError.message);
          }
          synopsis = result.text;
          synopsisStatus = "auto_translated";
        } else {
          synopsis = enLoc.synopsis;
          synopsisStatus = "english_fallback";
        }
      } else {
        synopsis = enLoc.synopsis;
        synopsisStatus = "english_fallback";
      }
    }
  }

  let parentGame: GameLineageRef | null = null;
  if (game.parent_game_id) {
    const { data: parentRow } = await supabase
      .from("games")
      .select("id, slug, canonical_title, category")
      .eq("id", game.parent_game_id)
      .maybeSingle();
    if (parentRow) {
      parentGame = {
        id: parentRow.id as string,
        slug: parentRow.slug as string,
        canonicalTitle: parentRow.canonical_title as string,
        category: parentRow.category as GameCategory,
      };
    }
  }

  const { data: childrenRows } = await supabase
    .from("games")
    .select("id, slug, canonical_title, category")
    .eq("parent_game_id", game.id);

  const childGames: GameLineageRef[] = (childrenRows ?? []).map((child) => ({
    id: child.id as string,
    slug: child.slug as string,
    canonicalTitle: child.canonical_title as string,
    category: child.category as GameCategory,
  }));

  return {
    id: game.id,
    slug: game.slug,
    canonicalTitle: game.canonical_title,
    displayTitle,
    aliases,
    category: game.category,
    coverUrl: game.cover_url,
    releaseYear: game.release_year,
    developer: game.developer,
    synopsis,
    synopsisStatus,
    editions: (game.game_editions ?? []).map((ed) => ({
      id: ed.id,
      platform: ed.platform,
      editionName: ed.edition_name,
      externalStoreId: ed.external_store_id,
    })),
    parentGame,
    childGames,
  };
}
