import type { Database } from "../../../../packages/db/src/index.js";
import { runOutboxOnce, cleanup } from "../modules/jobs/outbox.service.js";

export function startBackgroundWorkers(db: Database) {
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
  return () => {
    clearInterval(worker);
    clearInterval(retention);
  };
}
