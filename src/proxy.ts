import { NextResponse, type NextRequest } from "next/server";

/**
 * Make `?lang=en` available to the server render. Root layouts cannot read
 * searchParams, so we pass the locale through a request header instead. This
 * lets the initial HTML already be in English instead of swapping after hydration.
 */
export function proxy(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang");
  if (lang !== "en" && lang !== "zh-HK") return NextResponse.next();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-site-locale", lang);

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/).*)"],
};
