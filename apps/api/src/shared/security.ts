import { createHmac } from "node:crypto";
import {
  HttpError,
  type Queryable,
} from "../../../../packages/db/src/index.js";
import { config } from "../config/env.js";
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
