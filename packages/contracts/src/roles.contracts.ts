import { z } from "zod";

export const cmsRoleSchema = z.enum(["owner", "editor"]);
export const workspaceRoleSchema = z.enum(["owner", "editor", "member"]);
export const roleSchema = workspaceRoleSchema;

export type CmsRole = z.infer<typeof cmsRoleSchema>;
export type WorkspaceRole = z.infer<typeof workspaceRoleSchema>;
export type AdminRole = WorkspaceRole;

export const bulkInviteInput = z.strictObject({
  emails: z
    .array(z.string().trim().toLowerCase().email().max(254))
    .min(1)
    .max(100),
  role: z.enum(["member", "editor"]).default("member"),
});
