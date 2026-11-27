import { config } from "../config/env.js";
import { unprocessable } from "../shared/errors.js";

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
  const result = (await response.json()) as {
    success?: boolean;
    hostname?: string;
  };
  if (!result.success) {
    throw unprocessable("Please complete the verification again");
  }
  if (
    config.NODE_ENV === "production" &&
    !config.origins.some((o) => new URL(o).hostname === result.hostname)
  ) {
    throw unprocessable("Verification origin mismatch");
  }
}
