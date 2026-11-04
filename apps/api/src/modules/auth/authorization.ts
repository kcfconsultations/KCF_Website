import { forbidden } from "../../shared/errors.js";
import type { Actor } from "./auth.types.js";

export function requireOwner(actor: Actor) {
  if (actor.role !== "owner") {
    throw forbidden("Owner permission required");
  }
}

export function requireCmsAccess(actor: Actor) {
  if (actor.role !== "owner" && actor.role !== "editor") {
    throw forbidden("Administrator permission required");
  }
}

export function requireTaskAssigner(actor: Actor) {
  if (actor.role !== "owner" && actor.role !== "editor") {
    throw forbidden("Only owners and editors can manage tasks");
  }
}

export function requireTaskEvaluator(actor: Actor, taskCreatedBy: string) {
  if (actor.role === "owner") return;
  if (actor.role === "editor" && taskCreatedBy === actor.id) return;
  throw forbidden(
    "Only owners or the editor who assigned this task can evaluate it",
  );
}
