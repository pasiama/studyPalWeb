import { NextResponse, type NextRequest } from "next/server";
import { API_URL } from "@/lib/app/config";
import { EXPIRY_MARGIN, secondsLeft } from "@/lib/app/jwt";
import { ACCESS_COOKIE, REFRESH_COOKIE, clearSession, isSameOrigin, setSession } from "@/lib/app/session-cookies";

const noStore = { "Cache-Control": "no-store" };

/** Hands the page its short-lived access token. Never returns the refresh token. */
export async function GET(req: NextRequest) {
  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  return NextResponse.json(
    {
      signedIn: req.cookies.has(REFRESH_COOKIE),
      accessToken: access && secondsLeft(access) > EXPIRY_MARGIN ? access : null,
    },
    { headers: noStore },
  );
}

/** Stores the tokens the backend issued at login or registration. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (typeof body?.accessToken !== "string" || typeof body?.refreshToken !== "string") {
    return NextResponse.json({ message: "accessToken and refreshToken are required" }, { status: 400 });
  }
  const res = NextResponse.json({ ok: true }, { headers: noStore });
  setSession(res, body.accessToken, body.refreshToken);
  return res;
}

/** Signs out: revokes the session on the backend and clears the cookies either way. */
export async function DELETE(req: NextRequest) {
  if (!isSameOrigin(req)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(8000),
    }).catch((e) => console.error("[session] backend logout failed:", e));
  }
  const res = NextResponse.json({ ok: true }, { headers: noStore });
  clearSession(res);
  return res;
}
