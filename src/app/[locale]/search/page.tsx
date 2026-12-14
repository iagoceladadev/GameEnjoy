import Image from "next/image";
import Link from "next/link";
import { getDictionary, isValidLocale, DEFAULT_LOCALE } from "@/lib/i18n";
import { searchCatalog } from "@/modules/catalog/service";

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  const { q = "" } = await searchParams;
  const query = q.trim();
  const result =
    query.length >= 2
      ? await searchCatalog(query, locale)
      : { items: [], igdbStatus: "skipped" as const };

  const categoryLabels = {
    main: dict.search.categoryMain,
    remake: dict.search.categoryRemake,
    dlc: dict.search.categoryDlc,
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h1 className="text-2xl font-bold text-white">{dict.search.title}</h1>
        <p className="mt-1 text-sm text-slate-300">{dict.search.subtitle}</p>

        <form method="GET" className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="search"
            name="q"
            defaultValue={query}
            minLength={2}
            placeholder={dict.search.placeholder}
            aria-label={dict.search.title}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            {dict.search.button}
          </button>
        </form>
      </section>

      {result.igdbStatus === "unconfigured" && (
        <p className="rounded-xl border border-amber-800/70 bg-amber-950/40 p-3 text-xs text-amber-200">
          {dict.search.igdbUnavailable}
        </p>
      )}
      {result.igdbStatus === "error" && (
        <p className="rounded-xl border border-red-800/70 bg-red-950/40 p-3 text-xs text-red-200">
          {dict.search.igdbError}
        </p>
      )}

      {query.length < 2 ? (
        <p className="text-sm text-slate-400">{dict.search.emptyPrompt}</p>
      ) : result.items.length === 0 ? (
        <p className="text-sm text-slate-400">{dict.search.noResults}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {result.items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/${locale}/games/${item.slug}`}
                className="flex gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 transition hover:border-emerald-500/70"
              >
                <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-950">
                  {item.coverUrl ? (
                    <Image
                      src={item.coverUrl}
                      alt={item.displayTitle}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-slate-600">
                      N/A
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      {categoryLabels[item.category]}
                    </span>
                    {item.releaseYear && (
                      <span className="text-xs text-slate-400">
                        {item.releaseYear}
                      </span>
                    )}
                  </div>

                  <h2 className="truncate text-base font-semibold text-white">
                    {item.displayTitle}
                  </h2>

                  {item.aliases.length > 0 && (
                    <p className="truncate text-xs text-slate-400">
                      {dict.search.aliasesLabel}: {item.aliases.slice(0, 2).join(" · ")}
                    </p>
                  )}

                  <p className="text-xs text-slate-400">
                    {item.editionsCount} {dict.search.editionsCount}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
