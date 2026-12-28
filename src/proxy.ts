import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { isSupabaseConfigured, SUPABASE_URL, SUPABASE_ANON_KEY } from '@/lib/supabase/config';
import { safeNextPath } from '@/lib/safeNext';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const { pathname, search } = request.nextUrl;

  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/register');
  const isAuthCallback = pathname.startsWith('/auth/callback');
  const safeNext = safeNextPath(`${pathname}${search}`);

  // Allow auth callback through unconditionally
  if (isAuthCallback) {
    return response;
  }

  // If Supabase is not configured in env, don't call Supabase
  if (!isSupabaseConfigured || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
    if (!isAuthRoute) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/login';
      if (pathname !== '/' && safeNext !== '/planner') {
        redirectUrl.searchParams.set('next', safeNext);
      }
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: Do NOT use supabase.auth.getSession() on the server!
  // Always use getUser() to validate user session with Supabase auth server.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // A redirect must carry any session cookies that getUser() just refreshed
  const redirectWithSession = (url: URL) => {
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  // If user is logged in
  if (user) {
    if (isAuthRoute) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/planner';
      redirectUrl.search = '';
      return redirectWithSession(redirectUrl);
    }
    return response;
  }

  // If user is NOT logged in
  if (!isAuthRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    if (pathname !== '/' && safeNext !== '/planner') {
      redirectUrl.searchParams.set('next', safeNext);
    }
    return redirectWithSession(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, favicon.png, logo.png, icon.png, apple-icon.png
     * - manifest.json, sw.js
     * - static asset extensions
     */
    '/((?!_next/static|_next/image|favicon\\.ico|favicon\\.png|logo\\.png|icon\\.png|apple-icon\\.png|manifest\\.json|sw\\.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2|ico)$).*)',
  ],
};
