import { Request, Response } from "express";
import { AuthRequest } from "../middleware/jwt";
import { AuthService } from "../services/auth.service";
import { serializeAuthCookie } from "../utils/auth-cookies";

import { env } from "../config/env";
import { GoogleSessionRequest } from "../middleware/google-session";
import { googleAccountRepository } from "../database/repositories/auth/googleAccountRepository";

const sessionCookieName = "auth_session";
const googleAccounts = new googleAccountRepository();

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

    const account = await googleAccounts.findOne({ id: req.googleAccountId });

    if (!account) {
      return res.status(401).json({
        success: false,
        message: "Google account no longer exists."
      });
    }

    res.set("Cache-Control", "no-store");

    return res.json({
      success: true,
      user: {
        publicId: account.publicId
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
