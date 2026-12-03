import {
  isKiitEmail,
  isWorkspaceRole,
  KIIT_EMAIL_DOMAIN,
  OFFICE_ROLE,
} from "@kcf/contracts";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { config } from "../../config/env.js";
import { forbidden, unauthorized } from "../../shared/errors.js";
import {
  resolveScope,
  resolveUnitOfWork,
  type ScopeInput,
  type StoreInput,
  type UnitOfWork,
} from "../../uow.js";
import {
  authDbSchema,
  createAuthDrizzlePool,
} from "./auth.repository.js";
import type { Actor, AuthAdapter } from "./auth.types.js";

export async function invitedRole(store: ScopeInput, email: string) {
  return resolveScope(store).auth.findActiveInvitedRole(email);
}

function createBetterAuthInstance(
  authPool: ReturnType<typeof createAuthDrizzlePool>,
  uow: UnitOfWork,
) {
  return betterAuth({
    appName: "KCF Workspace",
    basePath: "/api/v1/auth",
    baseURL: config.BETTER_AUTH_URL,
    secret: config.BETTER_AUTH_SECRET,
    database: drizzleAdapter(authPool.db, {
      provider: "pg",
      schema: authDbSchema,
    }),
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
          defaultValue: "member",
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
            if (!user.emailVerified) {
              throw new APIError("FORBIDDEN", {
                message: "A verified Google email is required",
              });
            }
            const role = await uow.auth.findActiveInvitedRole(user.email);
            if (!role) {
              throw new APIError("FORBIDDEN", {
                message: "An active workspace invitation is required",
              });
            }
            if (role !== OFFICE_ROLE && !isKiitEmail(user.email)) {
              throw new APIError("FORBIDDEN", {
                message: `Workspace access is restricted to @${KIIT_EMAIL_DOMAIN} Google accounts`,
              });
            }
            return {
              data: { ...user, email: user.email.toLowerCase(), role },
            };
          },
          after: async (user) => {
            await uow.transaction(async (tx) => {
              await tx.auth.markInvitationAccepted(user.email);
              await tx.recordAudit(user.id, "accept-invitation", user.id);
            });
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const user = await uow.auth.findUserById(session.userId);
            if (!user || user.disabled || !isWorkspaceRole(user.role)) {
              throw new APIError("FORBIDDEN", {
                message: "Account disabled",
              });
            }
            if (user.role !== OFFICE_ROLE && !isKiitEmail(user.email)) {
              throw new APIError("FORBIDDEN", {
                message: `Workspace access is restricted to @${KIIT_EMAIL_DOMAIN} Google accounts`,
              });
            }
            return {
              data: { ...session, ipAddress: null, userAgent: null },
            };
          },
        },
      },
    },
  });
}

export function createAuth(
  store: StoreInput,
  databaseUrl = config.DATABASE_URL,
): AuthAdapter & { close: () => Promise<void> } {
  const uow = resolveUnitOfWork(store);
  let authPool: ReturnType<typeof createAuthDrizzlePool> | null = null;
  let instance: ReturnType<typeof createBetterAuthInstance> | null = null;

  function getAuth() {
    if (instance) return instance;
    authPool = createAuthDrizzlePool(
      databaseUrl,
      config.KCF_RUNTIME === "worker",
    );
    instance = createBetterAuthInstance(authPool, uow);
    return instance;
  }

  return {
    handler: (request: Request) => getAuth().handler(request),
    async close() {
      if (authPool) {
        await authPool.close();
        authPool = null;
        instance = null;
      }
    },
    async resolve(request: Request): Promise<Actor> {
      const result = await getAuth().api.getSession({
        headers: request.headers,
      });
      if (!result) {
        throw unauthorized("Sign in with an invited Google account");
      }
      const user = await uow.auth.findUserById(result.user.id);
      if (!user || user.disabled || !isWorkspaceRole(user.role)) {
        throw forbidden("Administrator access is disabled");
      }
      if (user.role !== OFFICE_ROLE && !isKiitEmail(user.email)) {
        throw forbidden(
          `Workspace access is restricted to @${KIIT_EMAIL_DOMAIN} Google accounts`,
        );
      }
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role as Actor["role"],
      };
    },
  };
}
