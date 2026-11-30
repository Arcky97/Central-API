import { Request } from "express";
import { env } from "../config/env";

export function serializeAuthCookie(name: string, value: string, maxAge?: number) {
  const attributes = ["Path=/", "HttpOnly", "SameSite=Lax"];

  if (env.NODE_ENV === "production") {
    attributes.push("Secure");
  }

  if (env.AUTH_COOKIE_DOMAIN) {
    attributes.push(`Domain=${env.AUTH_COOKIE_DOMAIN}`);
  }

  if (maxAge !== undefined) {
    attributes.push(`Max-Age=${maxAge}`);
  }

  return `${name}=${encodeURIComponent(value)}; ${attributes.join("; ")}`;
}

// Keep the cookie's lifetime in sync with the JWT's own expiry so the browser doesn't
// drop the session (forcing a fresh Google login) before the token actually expires.
export function parseExpiresInToSeconds(expiresIn: string): number {
  const match = /^(\d+)([smhd])$/.exec(expiresIn.trim());

  if (!match) {
    return Number(expiresIn) || 7 * 24 * 60 * 60;
  }

  const value = Number(match[1]);
  const unitSeconds = { s: 1, m: 60, h: 3600, d: 86400 }[match[2] as "s" | "m" | "h" | "d"];

  return value * unitSeconds;
}

export function getCookie(req: Request, name: string) {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : undefined;
}