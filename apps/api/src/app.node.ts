import { createAdaptorServer } from "@hono/node-server";
import { createHonoApp } from "./app.js";
import {
  verifyTurnstile,
  type VerifyChallenge,
} from "./integrations/turnstile.js";
import type { AuthAdapter } from "./modules/auth/auth.types.js";
import type { StoreInput } from "./uow.js";

export function createApp(
  store: StoreInput,
  auth: AuthAdapter,
  verify: VerifyChallenge = verifyTurnstile,
) {
  return createAdaptorServer(createHonoApp(store, auth, verify));
}
