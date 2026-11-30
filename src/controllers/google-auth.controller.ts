import { google } from "googleapis";
import { env } from "../config/env";
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { Request, Response } from "express";
import { getCookie } from "../utils/auth-cookies";
import { getPool } from "../database/pools";
import { ResultSetHeader } from "mysql2";
import jwt from "jsonwebtoken";

const stateCookieName = "google_oauth_state";
const verifierCookieName = "google_oauth_verifier";
const sessionCookieName = "google_session";

const oauthCookieLifetimeMs = 10 * 60 * 1000;
const sessionLifetimeSeconds = 8 * 60 * 60;

const sessionIssuer = "arcky-tech-central-api";
const sessionAudience = "arcky-tech-google-session";

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/"
};

function createGoogleClient() {
  return new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI
  );
}

function isRandomHex(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function statesMatch(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);

  return (
    expectedBuffer.length === receivedBuffer.length && 
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

function clearOAuthCookies(res: Response) {
  res.clearCookie(stateCookieName, cookieOptions);
  res.clearCookie(verifierCookieName, cookieOptions);
}

export class GoogleAuthController {
  static async login(_req: Request, res: Response) {
    const state = randomBytes(32).toString("hex");
    const verifier = randomBytes(32).toString("hex");

    const challenge = createHash("sha256")
      .update(verifier)
      .digest("base64url");

    const url = new URL(
      createGoogleClient().generateAuthUrl({
        scope: ["openid"],
        state,
        nonce: state
      })
    );

    url.searchParams.set("code_challenge", challenge);
    url.searchParams.set("code_challenge_method", "S256");

    res.cookie(stateCookieName, state, {
      ...cookieOptions,
      maxAge: oauthCookieLifetimeMs
    });

    res.cookie(verifierCookieName, verifier, {
      ...cookieOptions,
      maxAge: oauthCookieLifetimeMs
    });

    res.set("Cache-Control", "no-store");

    return res.json({ url: url.toString() });
  }

  static async callback(req: Request, res: Response) {
    const body = req.body as 
      | { code?: unknown; state?: unknown }
      | undefined;

    const code = body?.code;
    const state = body?.state;

    const storedState = getCookie(req, stateCookieName);
    const verifier = getCookie(req, verifierCookieName);

    if (
      typeof code !== "string" ||
      code.length === 0 ||
      !isRandomHex(state) ||
      !isRandomHex(storedState) ||
      !isRandomHex(verifier) || 
      !statesMatch(storedState, state)
    ) {
      clearOAuthCookies(res);

      return res.status(400).json({
        success: false,
        message: "Invalid or expired Google sign-in attempt."
      });
    }

    const client = createGoogleClient();

    const { tokens } = await client.getToken({
      code,
      codeVerifier: verifier
    });

    if (!tokens.id_token) {
      throw new Error("Google did not return an ID token.");
    }

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (!payload?.sub || payload.nonce !== state) {
      clearOAuthCookies(res);

      return res.status(400).json({
        success: false,
        message: "Google identity verification failed."
      });
    }

    const googleSubjectHash = createHash("sha256")
      .update(payload.sub)
      .digest("hex");

    const [result] = await getPool("auth").execute<ResultSetHeader>(
      `INSERT INTO googleAccounts (googleSubjectHash)
      VALUES (?)
      ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [googleSubjectHash]
    );

    if ( !Number.isSafeInteger(result.insertId) || result.insertId <= 0) {
      throw new Error("Could not identify the google user.");
    }

    const sessionToken = jwt.sign(
      {},
      env.GOOGLE_JWT_SECRET,
      {
        algorithm: "HS256",
        subject: String(result.insertId),
        issuer: sessionIssuer,
        audience: sessionAudience,
        expiresIn: sessionLifetimeSeconds
      }
    );

    clearOAuthCookies(res);

    res.cookie(sessionCookieName, sessionToken, {
      ...cookieOptions,
      maxAge: sessionLifetimeSeconds * 1000
    });

    res.set("Cache-Control", "no-store");

    return res.json({ success: true });
  }
}