import { google } from "googleapis";
import { env } from "../../config/env";
import {
  OAuthClient,
  OAuthTokens,
  OAuthUser,
  YoutubeOAuthMetadata
} from "./oauth.type";

export class YoutubeOAuthClient implements OAuthClient<YoutubeOAuthMetadata> {
  private oauth2 = new google.auth.OAuth2(
    env.YOUTUBE_CLIENT_ID,
    env.YOUTUBE_CLIENT_SECRET,
    env.YOUTUBE_REDIRECT_URI
  );

  getAuthorizationUrl(state?: string, prompt?: "select_account" | "consent"): string {
    return this.oauth2.generateAuthUrl({
      access_type: "offline",
      // No "prompt: consent" here: forcing the consent screen on every login re-triggers
      // Google's "app was granted access" email even for returning users who already
      // granted access. Google still shows consent + issues a refresh token the first
      // time a user authorizes, or after they've revoked access, without this flag.
      // "select_account" is only added for the explicit "change account" flow, so Google
      // shows its account chooser instead of silently reusing the current session.
      // "consent" is used only as a retry when Google skipped the refresh token for an
      // account we have no stored token for (e.g. access was granted before a DB reset).
      ...(prompt ? { prompt } : {}),
      scope: [
        "openid",
        "https://www.googleapis.com/auth/youtube.readonly",
        "https://www.googleapis.com/auth/yt-analytics.readonly"
      ],
      ...(state !== undefined ? { state } : {})
    });
  }

  async exchangeCode(code: string): Promise<OAuthTokens> {
    const { tokens } = await this.oauth2.getToken(code);

    if (!tokens.access_token) {
      throw new Error("YouTube OAuth did not return an access token.");
    }

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? undefined,
      expiresAt: tokens.expiry_date
        ? new Date(tokens.expiry_date)
        : undefined
    };
  }

  async getUser(tokens: OAuthTokens): Promise<OAuthUser<YoutubeOAuthMetadata>> {
    this.oauth2.setCredentials({
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken ?? null
    });

    const oauth2 = google.oauth2({
      version: "v2",
      auth: this.oauth2
    });

    const userResponse = await oauth2.userinfo.get();

    const googleUserId = userResponse.data.id;

    if (!googleUserId) {
      throw new Error(
        "No Google user ID was returned for this account."
      );
    }

    const youtube = google.youtube({
      version: "v3",
      auth: this.oauth2
    });

    const response = await youtube.channels.list({
      part: ["id", "snippet"],
      mine: true
    });

    const channel = response.data.items?.[0];

    if (!channel?.id) {
      throw new Error(
        "No YouTube channel was found for this account."
      );
    }

    return {
      providerUserId: googleUserId,
      username: channel.snippet?.customUrl ?? undefined,
      displayName: channel.snippet?.title ?? undefined,
      metadata: {
        googleUserId,
        channelId: channel.id,
        channelName: channel.snippet?.title ?? ""
      }
    };
  }
}