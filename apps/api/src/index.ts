import { createDatabase } from "../../../packages/db/src/index.js";
import { createApp } from "./app.js";
import { createAuth } from "./modules/auth/auth.service.js";
import { config } from "./config/env.js";
import { startBackgroundWorkers } from "./workers/background.js";
const db = createDatabase(config.DATABASE_URL);
const auth = createAuth(db);
const app = createApp(db, auth);
const server = app.listen(config.PORT, "0.0.0.0", () =>
  console.log(`KCF API listening on ${config.PORT}`),
);
const stopWorkers = startBackgroundWorkers(db);
async function stop() {
  stopWorkers();
  server.close(async () => {
    await auth.close();
    await db.close();
    process.exit(0);
  });
}
process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());
