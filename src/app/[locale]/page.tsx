import Link from "next/link";
import { getDictionary, isValidLocale, DEFAULT_LOCALE } from "@/lib/i18n";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  let userHandle: string | null = null;
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("handle")
        .eq("id", user.id)
        .maybeSingle();
      userHandle = profile?.handle ?? null;
    }
  }

  return (
    <div className="space-y-10 py-4">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
          {dict.app.tagline}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {dict.home.heroTitle}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-300">
          {dict.home.heroSubtitle}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          {userHandle ? (
            <Link
              href={`/${locale}/u/${userHandle}`}
              className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              {dict.home.ctaProfile}
            </Link>
          ) : (
            <Link
              href={`/${locale}/auth`}
              className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              {dict.home.ctaStart}
            </Link>
          )}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="text-base font-semibold text-emerald-400">
            {dict.home.pillar1Title}
          </h2>
          <p className="mt-2 text-sm text-slate-300">{dict.home.pillar1Desc}</p>
        </article>
        <article className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="text-base font-semibold text-emerald-400">
            {dict.home.pillar2Title}
          </h2>
          <p className="mt-2 text-sm text-slate-300">{dict.home.pillar2Desc}</p>
        </article>
        <article className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="text-base font-semibold text-emerald-400">
            {dict.home.pillar3Title}
          </h2>
          <p className="mt-2 text-sm text-slate-300">{dict.home.pillar3Desc}</p>
        </article>
      </section>
    </div>
  );
}
