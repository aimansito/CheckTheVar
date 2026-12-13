import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  GUEST_COOKIE,
  GUEST_PATHS,
  GUEST_TOKEN_RE,
  guestCookieOptions,
  newGuestToken,
} from "@/lib/game/guest-cookie";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_PARAM, isLocale, localePath, splitLocale, type Locale } from "@/lib/i18n/config";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

/** Rutas que no llevan idioma: panel, API, enlaces de auth y ficheros de metadatos. */
const NO_LOCALE = /^\/(admin|api|auth|_vercel|robots\.txt|sitemap\.xml|manifest\.webmanifest|icon|apple-icon|favicon)(\/|$|\.)/;
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * 1) Idioma: el español va sin prefijo (por dentro se reescribe a /es/...); /en y /pt, con él.
 *    Quien eligió inglés o portugués y entra a una URL sin prefijo va a la de su idioma.
 * 2) Da cookie de invitado en las rutas de juego ANTES de que lleguen peticiones en paralelo
 *    (si no, dos `start` simultáneos crearían dos invitados distintos).
 * 3) Refresca la sesión de Supabase (renueva el token y reescribe cookies).
 * 4) Corta el acceso a /admin a quien no sea admin. El resto de permisos los deciden las
 *    rutas y la BD (RLS).
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const localized = !NO_LOCALE.test(pathname);

  let lang: Locale = DEFAULT_LOCALE;
  let rewriteTo: string | null = null;
  let setLang: Locale | null = null;

  if (localized) {
    // /es/... es la versión interna del español: la URL pública va sin prefijo.
    // Excepción: las imágenes al compartir. Next escribe su dirección con la ruta interna
    // (/es/.../opengraph-image) y hay redes (WhatsApp…) que no siguen redirecciones de imágenes.
    if (pathname.startsWith("/es/") && /\/(opengraph|twitter)-image/.test(pathname)) {
      return NextResponse.next();
    }
    if (pathname === "/es" || pathname.startsWith("/es/")) {
      const url = request.nextUrl.clone();
      url.pathname = pathname.slice(3) || "/";
      return NextResponse.redirect(url, 308);
    }
    const split = splitLocale(pathname);
    lang = split.lang;

    // Selector de idioma: ?idioma=en fija la preferencia y lleva a la URL limpia de ese idioma.
    const chosen = searchParams.get(LOCALE_PARAM);
    if (isLocale(chosen)) {
      const url = request.nextUrl.clone();
      url.searchParams.delete(LOCALE_PARAM);
      url.pathname = localePath(chosen, split.path);
      const res = NextResponse.redirect(url);
      res.cookies.set(LOCALE_COOKIE, chosen, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
      return res;
    }

    const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
    if (!split.prefixed && isLocale(preferred) && preferred !== DEFAULT_LOCALE) {
      const url = request.nextUrl.clone();
      url.pathname = localePath(preferred, split.path);
      return NextResponse.redirect(url);
    }
    if (split.prefixed && preferred !== lang) setLang = lang;
    if (!split.prefixed) rewriteTo = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  }

  const gamePath = localized ? splitLocale(pathname).path : pathname;
  let guestToken: string | null = null;
  const needsGuest = GUEST_PATHS.some((p) => gamePath.startsWith(p));
  if (needsGuest && !GUEST_TOKEN_RE.test(request.cookies.get(GUEST_COOKIE)?.value ?? "")) {
    guestToken = newGuestToken();
    request.cookies.set(GUEST_COOKIE, guestToken);
  }

  const pass = () => {
    if (!rewriteTo) return NextResponse.next({ request });
    const url = request.nextUrl.clone();
    url.pathname = rewriteTo;
    return NextResponse.rewrite(url, { request });
  };
  const finish = (res: NextResponse) => {
    if (guestToken) res.cookies.set(GUEST_COOKIE, guestToken, guestCookieOptions);
    if (setLang) res.cookies.set(LOCALE_COOKIE, setLang, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
    return res;
  };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = pass();
  if (!url || !key) return finish(response);

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = pass();
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  // Importante: no meter lógica entre createServerClient y getUser (lo pide @supabase/ssr).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Panel: se corta aquí para responder con el código correcto (las páginas lo vuelven a comprobar).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!user) return NextResponse.redirect(new URL("/entrar?next=/admin", request.url));
    if (!(await isAdmin(user.id))) {
      const notFound = NextResponse.rewrite(new URL("/es/no-encontrada", request.url), { status: 404 });
      for (const c of response.cookies.getAll()) notFound.cookies.set(c);
      return notFound;
    }
  }
  return finish(response);
}

async function isAdmin(userId: string): Promise<boolean> {
  const { data } = await getSupabaseAdmin().from("users").select("is_admin").eq("id", userId).maybeSingle();
  return Boolean(data?.is_admin);
}

export const config = {
  // Todo menos estáticos, imágenes y las rutas internas de Vercel (/_vercel/insights de
  // Analytics): si pasaran por aquí, se redirigirían o reescribirían a /en/_vercel o /es/_vercel.
  matcher: ["/((?!_next/static|_next/image|_vercel|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|wav|mp4)$).*)"],
};
