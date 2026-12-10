import { NextResponse, type NextRequest } from "next/server";

/**
 * Recipes are for members only. Visitors with no session cookie at all are
 * sent to sign in before any page work starts, with a proper redirect rather
 * than one streamed in after the loading screen.
 *
 * This is only a fast first check: the pages and API still verify the session
 * itself, so a forged or expired cookie gets no further.
 */
export function middleware(req: NextRequest) {
  if (req.cookies.has("rc_session")) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/recipes/:path*", "/explore/:path*", "/recipes", "/explore"],
};
