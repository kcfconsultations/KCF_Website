import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { HttpError } from "../../../../../packages/db/src/index.js";
import { config } from "../../config/env.js";

export const requestContext: RequestHandler = (req, res, next) => {
  res.setHeader("X-Request-ID", randomUUID());
  res.setHeader("Cache-Control", "no-store");
  const origin = req.get("origin");
  if (origin && !config.origins.includes(origin))
    return next(new HttpError(403, "Origin not allowed"));
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !origin)
    return next(new HttpError(403, "Origin header required"));
  next();
};
