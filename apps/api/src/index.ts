import { createDatabase } from "../../../packages/db/src/index.js";
import { createApp } from "./app.js";
import { createAuth } from "./auth.js";
import { config } from "./config.js";
import { runOutboxOnce, cleanup } from "./outbox.js";
const db = createDatabase(config.DATABASE_URL);
const auth = createAuth(db);
const app = createApp(db, auth);
const server = app.listen(config.PORT, "0.0.0.0", () =>
  console.log(`KCF API listening on ${config.PORT}`),
);
let working = false;
const worker = setInterval(async () => {
  if (working) return;
  working = true;
  try {
    for (let i = 0; i < 5; i++) if (!(await runOutboxOnce(db))) break;
  } catch {
    console.error("Outbox database unavailable");
  } finally {
    working = false;
  }
}, 5000);
const retention = setInterval(() => {
  void cleanup(db).catch(() => console.error("Retention cleanup failed"));
}, 3600000);
async function stop() {
  clearInterval(worker);
  clearInterval(retention);
  server.close(async () => {
    await auth.close();
    await db.close();
    process.exit(0);
  });
}
process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());
