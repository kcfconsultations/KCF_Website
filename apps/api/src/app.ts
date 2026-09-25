import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { etag } from "hono/etag";
import { secureHeaders } from "hono/secure-headers";
import { z } from "zod";
import {
  HttpError,
  type Database,
} from "../../../packages/db/src/index.js";
import { config } from "./config/env.js";
import { createAdminRouter } from "./http/admin.routes.js";
import { createHealthRouter } from "./http/health.routes.js";
import { createPublicRouter } from "./http/public.routes.js";
import type { ApiEnv } from "./http/types.js";
import { verifyTurnstile } from "./integrations/turnstile.js";
import { protectAuth } from "./modules/auth/auth.middleware.js";
import type { AuthAdapter } from "./modules/auth/auth.types.js";

export function createHonoApp(
  db: Database,
  auth: AuthAdapter,
  verify = verifyTurnstile,
) {
  const app = new Hono<ApiEnv>();

  app.use("*", secureHeaders());
  app.use("*", async (c, next) => {
    c.header("X-Request-ID", crypto.randomUUID());
    c.header("Cache-Control", "no-store");
    const origin = c.req.header("origin");
    if (origin && !config.origins.includes(origin))
      throw new HttpError(403, "Origin not allowed");
    if (!["GET", "HEAD", "OPTIONS"].includes(c.req.method) && !origin)
      throw new HttpError(403, "Origin header required");
    await next();
  });
  app.use(
    "*",
    cors({
      origin: (origin) => (config.origins.includes(origin) ? origin : ""),
      credentials: true,
    }),
  );
  app.use("/api/v1/public/*", etag());
  app.use(
    "/api/v1/public/*",
    bodyLimit({
      maxSize: 256 * 1024,
      onError: () => {
        throw new HttpError(413, "Request body is too large");
      },
    }),
  );
  app.use(
    "/api/v1/admin/*",
    bodyLimit({
      maxSize: 256 * 1024,
      onError: () => {
        throw new HttpError(413, "Request body is too large");
      },
    }),
  );

  // Better Auth consumes the original Web Request before feature handlers
  // parse their JSON bodies.
  app.use("/api/v1/auth/*", protectAuth(db, verify));
  app.all("/api/v1/auth/*", async (c) => {
    if (Number(c.req.header("content-length") || 0) > 256 * 1024)
      throw new HttpError(413, "Authentication request is too large");
    return auth.handler(c.req.raw);
  });

  app.route("/", createHealthRouter(db));
  app.route("/api/v1/public", createPublicRouter(db, verify));
  app.route("/api/v1/admin", createAdminRouter(db, auth));

  app.notFound(() => {
    throw new HttpError(404, "Endpoint not found");
  });
  app.onError((error: any, c) => {
    const status =
      error instanceof z.ZodError
        ? 422
        : error?.code === "23505"
          ? 409
          : error instanceof HttpError
            ? error.status
            : error instanceof SyntaxError
              ? 400
              : 500;
    if (status === 500)
      console.error(
        "Request failed",
        c.res.headers.get("X-Request-ID"),
        error?.name,
        error?.code || "",
      );
    return c.json(
      {
        error:
          status === 500
            ? "Service unavailable; try again shortly"
            : error instanceof z.ZodError
              ? "Validation failed"
              : error?.code === "23505"
                ? "A record with that identifier already exists"
                : error.message,
        issues: error instanceof z.ZodError ? error.issues : undefined,
      },
      status as any,
      { "Cache-Control": "no-store" },
    );
  });
  return app;
}
