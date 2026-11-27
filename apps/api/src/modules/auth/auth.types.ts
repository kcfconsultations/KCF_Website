import type { WorkspaceRole } from "@kcf/contracts";

export type Actor = {
  id: string;
  role: WorkspaceRole;
  name?: string;
  email?: string;
  ipHash?: string;
  [key: string]: unknown;
};

export interface AuthAdapter {
  handler: (request: Request) => Promise<Response>;
  resolve: (request: Request) => Promise<Actor>;
  close?: () => Promise<void>;
}
