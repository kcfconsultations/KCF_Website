import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
dotenv.config({
  path: fileURLToPath(
    new URL(
      import.meta.url.includes("/dist/")
        ? "../../../../../../.env"
        : "../../../.env",
      import.meta.url,
    ),
  ),
  quiet: true,
});
import { z } from "zod";
const env = z
  .object({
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
    RESEND_API_KEY: z.string().default(""),
    EMAIL_FROM: z.string().default(""),
    TURNSTILE_SECRET_KEY: z
      .string()
      .default("1x0000000000000000000000000000000AA"),
    CLOUDFLARE_DEPLOY_HOOK: z.string().default(""),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  })
  .parse(process.env);
if (env.NODE_ENV === "production") {
  if (
    !process.env.DATABASE_URL ||
    env.DATABASE_URL.includes("local-development-only")
  )
    throw new Error(
      "Production requires an explicitly configured managed database",
    );
  for (const name of [
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
    "RESEND_API_KEY",
    "EMAIL_FROM",
    "CLOUDFLARE_DEPLOY_HOOK",
  ] as const)
    if (!env[name]) throw new Error(`Missing ${name}`);
  if (
    !env.BETTER_AUTH_URL.startsWith("https:") ||
    env.ALLOWED_ORIGINS.split(",").some(
      (v) => !v.trim().startsWith("https:"),
    ) ||
    env.BETTER_AUTH_SECRET.startsWith("local-only") ||
    env.IP_HASH_PEPPER.startsWith("local-only") ||
    env.TURNSTILE_SECRET_KEY.startsWith("1x000")
  )
    throw new Error(
      "Production requires HTTPS origins and unique security secrets",
    );
}
export const config = {
  ...env,
  origins: env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()),
};
