import type {
  CanonicalEditionInput,
  CanonicalGameInput,
  GameCategory,
  IgdbRawGame,
  PlatformCode,
} from "./types";

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: CachedToken | null = null;

export function isIgdbConfigured(): boolean {
  const clientId = process.env.TWITCH_CLIENT_ID?.trim();
  const clientSecret = process.env.TWITCH_CLIENT_SECRET?.trim();
  return Boolean(clientId && clientSecret);
}

async function getTwitchAccessToken(): Promise<string> {
  if (typeof window !== "undefined") {
    throw new Error("IGDB client can only run on the server.");
  }

  const clientId = process.env.TWITCH_CLIENT_ID?.trim();
  const clientSecret = process.env.TWITCH_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("TWITCH_CLIENT_ID or TWITCH_CLIENT_SECRET is not configured.");
  }

  if (cachedToken && Date.now() < cachedToken.expiresAtMs - 60_000) {
    return cachedToken.accessToken;
  }

  const tokenUrl = new URL("https://id.twitch.tv/oauth2/token");
  tokenUrl.searchParams.set("client_id", clientId);
  tokenUrl.searchParams.set("client_secret", clientSecret);
  tokenUrl.searchParams.set("grant_type", "client_credentials");

  const response = await fetch(tokenUrl.toString(), {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Twitch OAuth failed with status ${response.status}`);
  }

  const data = (await response.json()) as {
    access_token: string;
    expires_in: number;
  };

  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + data.expires_in * 1000,
  };

  return cachedToken.accessToken;
}

function mapCategory(igdbCategory?: number): GameCategory {
  if (igdbCategory === 8) return "remake";
  if (igdbCategory === 1 || igdbCategory === 2 || igdbCategory === 4) return "dlc";
  return "main";
}

function normalizeCoverUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const httpsUrl = rawUrl.startsWith("//") ? `https:${rawUrl}` : rawUrl;
  return httpsUrl.replace("/t_thumb/", "/t_cover_big/");
}

function mapPlatformCode(igdbPlatformId: number): PlatformCode {
  // IGDB platform IDs: 6=PC, 167=PS5, 48=PS4, 169=Xbox Series, 49=Xbox One
  switch (igdbPlatformId) {
    case 6:
      return "steam";
    case 167:
      return "ps5";
    case 48:
      return "ps4";
    case 169:
      return "xbox_series";
    case 49:
      return "xbox_one";
    default:
      return "other";
  }
}

function extractEditions(raw: IgdbRawGame): CanonicalEditionInput[] {
  const editions: CanonicalEditionInput[] = [];
  const seen = new Set<string>();

  const steamExternal = raw.external_games?.find(
    (ext) => ext.category === 1 && ext.uid
  );

  for (const platform of raw.platforms ?? []) {
    const code = mapPlatformCode(platform.id);
    if (code === "other") continue;

    const externalStoreId =
      code === "steam" && steamExternal?.uid ? steamExternal.uid : null;
    const key = `${code}:${externalStoreId ?? platform.name ?? code}`;
    if (seen.has(key)) continue;
    seen.add(key);

    editions.push({
      platform: code,
      editionName: platform.name ?? code.toUpperCase(),
      externalStoreId,
    });
  }

  if (steamExternal?.uid && !editions.some((e) => e.platform === "steam")) {
    editions.push({
      platform: "steam",
      editionName: "PC (Steam)",
      externalStoreId: steamExternal.uid,
    });
  }

  return editions;
}

function extractAliases(raw: IgdbRawGame): {
  esES: string | null;
  es419: string | null;
  aliases: string[];
} {
  let esES: string | null = null;
  let es419: string | null = null;
  const aliases = new Set<string>();

  for (const alt of raw.alternative_names ?? []) {
    const name = alt.name?.trim();
    if (!name) continue;
    const comment = (alt.comment ?? "").toLowerCase();

    if (comment.includes("spain") || comment.includes("españa")) {
      esES = esES ?? name;
    } else if (
      comment.includes("latin") ||
      comment.includes("latam") ||
      comment.includes("mexico") ||
      comment.includes("argentina")
    ) {
      es419 = es419 ?? name;
    }

    if (name.toLowerCase() !== raw.name.toLowerCase()) {
      aliases.add(name);
    }
  }

  return {
    esES,
    es419,
    aliases: Array.from(aliases),
  };
}

export function mapIgdbGameToCanonical(raw: IgdbRawGame): CanonicalGameInput {
  const developer =
    raw.involved_companies?.find((ic) => ic.developer && ic.company?.name)
      ?.company?.name ?? null;

  const releaseYear = raw.first_release_date
    ? new Date(raw.first_release_date * 1000).getUTCFullYear()
    : null;

  const slug =
    raw.slug?.trim() ||
    `${raw.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${raw.id}`;

  return {
    igdbId: raw.id,
    slug,
    canonicalTitle: raw.name,
    category: mapCategory(raw.category),
    parentIgdbId: raw.parent_game ?? null,
    coverUrl: normalizeCoverUrl(raw.cover?.url),
    releaseYear,
    developer,
    englishSynopsis: raw.summary?.trim() || null,
    spanishTitles: extractAliases(raw),
    editions: extractEditions(raw),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue: string | null, attempt: number): number {
  const defaultDelay = Math.min(250 * 2 ** attempt, 2000);
  if (!headerValue) return defaultDelay;

  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.max(Math.round(seconds * 1000), 100), 2000);
  }
  return defaultDelay;
}

function sanitizeApicalypseSearch(query: string): string {
  return query
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/;/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\s+/g, " ")
    .trim();
}

async function queryIgdbGames(apicalypseBody: string): Promise<IgdbRawGame[]> {
  if (typeof window !== "undefined") {
    throw new Error("IGDB client can only run on the server.");
  }

  const clientId = process.env.TWITCH_CLIENT_ID?.trim();
  if (!clientId) {
    throw new Error("TWITCH_CLIENT_ID is not configured.");
  }

  const maxAttempts = 3;
  let tokenRefreshed = false;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const token = await getTwitchAccessToken();
    const response = await fetch("https://api.igdb.com/v4/games", {
      method: "POST",
      headers: {
        "Client-ID": clientId,
        Authorization: `Bearer ${token}`,
        "Content-Type": "text/plain",
      },
      body: apicalypseBody,
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });

    if (response.status === 401 && !tokenRefreshed) {
      cachedToken = null;
      tokenRefreshed = true;
      continue;
    }

    if (response.status === 429 && attempt < maxAttempts - 1) {
      const waitMs = parseRetryAfterMs(response.headers.get("retry-after"), attempt);
      await sleep(waitMs);
      continue;
    }

    if (!response.ok) {
      throw new Error(`IGDB /games failed with status ${response.status}`);
    }

    return (await response.json()) as IgdbRawGame[];
  }

  throw new Error("IGDB /games failed after retry attempts");
}

const GAME_FIELDS =
  "fields id,name,slug,summary,category,first_release_date,parent_game,cover.url,platforms.id,platforms.name,involved_companies.developer,involved_companies.company.name,alternative_names.name,alternative_names.comment,external_games.category,external_games.uid;";

export async function searchIgdbGames(
  query: string,
  limit = 10
): Promise<CanonicalGameInput[]> {
  const sanitized = sanitizeApicalypseSearch(query);
  if (sanitized.length < 2) return [];

  const body = `${GAME_FIELDS} search "${sanitized}"; limit ${Math.min(Math.max(limit, 1), 20)};`;
  const rawGames = await queryIgdbGames(body);
  return rawGames.map(mapIgdbGameToCanonical);
}
