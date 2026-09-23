import type { ErrorRequestHandler, RequestHandler } from "express";
import { z } from "zod";
import { HttpError } from "../../../../../packages/db/src/index.js";

export const notFound: RequestHandler = (_req, _res, next) =>
  next(new HttpError(404, "Endpoint not found"));

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const status =
    error instanceof z.ZodError
      ? 422
      : error.code === "23505"
        ? 409
        : error instanceof HttpError
          ? error.status
          : error.type === "entity.too.large"
            ? 413
            : error instanceof SyntaxError
              ? 400
              : 500;
  res
    .status(status)
    .set("Cache-Control", "no-store")
    .json({
      error:
        status === 500
          ? "Service unavailable; try again shortly"
          : error instanceof z.ZodError
            ? "Validation failed"
            : error.code === "23505"
              ? "A record with that identifier already exists"
              : error.message,
      issues: error instanceof z.ZodError ? error.issues : undefined,
    });
  if (status === 500)
    console.error(
      "Request failed",
      res.getHeader("X-Request-ID"),
      error.name,
      error.code || "",
    );
};
