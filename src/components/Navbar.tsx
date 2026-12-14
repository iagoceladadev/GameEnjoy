"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Dictionary, Locale } from "@/lib/i18n";

interface NavbarProps {
  locale: Locale;
  dict: Dictionary;
  userHandle: string | null;
}

export function Navbar({ locale, dict, userHandle }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const otherLocale: Locale = locale === "es" ? "en" : "es";

  const switchedPath = pathname.replace(
    new RegExp(`^/${locale}(?=/|$)`),
    `/${otherLocale}`
  );

  async function handleSignOut() {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push(`/${locale}`);
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0b0f17]/95 backdrop-blur">
      <nav
        aria-label={dict.nav.primaryNav}
        className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3"
      >
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-400"
        >
          <span>Gamenjoy</span>
        </Link>

        <div className="flex items-center gap-3 text-sm">
          <Link
            href={`/${locale}/search`}
            className="text-slate-200 hover:text-emerald-400"
          >
            {dict.nav.search}
          </Link>

          <Link
            href={switchedPath || `/${otherLocale}`}
            className="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-emerald-500 hover:text-white"
            aria-label={dict.nav.language}
          >
            {otherLocale.toUpperCase()}
          </Link>

          {userHandle ? (
            <>
              <Link
                href={`/${locale}/u/${userHandle}`}
                className="text-slate-200 hover:text-emerald-400"
              >
                {dict.nav.profile}
              </Link>
              <Link
                href={`/${locale}/settings`}
                className="text-slate-300 hover:text-emerald-400"
              >
                {dict.nav.settings}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-md bg-slate-800 px-3 py-1.5 text-slate-200 hover:bg-slate-700"
              >
                {dict.nav.logout}
              </button>
            </>
          ) : (
            <Link
              href={`/${locale}/auth`}
              className="rounded-md bg-emerald-500 px-3 py-1.5 font-medium text-slate-950 hover:bg-emerald-400"
            >
              {dict.nav.login}
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
