import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isValidLocale, SUPPORTED_LOCALES } from "@/lib/i18n";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : "es";
  const dict = getDictionary(locale);

  return {
    title: `${dict.app.name} — ${dict.app.tagline}`,
    description: dict.app.description,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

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
    <div className="flex min-h-screen flex-col">
      <Navbar locale={locale} dict={dict} userHandle={userHandle} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        {children}
      </main>
      <footer className="border-t border-slate-800 py-5 text-center text-xs text-slate-400">
        <p>
          {dict.app.name} &middot; {dict.home.attribution}{" "}
          <a
            href="https://www.igdb.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400 underline hover:text-emerald-300"
          >
            IGDB.com
          </a>
        </p>
      </footer>
    </div>
  );
}
