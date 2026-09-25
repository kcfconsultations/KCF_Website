import { createDatabase } from "../../../packages/db/src/index.js";
import { createApp } from "./app.node.js";
import { createAuth } from "./modules/auth/auth.service.js";
import { config } from "./config/env.js";
const db = createDatabase(config.DATABASE_URL);
const auth = createAuth(db);
const app = createApp(db, auth);
const server = app.listen(config.PORT, "0.0.0.0", () =>
  console.log(`KCF API listening on ${config.PORT}`),
);
async function stop() {
  server.close(async () => {
    await auth.close?.();
    await db.close();
    process.exit(0);
  });
}
process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());
