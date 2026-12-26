/**
 * Reads a JWT's expiry without verifying it. Only used to decide when to ask for
 * a new token; the backend is what actually verifies tokens.
 */
export function secondsLeft(token: string | null | undefined): number {
  if (!token) return 0;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" ? Math.floor(exp - Date.now() / 1000) : 0;
  } catch {
    return 0;
  }
}

/** Treat a token as expired slightly early so it can't lapse mid-request. */
export const EXPIRY_MARGIN = 30;
