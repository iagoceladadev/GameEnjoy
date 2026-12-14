"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { validateProfileUpdate, type ProfileValidationError } from "@/modules/auth/validation";
import type { Dictionary, Locale } from "@/lib/i18n";

interface SettingsFormProps {
  locale: Locale;
  dict: Dictionary;
  initialProfile: {
    display_name: string;
    bio: string;
    steam_id: string | null;
    preferred_locale: "es" | "en";
  };
}

export function SettingsForm({
  locale,
  dict,
  initialProfile,
}: SettingsFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialProfile.display_name);
  const [bio, setBio] = useState(initialProfile.bio);
  const [steamId, setSteamId] = useState(initialProfile.steam_id ?? "");
  const [preferredLocale, setPreferredLocale] = useState<"es" | "en">(
    initialProfile.preferred_locale
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);
  const expectedWord = locale === "es" ? "ELIMINAR" : "DELETE";

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const validation = validateProfileUpdate({
      displayName,
      bio,
      steamId,
      preferredLocale,
    });
    if (!validation.ok) {
      setErrorMessage(dict.validation[validation.error]);
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          bio,
          steamId,
          preferredLocale,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        const errorCode = payload?.error;
        if (
          errorCode === "displayNameTooLong" ||
          errorCode === "bioTooLong" ||
          errorCode === "invalidSteamId"
        ) {
          setErrorMessage(dict.validation[errorCode as ProfileValidationError]);
        } else if (errorCode === "supabase_not_configured") {
          setErrorMessage(dict.auth.supabaseNotConfigured);
        } else {
          setErrorMessage(dict.settings.saveError);
        }
        return;
      }

      setStatusMessage(dict.settings.savedMessage);
      if (validation.data.preferred_locale !== locale) {
        router.push(`/${validation.data.preferred_locale}/settings`);
      } else {
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (confirmDelete.trim().toUpperCase() !== expectedWord) {
      return;
    }
    setErrorMessage(null);
    setDeleting(true);
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: confirmDelete.trim() }),
      });

      if (!response.ok) {
        setErrorMessage(dict.settings.deleteError);
        return;
      }

      router.push(`/${locale}`);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
      >
        <div>
          <h1 className="text-2xl font-bold text-white">{dict.settings.title}</h1>
          <p className="mt-1 text-sm text-slate-300">{dict.settings.subtitle}</p>
        </div>

        <div>
          <label htmlFor="displayName" className="block text-sm font-medium text-slate-200">
            {dict.settings.displayNameLabel}
          </label>
          <input
            id="displayName"
            type="text"
            maxLength={50}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="bio" className="block text-sm font-medium text-slate-200">
            {dict.settings.bioLabel}
          </label>
          <textarea
            id="bio"
            rows={3}
            maxLength={280}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="preferredLocale" className="block text-sm font-medium text-slate-200">
            {dict.settings.localeLabel}
          </label>
          <select
            id="preferredLocale"
            value={preferredLocale}
            onChange={(e) => setPreferredLocale(e.target.value === "en" ? "en" : "es")}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
        </div>

        <div>
          <label htmlFor="steamId" className="block text-sm font-medium text-slate-200">
            {dict.settings.steamIdLabel}
          </label>
          <input
            id="steamId"
            type="text"
            value={steamId}
            onChange={(e) => setSteamId(e.target.value)}
            placeholder="76561198000000000"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-400">{dict.settings.steamIdHint}</p>
        </div>

        {errorMessage && (
          <p role="alert" className="rounded-lg border border-red-800 bg-red-950/60 p-3 text-sm text-red-200">
            {errorMessage}
          </p>
        )}
        {statusMessage && (
          <p className="rounded-lg border border-emerald-800 bg-emerald-950/60 p-3 text-sm text-emerald-200">
            {statusMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          {dict.settings.saveButton}
        </button>
      </form>

      <section className="space-y-3 rounded-2xl border border-red-900/70 bg-red-950/20 p-6">
        <h2 className="text-lg font-semibold text-red-300">
          {dict.settings.dangerZoneTitle}
        </h2>
        <p className="text-sm text-slate-300">{dict.settings.dangerZoneDesc}</p>
        <div>
          <label htmlFor="confirmDelete" className="block text-xs font-medium text-slate-300">
            {dict.settings.deleteConfirmLabel}
          </label>
          <input
            id="confirmDelete"
            type="text"
            value={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.value)}
            placeholder={expectedWord}
            className="mt-1 w-full rounded-lg border border-red-900/70 bg-slate-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
          />
        </div>
        <button
          type="button"
          disabled={deleting || confirmDelete.trim().toUpperCase() !== expectedWord}
          onClick={handleDeleteAccount}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-40"
        >
          {dict.settings.deleteButton}
        </button>
      </section>
    </div>
  );
}
