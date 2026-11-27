import { z } from "zod";

const env = z
  .object({
    KCF_RUNTIME: z.enum(["node", "worker"]).default("node"),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().default(3001),
    DATABASE_URL: z
      .string()
      .default("postgresql://kcf:local-development-only@localhost:5432/kcf"),
    BETTER_AUTH_URL: z.string().url().default("http://localhost:3001"),
    BETTER_AUTH_SECRET: z
      .string()
      .min(32)
      .default("local-only-change-this-secret-before-deploying"),
    IP_HASH_PEPPER: z
      .string()
      .min(32)
      .default("local-only-pepper-change-before-deploying"),
    ALLOWED_ORIGINS: z
      .string()
      .default("http://localhost:5173,http://127.0.0.1:5173"),
    GOOGLE_CLIENT_ID: z.string().default(""),
    GOOGLE_CLIENT_SECRET: z.string().default(""),
    CLOUDINARY_CLOUD_NAME: z.string().default(""),
    CLOUDINARY_API_KEY: z.string().default(""),
    CLOUDINARY_API_SECRET: z.string().default(""),
    GMAIL_CLIENT_ID: z.string().default(""),
    GMAIL_CLIENT_SECRET: z.string().default(""),
    GMAIL_REFRESH_TOKEN: z.string().default(""),
    GMAIL_SENDER_EMAIL: z
      .union([z.string().email(), z.literal("")])
      .default(""),
    INQUIRY_NOTIFICATION_EMAIL: z
      .union([z.string().email(), z.literal("")])
      .default(""),
    ADMIN_APP_URL: z.string().url().default("http://localhost:5173/admin"),
    TURNSTILE_SECRET_KEY: z
      .string()
      .default("1x0000000000000000000000000000000AA"),
    CLOUDFLARE_DEPLOY_HOOK: z.string().default(""),
    FINNHUB_API_KEY: z.string().default(""),
    KCF_RELEASE_SHA: z
      .union([z.string().regex(/^[0-9a-f]{40}$/), z.literal("development")])
      .default("development"),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  })
  .parse(process.env);

if (env.NODE_ENV === "production") {
  if (
    env.KCF_RUNTIME === "node" &&
    (!process.env.DATABASE_URL ||
      env.DATABASE_URL.includes("local-development-only"))
  ) {
    throw new Error(
      "Production requires an explicitly configured managed database",
    );
  }
  for (const name of [
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
    "GMAIL_CLIENT_ID",
    "GMAIL_CLIENT_SECRET",
    "GMAIL_REFRESH_TOKEN",
    "GMAIL_SENDER_EMAIL",
    "CLOUDFLARE_DEPLOY_HOOK",
  ] as const) {
    if (!env[name]) throw new Error(`Missing ${name}`);
  }
  if (
    !env.BETTER_AUTH_URL.startsWith("https:") ||
    !env.ADMIN_APP_URL.startsWith("https:") ||
    env.ALLOWED_ORIGINS.split(",").some(
      (v) => !v.trim().startsWith("https:"),
    ) ||
    env.BETTER_AUTH_SECRET.startsWith("local-only") ||
    env.IP_HASH_PEPPER.startsWith("local-only") ||
    env.TURNSTILE_SECRET_KEY.startsWith("1x000")
  ) {
    throw new Error(
      "Production requires HTTPS origins and unique security secrets",
    );
  }
}

const adminUrl = new URL(env.ADMIN_APP_URL);
if (
  !["http:", "https:"].includes(adminUrl.protocol) ||
  adminUrl.username ||
  adminUrl.password ||
  adminUrl.search ||
  adminUrl.hash ||
  adminUrl.pathname.replace(/\/$/, "") !== "/admin" ||
  !env.ALLOWED_ORIGINS.split(",").some(
    (origin) => origin.trim() === adminUrl.origin,
  )
) {
  throw new Error(
    "ADMIN_APP_URL must be an allowed frontend origin followed by /admin",
  );
}

export const config = {
  ...env,
  origins: env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()),
};
