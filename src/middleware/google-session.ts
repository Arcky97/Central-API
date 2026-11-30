import { NextFunction, Request, Response } from "express";
import { getCookie } from "../utils/auth-cookies";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface GoogleSessionRequest extends Request {
  googleAccountId?: number;
}

export function authenticateGoogleSession(
  req: GoogleSessionRequest,
  res: Response,
  next: NextFunction
) {
  const token = getCookie(req, "google_session");

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not signed in."
    });
  }

  let payload: string | jwt.JwtPayload;

  try {
    payload = jwt.verify(token, env.GOOGLE_JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "arcky-tech-central-api",
      audience: "arcky-tech-google-session"
    });
  } catch {
    return res.status(401).json({
      success: false, 
      message: "Invalid or exprited Google session."
    });
  }

  const subject = typeof payload === "object" ? payload.sub : undefined;

  if (
    typeof subject !== "string" ||
    !/^[1-9]\d*$/.test(subject) || 
    !Number.isSafeInteger(Number(subject))
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid Google session."
    });
  }

  req.googleAccountId = Number(subject);
  next();
}