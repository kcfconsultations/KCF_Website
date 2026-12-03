import { isWorkspaceRole } from "@kcf/contracts";
import type { MiddlewareHandler } from "hono";
import type { ApiEnv } from "../../http/types.js";
import { requestIp } from "../../http/types.js";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import { forbidden } from "../../shared/errors.js";
import { hashIp, rateLimit } from "../../shared/security.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor, AuthAdapter } from "./auth.types.js";
import { requireCmsAccess } from "./authorization.js";

export function protectAuth(
  store: StoreInput,
  verify: VerifyChallenge,
): MiddlewareHandler<ApiEnv> {
  const uow = resolveUnitOfWork(store);
  return async (c, next) => {
    await rateLimit(
      uow.security,
      `auth:${hashIp(requestIp(c.req.raw))}`,
      40,
      600,
    );
    if (
      c.req.path.replace(/\/+$/, "").endsWith("/sign-in/social") &&
      c.req.method === "POST"
    ) {
      await verify(c.req.header("x-turnstile-token") || "");
    }
    await next();
  };
}

function createSessionMiddleware(
  auth: AuthAdapter,
  authorize: (actor: Actor) => void,
): MiddlewareHandler<ApiEnv> {
  return async (c, next) => {
    const resolved = await auth.resolve(c.req.raw);
    authorize(resolved);
    c.set("actor", {
      ...resolved,
      ipHash: hashIp(requestIp(c.req.raw)),
    });
    await next();
  };
}

export function authenticateAdmin(
  auth: AuthAdapter,
): MiddlewareHandler<ApiEnv> {
  return createSessionMiddleware(auth, requireCmsAccess);
}

export function authenticateMember(
  auth: AuthAdapter,
): MiddlewareHandler<ApiEnv> {
  return createSessionMiddleware(auth, (resolved) => {
    if (!isWorkspaceRole(resolved.role)) {
      throw forbidden("Workspace access is disabled");
    }
  });
}
