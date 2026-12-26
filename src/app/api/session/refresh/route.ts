import { NextResponse, type NextRequest } from "next/server";
import { API_URL } from "@/lib/app/config";
import { EXPIRY_MARGIN, secondsLeft } from "@/lib/app/jwt";
import { ACCESS_COOKIE, REFRESH_COOKIE, clearSession, isSameOrigin, setSession } from "@/lib/app/session-cookies";

const noStore = { "Cache-Control": "no-store" };

/**
 * Swaps the refresh cookie for a new token pair.
 *
 * The backend rotates refresh tokens and deletes the session if an old one is
 * reused, so this must not run twice at once. The browser holds a cross-tab lock
 * while calling it, and `stale` lets a tab that waited for the lock pick up the
 * token the other tab just fetched instead of rotating again.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { stale } = (await req.json().catch(() => ({}))) as { stale?: string | null };
  const current = req.cookies.get(ACCESS_COOKIE)?.value;
  if (current && current !== stale && secondsLeft(current) > EXPIRY_MARGIN) {
    return NextResponse.json({ accessToken: current }, { headers: noStore });
  }

  const signedOut = () => {
    const res = NextResponse.json({ accessToken: null }, { status: 401, headers: noStore });
    clearSession(res);
    return res;
  };

  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return signedOut();

  let upstream: Response;
  try {
    upstream = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    // Backend unreachable: keep the cookies so the user isn't signed out by an outage.
    return NextResponse.json({ message: "StudyPal is unreachable" }, { status: 503, headers: noStore });
  }

  if (upstream.status === 400 || upstream.status === 401) return signedOut();

  const data = (await upstream.json().catch(() => null))?.data;
  if (!upstream.ok || !data?.accessToken || !data?.refreshToken) {
    return NextResponse.json({ message: "Could not refresh the session" }, { status: 503, headers: noStore });
  }

  const res = NextResponse.json({ accessToken: data.accessToken }, { headers: noStore });
  setSession(res, data.accessToken, data.refreshToken);
  return res;
}
