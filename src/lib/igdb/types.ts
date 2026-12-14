export type GameCategory = "main" | "remake" | "dlc";

export type PlatformCode =
  | "steam"
  | "ps5"
  | "ps4"
  | "xbox_series"
  | "xbox_one"
  | "other";

export interface IgdbAlternativeName {
  name?: string;
  comment?: string;
}

export interface IgdbPlatform {
  id: number;
  name?: string;
  abbreviation?: string;
}

export interface IgdbExternalGame {
  category?: number;
  uid?: string;
}

export interface IgdbInvolvedCompany {
  developer?: boolean;
  company?: {
    name?: string;
  };
}

export interface IgdbRawGame {
  id: number;
  name: string;
  slug?: string;
  summary?: string;
  category?: number;
  first_release_date?: number;
  parent_game?: number;
  cover?: {
    url?: string;
  };
  platforms?: IgdbPlatform[];
  involved_companies?: IgdbInvolvedCompany[];
  alternative_names?: IgdbAlternativeName[];
  external_games?: IgdbExternalGame[];
}

export interface CanonicalEditionInput {
  platform: PlatformCode;
  editionName: string;
  externalStoreId: string | null;
}

export interface CanonicalGameInput {
  igdbId: number;
  slug: string;
  canonicalTitle: string;
  category: GameCategory;
  parentIgdbId: number | null;
  coverUrl: string | null;
  releaseYear: number | null;
  developer: string | null;
  englishSynopsis: string | null;
  spanishTitles: {
    esES: string | null;
    es419: string | null;
    aliases: string[];
  };
  editions: CanonicalEditionInput[];
}
