import { Router } from "express";
import { YoutubeOAuthController } from "../../controllers/youtube-oauth.controller";
import { SessionController } from "../../controllers/session.controller";
import { authenticateJWT } from "../../middleware/jwt";
import { asyncHandler } from "../../utils/asyncHandler";
import { requireScope } from "../../middleware/requireScope";
import { GoogleAuthController } from "../../controllers/google-auth.controller";
import { authenticateGoogleSession } from "../../middleware/google-session";

const router = Router();

router.use(requireScope("website", "admin"));

// YouTube OAuth flow
router.get("/youtube/login", asyncHandler(YoutubeOAuthController.youtubeLogin));
router.get("/youtube/callback", asyncHandler(YoutubeOAuthController.youtubeCallback));
router.post("/youtube/logout", asyncHandler(SessionController.logout));
router.get("/youtube/me", authenticateJWT, asyncHandler(SessionController.getProfile));

// Discord OAuth flow
//router.get("/discord/login", asyncHandler(DiscordOAuthController.discordLogin));
//router.get("/discord/callback", asyncHandler(DiscordOAuthController.discordCallback));

// Google OAuth flow
router.get("/google/login", asyncHandler(GoogleAuthController.login));
router.post("/google/callback", asyncHandler(GoogleAuthController.callback));
router.get(
  "/google/me",
  authenticateGoogleSession,
  asyncHandler(SessionController.getGoogleProfile)
);
router.post("/google/logout", asyncHandler(SessionController.googleLogout));

export default router;