export type Actor = {
  id: string;
  role: "owner" | "editor";
  ipHash?: string;
  [key: string]: unknown;
};

export interface AuthAdapter {
  handler: (request: Request) => Promise<Response>;
  resolve: (request: Request) => Promise<Actor>;
  close?: () => Promise<void>;
}
