import { NextResponse, type NextRequest } from "next/server";

/** Optimistic check only: sends signed-out visitors to log in. The backend enforces real access. */
export function proxy(req: NextRequest) {
  if (req.cookies.has("sp_refresh")) return NextResponse.next();
  const url = new URL("/login", req.url);
  url.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/student/:path*", "/teacher/:path*", "/parent/:path*", "/setup"],
};
