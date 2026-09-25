import type { MiddlewareHandler } from "hono";
import type { Database } from "../../../../../packages/db/src/index.js";
import type { ApiEnv } from "../../http/types.js";
import { requestIp } from "../../http/types.js";
import { hashIp, rateLimit } from "../../shared/security.js";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import type { AuthAdapter } from "./auth.types.js";

export function protectAuth(
  db: Database,
  verify: VerifyChallenge,
): MiddlewareHandler<ApiEnv> {
  return async (c, next) => {
    await rateLimit(
      db,
      `auth:${hashIp(requestIp(c.req.raw))}`,
      40,
      600,
    );
    if (
      c.req.path.replace(/\/+$/, "").endsWith("/sign-in/social") &&
      c.req.method === "POST"
    )
      await verify(c.req.header("x-turnstile-token") || "");
    await next();
  };
}

export function authenticateAdmin(
  auth: AuthAdapter,
): MiddlewareHandler<ApiEnv> {
  return async (c, next) => {
    c.set("actor", {
      ...(await auth.resolve(c.req.raw)),
      ipHash: hashIp(requestIp(c.req.raw)),
    });
    await next();
  };
}
