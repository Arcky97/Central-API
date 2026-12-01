import { Request, Response } from "express";
import { AuthService, MissingRefreshTokenError } from "../services/auth.service";
import { OAuthService } from "../services/oauth.service";
import { YoutubeOAuthMetadata } from "../clients/oauth/oauth.type";
import { oauth2Client } from "../clients/youtube/oauth";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "../config/env";
import { SyncJobsService } from "../services/sync-jobs.service";
import { youtubeSyncQueue } from "../queue/youtube-sync.queue";
import { YoutubeChannelRepository } from "../database/repositories/analytics/YoutubeChannelRepository";
import { YoutubeSyncService } from "../services/youtube-sync.service";
import { formatLocalDate } from "../utils/dateTimeStringifier";
import { logInfo, logSuccess } from "../database/sync/logger";
import { getCookie, parseExpiresInToSeconds, serializeAuthCookie } from "../utils/auth-cookies";

const stateCookieName = "youtube_oauth_state";
const redirectCookieName = "youtube_oauth_redirect";
const sessionCookieName = "auth_session";
const allowedRedirects = new Set(["/", "/youtube"]);

const sessionCookieMaxAge = parseExpiresInToSeconds(env.JWT_EXPIRES_IN);
const youtubeChannelRepo = new YoutubeChannelRepository();
const youtubeSyncService = new YoutubeSyncService();

export class YoutubeOAuthController {
  static async youtubeLogin(req: Request, res: Response) {
    const state = randomBytes(32).toString("hex");
    const redirect = typeof req.query.redirect === "string" && allowedRedirects.has(req.query.redirect)
      ? req.query.redirect
      : "/";
    const prompt = req.query.consent === "1"
      ? "consent"
      : req.query.account === "change"
        ? "select_account"
        : undefined;
    const url = OAuthService.getAuthorizationUrl("youtube", state, prompt);

    res.setHeader("Set-Cookie", [
      serializeAuthCookie(stateCookieName, state, 600),
      serializeAuthCookie(redirectCookieName, redirect, 600)
    ]);
    res.json({ url });
  }

  static async youtubeCallback(req: Request, res: Response) {
    const code = req.query.code;
    const state = req.query.state;
    const storedState = getCookie(req, stateCookieName);
    const redirect = getCookie(req, redirectCookieName);
    const redirectPath = redirect && allowedRedirects.has(redirect) ? redirect : "/";

    if (typeof code !== "string" || typeof state !== "string" || !storedState) {
      return res.status(400).json({
        success: false,
        message: "Invalid OAuth callback."
      });
    }

    const expected = Buffer.from(storedState);
    const received = Buffer.from(state);

    if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OAuth state."
      });
    }

    res.setHeader("Set-Cookie", serializeAuthCookie(stateCookieName, "", 0));

    const { user, tokens } =
      await OAuthService.authenticate<YoutubeOAuthMetadata>(
        "youtube",
        code
      );

    const youtubeAuthData = {
      googleUserId: user.providerUserId,
      channelId: user.metadata!.channelId,
      channelName: user.metadata!.channelName,
      accessToken: tokens.accessToken,
      ...(tokens.refreshToken ? { refreshToken: tokens.refreshToken } : {})
    };

    let authUser;

    try {
      authUser = await AuthService.loginWithYoutube(youtubeAuthData);
    } catch (error) {
      if (error instanceof MissingRefreshTokenError) {
        // Google already granted this app earlier and skipped the refresh token; retry once with consent.
        res.setHeader("Set-Cookie", serializeAuthCookie(redirectCookieName, "", 0));
        return res.redirect(`${env.FRONTEND_URL}/api/auth/youtube/login?redirect=${encodeURIComponent(redirectPath)}&consent=1`);
      }
      throw error;
    }

    if (!authUser.user) {
      return res.status(500).json({
        success: false,
        message: "Failed to create or retrieve user"
      });
    }

    // The auth account can outlive analytics data after a database reset. Queue
    // the initial sync whenever this channel has not yet been persisted.
    const existingChannel = await youtubeChannelRepo.getByChannelId(youtubeAuthData.channelId);
    const hasActiveBackfillJob = await SyncJobsService.hasActiveBackfillJob(authUser.user.id);

    let job;

    if ((authUser.isNewAccount || !existingChannel) && !hasActiveBackfillJob) {
      job = await SyncJobsService.createJob(
        authUser.user.id,
        "youtube_backfill",
        "Initial sync, this can take some time, please wait..."
      );

      await youtubeSyncQueue.add("backfill", {
        jobId: job.id,
        authUserId: authUser.user.id,
        type: "backfill"
      });
    } else if (existingChannel && !hasActiveBackfillJob) {
      const staleStartDate = await youtubeSyncService.getStaleBackfillStartDate(existingChannel);

      const startDate = env.NODE_ENV === "development"
        ? formatLocalDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
        : staleStartDate;

      if (startDate) {
        logInfo(`[YouTube] Detected stale analytics for ${existingChannel.channelId}. Backfill starting from ${startDate}.`);

        job = await SyncJobsService.createJob(
          authUser.user.id,
          "youtube_backfill",
          "Syncing your data, please wait..."
        );

        await youtubeSyncQueue.add("backfill", {
          jobId: job.id,
          authUserId: authUser.user.id,
          type: "backfill",
          startDate
        });
      }
    }

    const token = AuthService.generateToken(authUser.user.id);

    res.setHeader("Set-Cookie", [
      serializeAuthCookie(stateCookieName, "", 0),
      serializeAuthCookie(redirectCookieName, "", 0),
      serializeAuthCookie(sessionCookieName, token, sessionCookieMaxAge)
    ]);
    res.redirect(`${env.FRONTEND_URL}${redirectPath}?initialSyncJobId=${job?.id || "0"}`);
  }

  static async getAuthUrl(req: Request, res: Response) {
    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [
        "https://www.googleapis.com/auth/yt-analytics.readonly",
        "https://www.googleapis.com/auth/youtube.readonly"
      ]
    });

    res.json({ url });
  }

  static async callback(req: Request, res: Response) {
    const code = req.query.code as string;

    if (!code) {
      return res.status(400).send("Missing OAuth code.");
    }

    const { tokens } = await oauth2Client.getToken(code);

    logSuccess("[YouTube OAuth] Tokens received:");
    logInfo({
      ...tokens,
      access_token: tokens.access_token ? "[REDACTED]" : undefined,
      refresh_token: tokens.refresh_token
        ? `${tokens.refresh_token.slice(0, 10)}...`
        : undefined
    });

    res.send("OAuth completed. Check your server logs");
  }
}