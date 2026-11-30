import { Request, Response } from "express";
import { AuthRequest } from "../middleware/jwt";
import { AuthService } from "../services/auth.service";
import { serializeAuthCookie } from "../utils/auth-cookies";

import type { RowDataPacket } from "mysql2";

import { env } from "../config/env";
import { getPool } from "../database/pools";
import { GoogleSessionRequest } from "../middleware/google-session";

const sessionCookieName = "auth_session";

export class SessionController {
  static async logout(_req: Request, res: Response) {
    res.setHeader("Set-Cookie", serializeAuthCookie(sessionCookieName, "", 0));
    res.json({ success: true });
  }

  static async getProfile(req: AuthRequest, res: Response) {
    if (!req.authUserId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    const youtubeAccount = await AuthService.getYoutubeAccount(req.authUserId);

    res.json({
      success: true,
      user: {
        id: req.authUserId,
        youtube: youtubeAccount
          ? {
              channelId: youtubeAccount.channelId,
              channelName: youtubeAccount.channelName
            }
          : null
      }
    });
  }

  static async getGoogleProfile(req: GoogleSessionRequest, res: Response) {
    if (!req.googleAccountId) {
      return res.status(401).json({
        success: false,
        message: "Not signed in."
      });
    }

    const [accounts] = await getPool("auth").execute<RowDataPacket[]>(
      "SELECT id FROM googleAccounts WHERE id = ? LIMIT 1",
      [req.googleAccountId]
    );

    if (!accounts[0]) {
      return res.status(401).json({
        success: false,
        message: "Google account no longer exists."
      });
    }

    res.set("Cache-Control", "no-store");

    return res.json({
      success: true,
      user: {
        googleAccountId: String(req.googleAccountId)
      }
    });
  }

  static async googleLogout(_req: Request, res: Response) {
    res.clearCookie("google_session", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/"
    });

    res.set("Cache-Control", "no-store");

    return res.json({ success: true });
  }
}
