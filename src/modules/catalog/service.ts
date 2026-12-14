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

export async function upsertCanonicalGame(
  admin: SupabaseClient,
  input: CanonicalGameInput
): Promise<string | null> {
  let parentGameId: string | null = null;
  if (input.parentIgdbId) {
    const { data: parentRow } = await admin
      .from("games")
      .select("id")
      .eq("igdb_id", input.parentIgdbId)
      .maybeSingle();
    parentGameId = parentRow?.id ?? null;
  }

  const { data: gameRow, error: gameError } = await admin
    .from("games")
    .upsert(
      {
        igdb_id: input.igdbId,
        slug: input.slug,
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
    return null;
  }

  const gameId = gameRow.id as string;

  await admin.from("game_localizations").upsert(
    {
      game_id: gameId,
      locale: "en",
      localized_title: input.canonicalTitle,
      aliases: input.spanishTitles.aliases,
      synopsis: input.englishSynopsis,
      is_auto_translated: false,
    },
    { onConflict: "game_id,locale" }
  );

  const esTitle = input.spanishTitles.esES ?? input.canonicalTitle;
  const esAliases = Array.from(
    new Set(
      [
        input.spanishTitles.es419,
        ...input.spanishTitles.aliases,
      ].filter((v): v is string => Boolean(v && v !== esTitle))
    )
  );

  const { data: existingEs } = await admin
    .from("game_localizations")
    .select("id, synopsis")
    .eq("game_id", gameId)
    .eq("locale", "es-ES")
    .maybeSingle();

  if (!existingEs) {
    await admin.from("game_localizations").insert({
      game_id: gameId,
      locale: "es-ES",
      localized_title: esTitle,
      aliases: esAliases,
      synopsis: null,
      is_auto_translated: false,
    });
  }

  for (const edition of input.editions) {
    if (edition.externalStoreId) {
      await admin.from("game_editions").upsert(
        {
          game_id: gameId,
          platform: edition.platform,
          edition_name: edition.editionName,
          external_store_id: edition.externalStoreId,
        },
        { onConflict: "platform,external_store_id" }
      );
    } else {
      const { data: existingEdition } = await admin
        .from("game_editions")
        .select("id")
        .eq("game_id", gameId)
        .eq("platform", edition.platform)
        .eq("edition_name", edition.editionName)
        .maybeSingle();

      if (!existingEdition) {
        await admin.from("game_editions").insert({
          game_id: gameId,
          platform: edition.platform,
          edition_name: edition.editionName,
          external_store_id: null,
        });
      }
    }
  }

  return gameId;
}

async function queryLocalCatalog(
  supabase: SupabaseClient,
  query: string,
  locale: Locale
): Promise<CatalogSearchItem[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const { data: locMatches } = await supabase
    .from("game_localizations")
    .select("game_id")
    .or(`localized_title.ilike.%${clean}%,aliases.cs.{${clean}}`)
    .limit(20);

  const matchedIds = Array.from(
    new Set((locMatches ?? []).map((row) => row.game_id as string))
  );

  let gamesQuery = supabase
    .from("games")
    .select(
      "id, igdb_id, slug, canonical_title, category, parent_game_id, cover_url, release_year, developer, game_localizations(locale, localized_title, aliases, synopsis, is_auto_translated), game_editions(id, platform, edition_name, external_store_id)"
    )
    .limit(20);

  if (matchedIds.length > 0) {
    gamesQuery = gamesQuery.or(
      `id.in.(${matchedIds.join(",")}),canonical_title.ilike.%${clean}%`
    );
  } else {
    gamesQuery = gamesQuery.ilike("canonical_title", `%${clean}%`);
  }

  const { data: rows } = await gamesQuery;
  const typedRows = (rows ?? []) as unknown as DbGameRow[];

  return typedRows.map((row) => {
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
    for (const game of igdbGames) {
      await upsertCanonicalGame(admin, game);
    }
    const refreshedItems = await queryLocalCatalog(supabase, clean, locale);
    return { items: refreshedItems, igdbStatus: "ok" };
  } catch {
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
    .select(
      "id, igdb_id, slug, canonical_title, category, parent_game_id, cover_url, release_year, developer, game_localizations(locale, localized_title, aliases, synopsis, is_auto_translated), game_editions(id, platform, edition_name, external_store_id)"
    )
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
      synopsisStatus = "spanish";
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
          await admin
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
