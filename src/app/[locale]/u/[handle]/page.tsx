import Link from "next/link";
import { getDictionary, isValidLocale, DEFAULT_LOCALE } from "@/lib/i18n";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}) {
  const { locale: rawLocale, handle } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-300">
        {dict.auth.supabaseNotConfigured}
      </div>
    );
  }

  const { data: profile } = await supabase
    .from("profiles_public")
    .select("id, handle, display_name, bio, created_at")
    .eq("handle", handle.toLowerCase())
    .maybeSingle();

  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h1 className="text-xl font-bold text-white">{dict.profile.notFoundTitle}</h1>
        <p className="mt-2 text-sm text-slate-300">{dict.profile.notFoundDesc}</p>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwner = user?.id === profile.id;

  const formattedDate = new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-US", {
    year: "numeric",
    month: "short",
  }).format(new Date(profile.created_at));

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
            {dict.profile.publicTitle}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">
            {profile.display_name || `@${profile.handle}`}
          </h1>
          <p className="text-sm text-slate-400">
            @{profile.handle} &middot; {dict.profile.memberSince} {formattedDate}
          </p>
          <p className="mt-3 max-w-xl text-sm text-slate-200">
            {profile.bio || dict.profile.bioEmpty}
          </p>
        </div>

        {isOwner && (
          <Link
            href={`/${locale}/settings`}
            className="self-start rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:border-emerald-500 hover:text-white"
          >
            {dict.profile.editProfile}
          </Link>
        )}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
        <h2 className="text-lg font-semibold text-white">{dict.profile.top4Title}</h2>
        <p className="mt-2 text-sm text-slate-400">{dict.profile.top4Empty}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((slot) => (
            <div
              key={slot}
              className="flex aspect-[3/4] items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-950/60 text-xs text-slate-500"
            >
              #{slot}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
