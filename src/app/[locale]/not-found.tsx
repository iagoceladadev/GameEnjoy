"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getDictionary, isValidLocale, DEFAULT_LOCALE } from "@/lib/i18n";

export default function LocaleNotFound() {
  const pathname = usePathname();
  const segment = pathname.split("/")[1] ?? "";
  const locale = isValidLocale(segment) ? segment : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  // Next.js sustituye el <html> del layout por su shell de error en respuestas 404;
  // se restaura el idioma en el documento tras la hidratación.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <section className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center">
      <p className="text-5xl font-bold text-emerald-400">404</p>
      <h1 className="mt-3 text-2xl font-bold text-white">
        {dict.notFound.notFoundTitle}
      </h1>
      <p className="mt-2 text-sm text-slate-300">
        {dict.notFound.notFoundDesc}
      </p>
      <Link
        href={`/${locale}`}
        className="mt-6 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
      >
        {dict.notFound.backHome}
      </Link>
    </section>
  );
}
