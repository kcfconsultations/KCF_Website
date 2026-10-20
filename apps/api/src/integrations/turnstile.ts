import { HttpError } from "../../../../packages/db/src/index.js";
import { config } from "../config/env.js";

export type VerifyChallenge = (token: string) => Promise<void>;

export async function verifyTurnstile(token: string) {
  if (
    config.NODE_ENV !== "production" &&
    (!token || token === "local-dev-bypass" || token === "fixture-token")
  ) {
    return;
  }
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
