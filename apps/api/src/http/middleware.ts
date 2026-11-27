import type { ErrorHandler, MiddlewareHandler, NotFoundHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { z } from "zod";
import { isUniqueViolationError } from "../db/index.js";
import { config } from "../config/env.js";
import {
  forbidden,
  HttpError,
  notFound,
  payloadTooLarge,
} from "../shared/errors.js";
import type { ApiEnv } from "./types.js";

export const MAX_JSON_BODY_BYTES = 256 * 1024;

export const requestMetaAndOriginGuard: MiddlewareHandler<ApiEnv> = async (
  c,
  next,
) => {
  c.header("X-Request-ID", crypto.randomUUID());
  c.header("Cache-Control", "no-store");
  const origin = c.req.header("origin");
  if (origin && !config.origins.includes(origin)) {
    throw forbidden("Origin not allowed");
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(c.req.method) && !origin) {
    throw forbidden("Origin header required");
  }
  await next();
};

export const corsPolicy = (): MiddlewareHandler<ApiEnv> =>
  cors({
    origin: (origin) => (config.origins.includes(origin) ? origin : ""),
    credentials: true,
  });

export const jsonBodyLimit = (): MiddlewareHandler<ApiEnv> =>
  bodyLimit({
    maxSize: MAX_JSON_BODY_BYTES,
    onError: () => {
      throw payloadTooLarge("Request body is too large");
    },
  });

export const publicCachePolicy: MiddlewareHandler<ApiEnv> = async (c, next) => {
  await next();
  if (["GET", "HEAD"].includes(c.req.method) && c.res.status < 400) {
    c.header(
      "Cache-Control",
      "public, max-age=0, s-maxage=30, stale-while-revalidate=30",
    );
  }
};

export const notFoundHandler: NotFoundHandler<ApiEnv> = () => {
  throw notFound("Endpoint not found");
};

export const errorHandler: ErrorHandler<ApiEnv> = (error: unknown, c) => {
  const uniqueConflict = isUniqueViolationError(error);
  const status =
    error instanceof z.ZodError
      ? 422
      : uniqueConflict
        ? 409
        : error instanceof HttpError
          ? error.status
          : error instanceof SyntaxError
            ? 400
            : 500;

  if (status === 500) {
    const errRecord = error as { name?: string; code?: string };
    console.error(
      "Request failed",
      c.res.headers.get("X-Request-ID"),
      errRecord?.name,
      errRecord?.code || "",
    );
  }

  const message =
    status === 500
      ? "Service unavailable; try again shortly"
      : error instanceof z.ZodError
        ? "Validation failed"
        : uniqueConflict
          ? "A record with that identifier already exists"
          : error instanceof Error
            ? error.message
            : "Request failed";

  return c.json(
    {
      error: message,
      issues: error instanceof z.ZodError ? error.issues : undefined,
    },
    status as any,
    { "Cache-Control": "no-store" },
  );
};
