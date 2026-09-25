import type { Actor } from "../modules/auth/auth.types.js";
import { config } from "../config/env.js";

export type ApiEnv = {
  Variables: {
    actor: Actor;
  };
};

export function requestIp(request: Request) {
  if (config.KCF_RUNTIME === "worker")
    return request.headers.get("cf-connecting-ip") || "unknown";
  if (config.TRUST_PROXY_HOPS > 0) {
    const forwarded = (request.headers.get("x-forwarded-for") || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    return (
      forwarded[Math.max(0, forwarded.length - config.TRUST_PROXY_HOPS)] ||
      "unknown"
    );
  }
  return "unknown";
}
