import { Hono } from "hono";
import type { ApiEnv } from "../../http/types.js";
import { requestIp } from "../../http/types.js";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import { hashIp, rateLimit } from "../../shared/security.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import {
  completeEventGoogleOAuth,
  signOutEventApplicant,
  startEventGoogleOAuth,
} from "./event-auth.service.js";

export function createEventAuthRoutes(
  store: StoreInput,
  verify: VerifyChallenge,
) {
  const router = new Hono<ApiEnv>();
  const uow = resolveUnitOfWork(store);

  router.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await rateLimit(
      uow.security,
      `event-auth:${hashIp(requestIp(c.req.raw))}`,
      40,
      600,
    );
    await next();
  });

  router.post("/google/start", async (c) => {
    await verify(c.req.header("x-turnstile-token") || "");
    const body = (await c.req.json().catch(() => ({}))) as {
      roleId?: string;
    };
    const { url, stateCookie } = await startEventGoogleOAuth({
      originHeader: c.req.header("origin"),
      roleId: typeof body?.roleId === "string" ? body.roleId : undefined,
    });
    c.header("Set-Cookie", stateCookie);
    return c.json({ url });
  });

  router.get("/callback/google", async (c) => {
    const { redirectUrl, cookies } = await completeEventGoogleOAuth(store, {
      code: c.req.query("code") || undefined,
      state: c.req.query("state") || undefined,
      oauthError: c.req.query("error") || undefined,
      cookieHeader: c.req.header("cookie"),
    });
    for (const cookie of cookies) {
      c.header("Set-Cookie", cookie, { append: true });
    }
    return c.redirect(redirectUrl, 302);
  });

  router.post("/sign-out", async (c) => {
    const clearCookie = await signOutEventApplicant(store, c.req.raw);
    c.header("Set-Cookie", clearCookie);
    return c.json({ ok: true });
  });

  return router;
}
