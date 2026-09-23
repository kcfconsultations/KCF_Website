import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { fromNodeHeaders } from "better-auth/node";
import { getRequest, setResponse } from "better-call/node";
import type { Request, RequestHandler } from "express";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../../../../../packages/db/src/schema.js";
import {
  type Database,
  HttpError,
  audit,
} from "../../../../../packages/db/src/index.js";
import { config } from "../../config/env.js";
export async function invitedRole(db: Database, email: string) {
  return (
    await db.query(
      "SELECT role FROM admin_invites WHERE email=$1 AND expires_at>now() AND accepted_at IS NULL",
      [email.toLowerCase()],
    )
  ).rows[0]?.role;
}
export function createAuth(db: Database, databaseUrl = config.DATABASE_URL) {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    max: 5,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", () =>
    console.error("Idle authentication database connection failed"),
  );
  const auth = betterAuth({
    appName: "KCF Admin",
    basePath: "/api/v1/auth",
    baseURL: config.BETTER_AUTH_URL,
    secret: config.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(pool), { provider: "pg", schema }),
    trustedOrigins: config.origins,
    account: { encryptOAuthTokens: true },
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: {
        clientId: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: "editor",
          input: false,
        },
        disabled: { type: "boolean", defaultValue: false, input: false },
      },
    },
    session: {
      expiresIn: 60 * 60 * 8,
      updateAge: 60 * 60,
      cookieCache: { enabled: false },
    },
    advanced: {
      useSecureCookies: config.NODE_ENV === "production",
      ipAddress: { disableIpTracking: true },
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: config.NODE_ENV === "production",
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!user.emailVerified)
              throw new APIError("FORBIDDEN", {
                message: "A verified Google email is required",
              });
            const role = await invitedRole(db, user.email);
            if (!role)
              throw new APIError("FORBIDDEN", {
                message: "An active administrator invitation is required",
              });
            return { data: { ...user, email: user.email.toLowerCase(), role } };
          },
          after: async (user) => {
            await db.transaction(async (c) => {
              await c.query(
                "UPDATE admin_invites SET accepted_at=now() WHERE email=$1",
                [user.email.toLowerCase()],
              );
              await audit(c, user.id, "accept-invitation", user.id);
            });
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const user = (
              await db.query('SELECT disabled FROM "user" WHERE id=$1', [
                session.userId,
              ])
            ).rows[0];
            if (!user || user.disabled)
              throw new APIError("FORBIDDEN", { message: "Account disabled" });
            return { data: { ...session, ipAddress: null, userAgent: null } };
          },
        },
      },
    },
  });
  // Use Better Auth's own Node adapter with an explicit streaming body limit.
  // The fixed base URL also avoids trusting arbitrary forwarded Host headers.
  const handler: RequestHandler = async (req, res) => {
    if (Number(req.headers["content-length"]) > 256 * 1024)
      throw new HttpError(413, "Authentication request is too large");
    const request = getRequest({
      request: req,
      base: config.BETTER_AUTH_URL,
      bodySizeLimit: 256 * 1024,
    });
    await setResponse(res, await auth.handler(request));
  };
  return {
    handler,
    close: () => pool.end(),
    async resolve(req: Request) {
      const result = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });
      if (!result)
        throw new HttpError(401, "Sign in with an invited Google account");
      const user = (
        await db.query(
          'SELECT id,email,name,role,disabled FROM "user" WHERE id=$1',
          [result.user.id],
        )
      ).rows[0];
      if (!user || user.disabled || !["owner", "editor"].includes(user.role))
        throw new HttpError(403, "Administrator access is disabled");
      return user;
    },
  };
}
