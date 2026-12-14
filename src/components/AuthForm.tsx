"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isValidEmail, isValidHandle, normalizeHandle } from "@/modules/auth/validation";
import type { Dictionary, Locale } from "@/lib/i18n";

interface AuthFormProps {
  locale: Locale;
  dict: Dictionary;
}

export function AuthForm({ locale, dict }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [handle, setHandle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!isValidEmail(email) || password.length < 6) {
      setError(dict.auth.invalidInput);
      return;
    }

    if (mode === "signup" && !isValidHandle(handle)) {
      setError(dict.auth.handleHint);
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(dict.auth.supabaseNotConfigured);
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(dict.auth.signInError);
          return;
        }
        router.push(`/${locale}`);
        router.refresh();
      } else {
        const normalized = normalizeHandle(handle);

        // Comprobación previa del @handle para dar un error claro antes del registro.
        const { data: existingProfile } = await supabase
          .from("profiles_public")
          .select("id")
          .eq("handle", normalized)
          .maybeSingle();
        if (existingProfile) {
          setError(dict.auth.handleTaken);
          return;
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              handle: normalized,
              display_name: normalized,
              preferred_locale: locale,
            },
          },
        });
        if (signUpError) {
          const message = signUpError.message.toLowerCase();
          if (message.includes("already registered")) {
            setError(dict.auth.emailTaken);
          } else if (message.includes("database error")) {
            setError(dict.auth.handleTaken);
          } else {
            setError(dict.auth.signUpError);
          }
          return;
        }
        if (data.session) {
          router.push(`/${locale}/u/${normalized}`);
          router.refresh();
        } else {
          setMessage(dict.auth.checkEmail);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-md space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-white">{dict.auth.title}</h1>
        <p className="mt-1 text-sm text-slate-300">{dict.auth.subtitle}</p>
      </div>

      {mode === "signup" && (
        <div>
          <label htmlFor="handle" className="block text-sm font-medium text-slate-200">
            {dict.auth.handleLabel}
          </label>
          <input
            id="handle"
            type="text"
            required
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder={dict.auth.handlePlaceholder}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-400">{dict.auth.handleHint}</p>
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-slate-200">
          {dict.auth.emailLabel}
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={dict.auth.emailPlaceholder}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-slate-200">
          {dict.auth.passwordLabel}
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={dict.auth.passwordPlaceholder}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-800 bg-red-950/60 p-3 text-sm text-red-200">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-lg border border-emerald-800 bg-emerald-950/60 p-3 text-sm text-emerald-200">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
      >
        {mode === "signin" ? dict.auth.signInButton : dict.auth.signUpButton}
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setMessage(null);
          setMode(mode === "signin" ? "signup" : "signin");
        }}
        className="w-full text-center text-xs text-slate-300 underline hover:text-emerald-400"
      >
        {mode === "signin" ? dict.auth.switchToSignUp : dict.auth.switchToSignIn}
      </button>
    </form>
  );
}
