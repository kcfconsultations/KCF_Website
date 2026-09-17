import { createHmac } from "node:crypto";
import { HttpError, type Queryable } from "../../../packages/db/src/index.js";
import { config } from "./config.js";
export const hashIp = (ip: string) =>
  createHmac("sha256", config.IP_HASH_PEPPER).update(ip).digest("hex");
export async function rateLimit(
  db: Queryable,
  key: string,
  limit: number,
  seconds: number,
) {
  const r = await db.query(
    "INSERT INTO rate_limits(key,count,expires_at) VALUES($1,1,now()+$2*interval '1 second') ON CONFLICT(key) DO UPDATE SET count=CASE WHEN rate_limits.expires_at<now() THEN 1 ELSE rate_limits.count+1 END,expires_at=CASE WHEN rate_limits.expires_at<now() THEN excluded.expires_at ELSE rate_limits.expires_at END RETURNING count",
    [key, seconds],
  );
  if (r.rows[0].count > limit)
    throw new HttpError(429, "Too many requests; try again later");
}
export async function verifyTurnstile(token: string) {
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: config.TURNSTILE_SECRET_KEY,
        response: token,
      }),
      signal: AbortSignal.timeout(8000),
    },
  );
  const result = (await response.json()) as any;
  if (!result.success)
    throw new HttpError(422, "Please complete the verification again");
  if (
    config.NODE_ENV === "production" &&
    !config.origins.some((o) => new URL(o).hostname === result.hostname)
  )
    throw new HttpError(422, "Verification origin mismatch");
}
export const csvCell = (value: any) => {
  let v = String(value ?? "");
  if (/^[\s]*[=+@-]/.test(v)) v = "'" + v;
  return '"' + v.replaceAll('"', '""') + '"';
};
