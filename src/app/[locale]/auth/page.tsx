import { getDictionary, isValidLocale, DEFAULT_LOCALE } from "@/lib/i18n";
import { AuthForm } from "@/components/AuthForm";

export default async function AuthPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const dict = getDictionary(locale);

  return (
    <div className="py-6">
      <AuthForm locale={locale} dict={dict} />
    </div>
  );
}
