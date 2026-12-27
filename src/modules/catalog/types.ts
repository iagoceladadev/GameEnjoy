import type { GameCategory, PlatformCode } from "@/lib/igdb/types";

export interface CatalogSearchItem {
  id: string;
  slug: string;
  canonicalTitle: string;
  displayTitle: string;
  aliases: string[];
  category: GameCategory;
  coverUrl: string | null;
  releaseYear: number | null;
  editionsCount: number;
}

export interface CatalogSearchResult {
  items: CatalogSearchItem[];
  igdbStatus: "ok" | "unconfigured" | "error" | "skipped";
}

export interface GameEditionView {
  id: string;
  platform: PlatformCode;
  editionName: string;
  externalStoreId: string | null;
}

export interface GameLineageRef {
  id: string;
  slug: string;
  canonicalTitle: string;
  category: GameCategory;
}

export interface GameDetailView {
  id: string;
  slug: string;
  canonicalTitle: string;
  displayTitle: string;
  aliases: string[];
  category: GameCategory;
  coverUrl: string | null;
  releaseYear: number | null;
  developer: string | null;
  synopsis: string | null;
  synopsisStatus:
    | "spanish"
    | "english"
    | "auto_translated"
    | "english_fallback"
    | "missing";
  editions: GameEditionView[];
  parentGame: GameLineageRef | null;
  childGames: GameLineageRef[];
}
