import Image from "next/image";
import Link from "next/link";
import { getDictionary, isValidLocale, DEFAULT_LOCALE } from "@/lib/i18n";
import { getGameDetailBySlug } from "@/modules/catalog/service";

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  const game = await getGameDetailBySlug(slug, locale);

  if (!game) {
    return (
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
        <h1 className="text-xl font-bold text-white">{dict.game.notFoundTitle}</h1>
        <p className="text-sm text-slate-300">{dict.game.notFoundDesc}</p>
        <Link
          href={`/${locale}/search`}
          className="inline-block text-sm text-emerald-400 underline hover:text-emerald-300"
        >
          {dict.game.backToSearch}
        </Link>
      </div>
    );
  }

  const categoryLabels = {
    main: dict.search.categoryMain,
    remake: dict.search.categoryRemake,
    dlc: dict.search.categoryDlc,
  };

  return (
    <div className="space-y-6">
      <Link
        href={`/${locale}/search`}
        className="inline-block text-xs text-slate-400 hover:text-emerald-400"
      >
        &larr; {dict.game.backToSearch}
      </Link>

      <section className="flex flex-col gap-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:flex-row">
        <div className="relative h-56 w-40 shrink-0 overflow-hidden rounded-xl bg-slate-950">
          {game.coverUrl ? (
            <Image
              src={game.coverUrl}
              alt={game.displayTitle}
              fill
              sizes="160px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-slate-600">
              N/A
            </div>
          )}
        </div>

        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
              {categoryLabels[game.category]}
            </span>
            {game.releaseYear && (
              <span className="text-xs text-slate-400">
                {dict.game.yearLabel}: {game.releaseYear}
              </span>
            )}
            <span className="text-xs text-slate-400">
              {dict.game.developerLabel}: {game.developer ?? dict.game.unknown}
            </span>
          </div>

          <h1 className="text-3xl font-bold text-white">{game.displayTitle}</h1>

          {game.aliases.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-400">
                {dict.game.aliasesTitle}:
              </p>
              <p className="text-sm text-slate-200">{game.aliases.join(" · ")}</p>
            </div>
          )}

          <div className="pt-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              {dict.game.synopsisTitle}
            </h2>
            {game.synopsisStatus === "auto_translated" && (
              <p className="mt-1 text-xs text-emerald-400">
                {dict.game.autoTranslatedBadge}
              </p>
            )}
            {game.synopsisStatus === "english_fallback" && (
              <p className="mt-1 text-xs text-amber-300">
                {dict.game.fallbackEnglishBadge}
              </p>
            )}
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {game.synopsis ?? dict.game.synopsisMissing}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
        <h2 className="text-base font-semibold text-white">
          {dict.game.editionsTitle}
        </h2>
        {game.editions.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">{dict.game.noEditions}</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {game.editions.map((ed) => (
              <li
                key={ed.id}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200"
              >
                <span className="font-semibold uppercase text-emerald-400">
                  {ed.platform}
                </span>{" "}
                &middot; {ed.editionName}
              </li>
            ))}
          </ul>
        )}
      </section>

      {(game.parentGame || game.childGames.length > 0) && (
        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          {game.parentGame && (
            <div>
              <h2 className="text-sm font-semibold text-slate-300">
                {dict.game.lineageParent}
              </h2>
              <Link
                href={`/${locale}/games/${game.parentGame.slug}`}
                className="mt-1 inline-block text-sm text-emerald-400 underline hover:text-emerald-300"
              >
                {game.parentGame.canonicalTitle}
              </Link>
            </div>
          )}
          {game.childGames.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-300">
                {dict.game.lineageChildren}
              </h2>
              <ul className="mt-1 flex flex-wrap gap-3">
                {game.childGames.map((child) => (
                  <li key={child.id}>
                    <Link
                      href={`/${locale}/games/${child.slug}`}
                      className="text-sm text-emerald-400 underline hover:text-emerald-300"
                    >
                      {child.canonicalTitle}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
