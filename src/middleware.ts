import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { DEFAULT_LOCALE, isValidLocale, type Locale } from "@/lib/i18n";

function withLocaleHeader(request: NextRequest, locale: Locale): Headers {
  const headers = new Headers(request.headers);
  headers.set("x-gamenjoy-locale", locale);
  return headers;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = `/${DEFAULT_LOCALE}`;
    return NextResponse.redirect(url);
  }

  const firstSegment = pathname.split("/")[1] ?? "";
  const isAssetOrApi =
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    /\.[a-zA-Z0-9]+$/.test(pathname);

  if (!isAssetOrApi && !isValidLocale(firstSegment)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${DEFAULT_LOCALE}${pathname}`;
    return NextResponse.redirect(url);
  }

  const locale: Locale = isValidLocale(firstSegment)
    ? firstSegment
    : DEFAULT_LOCALE;

  const buildResponse = () => {
    const next = NextResponse.next({
      request: { headers: withLocaleHeader(request, locale) },
    });
    next.headers.set("Content-Language", locale);
    return next;
  };

  const config = getSupabasePublicConfig();
  if (!config) {
    return buildResponse();
  }

  let response = buildResponse();

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = buildResponse();
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refresca la sesión y persiste las cookies actualizadas en la respuesta.
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|icon.svg).*)",
  ],
};
