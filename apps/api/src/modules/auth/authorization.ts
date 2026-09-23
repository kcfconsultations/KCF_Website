import { HttpError } from "../../../../../packages/db/src/index.js";
import type { Actor } from "./auth.types.js";

export function requireOwner(actor: Actor) {
  if (actor.role !== "owner")
    throw new HttpError(403, "Owner permission required");
}
