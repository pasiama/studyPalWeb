import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { secondsLeft } from "./jwt";

export const REFRESH_COOKIE = "sp_refresh";
export const ACCESS_COOKIE = "sp_access";

const THIRTY_DAYS = 30 * 24 * 60 * 60; // matches REFRESH_TTL_MS in the backend

const base = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

export function setSession(res: NextResponse, accessToken: string, refreshToken: string) {
  res.cookies.set(REFRESH_COOKIE, refreshToken, { ...base, maxAge: THIRTY_DAYS });
  res.cookies.set(ACCESS_COOKIE, accessToken, { ...base, maxAge: Math.max(secondsLeft(accessToken), 1) });
}

export function clearSession(res: NextResponse) {
  res.cookies.set(REFRESH_COOKIE, "", { ...base, maxAge: 0 });
  res.cookies.set(ACCESS_COOKIE, "", { ...base, maxAge: 0 });
}

/** Rejects writes sent from other sites (login CSRF and forced sign-outs). */
export function isSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
