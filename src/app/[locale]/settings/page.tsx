import { redirect } from "next/navigation";
import { getDictionary, isValidLocale, DEFAULT_LOCALE } from "@/lib/i18n";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/SettingsForm";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, bio, steam_id, preferred_locale")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="py-4">
      <SettingsForm
        locale={locale}
        dict={dict}
        initialProfile={{
          display_name: profile?.display_name ?? "",
          bio: profile?.bio ?? "",
          steam_id: profile?.steam_id ?? null,
          preferred_locale: profile?.preferred_locale === "en" ? "en" : "es",
        }}
      />
    </div>
  );
}
