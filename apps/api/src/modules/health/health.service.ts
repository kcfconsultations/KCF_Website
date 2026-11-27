import { config } from "../../config/env.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";

export function getLiveness() {
  return { status: "ok" as const };
}

export function getRelease() {
  return { commit: config.KCF_RELEASE_SHA };
}

export async function getReadiness(store: StoreInput) {
  await resolveUnitOfWork(store).ping();
  return { status: "ready" as const };
}
