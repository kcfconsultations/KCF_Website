import { createAdaptorServer } from "@hono/node-server";
import type { Database } from "../../../packages/db/src/index.js";
import { createHonoApp } from "./app.js";
import {
  verifyTurnstile,
  type VerifyChallenge,
} from "./integrations/turnstile.js";
import type { AuthAdapter } from "./modules/auth/auth.types.js";

export function createApp(
  db: Database,
  auth: AuthAdapter,
  verify: VerifyChallenge = verifyTurnstile,
) {
  return createAdaptorServer(createHonoApp(db, auth, verify));
}
