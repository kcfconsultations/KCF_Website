import type { RequestHandler } from "express";
import type { Database } from "../../../../../packages/db/src/index.js";
import { hashIp, rateLimit } from "../../shared/security.js";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import type { AuthAdapter } from "./auth.types.js";

export function protectAuth(
  db: Database,
  verify: VerifyChallenge,
): RequestHandler {
  return async (req, _res, next) => {
    try {
      await rateLimit(db, `auth:${hashIp(req.ip || "unknown")}`, 40, 600);
      if (
        req.path.replace(/\/+$/, "") === "/sign-in/social" &&
        req.method === "POST"
      )
        await verify(req.get("x-turnstile-token") || "");
      next();
    } catch (e) {
      next(e);
    }
  };
}

export function authenticateAdmin(auth: AuthAdapter): RequestHandler {
  return async (req, res, next) => {
    try {
      res.locals.actor = {
        ...(await auth.resolve(req)),
        ipHash: hashIp(req.ip || "unknown"),
      };
      next();
    } catch (e) {
      next(e);
    }
  };
}
