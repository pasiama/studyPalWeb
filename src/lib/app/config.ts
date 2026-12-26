/** Backend host, without a trailing slash or `/api`. Local by default; set NEXT_PUBLIC_API_URL to go live. */
export const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");
export const API_URL = `${API_ORIGIN}/api`;
