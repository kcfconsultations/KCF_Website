import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireOwner } from "../auth/authorization.js";

export async function listAuditLogs(
  store: StoreInput,
  actor: Actor,
  offset: number,
) {
  requireOwner(actor);
  return resolveUnitOfWork(store).audit.listLogs(offset);
}
