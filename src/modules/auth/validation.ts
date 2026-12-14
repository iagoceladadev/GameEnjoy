export const HANDLE_REGEX = /^[a-z0-9_]{3,24}$/;
export const STEAM_ID64_REGEX = /^[0-9]{17}$/;

export type ProfileValidationError =
  | "displayNameTooLong"
  | "bioTooLong"
  | "invalidSteamId";

export type ProfileUpdateData = {
  display_name: string;
  bio: string;
  steam_id: string | null;
  preferred_locale: "es" | "en";
};

export type ProfileValidationResult =
  | { ok: true; data: ProfileUpdateData }
  | { ok: false; error: ProfileValidationError };

export function normalizeHandle(input: string): string {
  return input.trim().toLowerCase();
}

export function isValidHandle(handle: string): boolean {
  return HANDLE_REGEX.test(normalizeHandle(handle));
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length >= 5 && trimmed.includes("@") && trimmed.includes(".");
}

export function isValidSteamId(steamId: string): boolean {
  const trimmed = steamId.trim();
  return trimmed === "" || STEAM_ID64_REGEX.test(trimmed);
}

export function validateProfileUpdate(input: {
  displayName: string;
  bio: string;
  steamId: string;
  preferredLocale: string;
}): ProfileValidationResult {
  const displayName = input.displayName.trim();
  const bio = input.bio.trim();
  const steamId = input.steamId.trim();
  const locale = input.preferredLocale === "en" ? "en" : "es";

  if (displayName.length > 50) {
    return { ok: false, error: "displayNameTooLong" };
  }
  if (bio.length > 280) {
    return { ok: false, error: "bioTooLong" };
  }
  if (!isValidSteamId(steamId)) {
    return { ok: false, error: "invalidSteamId" };
  }

  return {
    ok: true,
    data: {
      display_name: displayName,
      bio,
      steam_id: steamId === "" ? null : steamId,
      preferred_locale: locale,
    },
  };
}
