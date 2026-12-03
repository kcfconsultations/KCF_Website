import { isCmsRole, isOwnerRole, OFFICE_ROLE } from "@kcf/contracts";
import { forbidden } from "../../shared/errors.js";
import type { Actor } from "./auth.types.js";

export function requireOffice(actor: Actor) {
  if (actor.role !== OFFICE_ROLE) {
    throw forbidden("KCF Office permission required");
  }
}

export function requireOwner(actor: Actor) {
  if (!isOwnerRole(actor.role)) {
    throw forbidden("Owner permission required");
  }
}

export function requireCmsAccess(actor: Actor) {
  if (!isCmsRole(actor.role)) {
    throw forbidden("Administrator permission required");
  }
}

export function requireTaskAssigner(actor: Actor) {
  if (!isCmsRole(actor.role)) {
    throw forbidden("Only owners and editors can manage tasks");
  }
}

export function requireTaskEvaluator(actor: Actor, taskCreatedBy: string) {
  if (isOwnerRole(actor.role)) return;
  if (actor.role === "editor" && taskCreatedBy === actor.id) return;
  throw forbidden(
    "Only owners or the editor who assigned this task can evaluate it",
  );
}
