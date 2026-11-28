import { createDatabase } from "./db/index.js";
import { createApp } from "./app.node.js";
import { config } from "./config/env.js";
import { createAuth } from "./modules/auth/auth.service.js";
import { createUnitOfWork } from "./uow.js";

const db = createDatabase(config.DATABASE_URL);
const uow = createUnitOfWork(db);
const auth = createAuth(uow);
const app = createApp(uow, auth);

const server = app.listen(config.PORT, "0.0.0.0", () => {
  console.log(`KCF API listening on ${config.PORT}`);
  if (
    config.NODE_ENV !== "production" &&
    !/^[123]x0000/.test(config.TURNSTILE_SECRET_KEY)
  ) {
    console.warn(
      "Warning: TURNSTILE_SECRET_KEY in local .env is not a Cloudflare test key (1x0000...AA). Use test keys locally so localhost widgets are not rejected.",
    );
  }
});

async function stop() {
  server.close(async () => {
    await auth.close?.();
    await db.close();
    process.exit(0);
  });
}

process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());
