import type { Request, RequestHandler } from "express";

export type Actor = { id: string; role: "owner" | "editor"; ipHash?: string };

export interface AuthAdapter {
  handler: RequestHandler;
  resolve: (req: Request) => Promise<Actor>;
}
