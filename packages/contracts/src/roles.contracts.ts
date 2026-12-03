import { z } from "zod";
import { isKiitEmail, KIIT_EMAIL_DOMAIN } from "./events.contracts.js";

export const OFFICE_ROLE = "office" as const;

export const assignableRoleSchema = z.enum(["owner", "editor", "member"]);
export const cmsRoleSchema = z.enum(["office", "owner", "editor"]);
export const workspaceRoleSchema = z.enum(["office", "owner", "editor", "member"]);
export const roleSchema = workspaceRoleSchema;

export type AssignableRole = z.infer<typeof assignableRoleSchema>;
export type CmsRole = z.infer<typeof cmsRoleSchema>;
export type WorkspaceRole = z.infer<typeof workspaceRoleSchema>;
export type AdminRole = WorkspaceRole;

export function isOwnerRole(role?: string | null): boolean {
  return role === OFFICE_ROLE || role === "owner";
}

export function isCmsRole(role?: string | null): boolean {
  return role === OFFICE_ROLE || role === "owner" || role === "editor";
}

export function isWorkspaceRole(role?: string | null): boolean {
  return (
    role === OFFICE_ROLE ||
    role === "owner" ||
    role === "editor" ||
    role === "member"
  );
}

export const kiitWorkspaceEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(254)
  .refine(
    (email) => isKiitEmail(email),
    `Workspace invitations are restricted to @${KIIT_EMAIL_DOMAIN} Google accounts`,
  );

export const bulkInviteInput = z.strictObject({
  emails: z.array(kiitWorkspaceEmailSchema).min(1).max(100),
  role: z.enum(["member", "editor"]).default("member"),
});
