import { createRequestDatabase } from "../../../packages/db/src/index.js";
import { createHonoApp } from "./app.js";
import { createAuth } from "./modules/auth/auth.service.js";
import { processOutboxBatch } from "./modules/jobs/outbox.processor.js";
import { cleanup } from "./modules/jobs/retention.js";

interface WorkerBindings {
  HYPERDRIVE: { connectionString: string };
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface ScheduledEvent {
  cron: string;
}

async function withDatabase<T>(
  env: WorkerBindings,
  operation: (database: Awaited<
    ReturnType<typeof createRequestDatabase>
  >) => Promise<T>,
) {
  const database = await createRequestDatabase(
    env.HYPERDRIVE.connectionString,
  );
  try {
    return await operation(database);
  } finally {
    await database.close();
  }
}

async function drainOutbox(env: WorkerBindings, limit: number) {
  return withDatabase(env, (database) => processOutboxBatch(database, limit));
}

export default {
  async fetch(
    request: Request,
    env: WorkerBindings,
    context: WorkerExecutionContext,
  ) {
    const database = await createRequestDatabase(
      env.HYPERDRIVE.connectionString,
    );
    const auth = createAuth(database, env.HYPERDRIVE.connectionString);
    try {
      const response = await createHonoApp(database, auth).fetch(request);
      if (
        response.status < 400 &&
        !["GET", "HEAD", "OPTIONS"].includes(request.method)
      )
        context.waitUntil(drainOutbox(env, 5));
      return response;
    } finally {
      await auth.close?.();
      await database.close();
    }
  },

  async scheduled(event: ScheduledEvent, env: WorkerBindings) {
    if (
      event.cron === "0 1 * * SUN" ||
      event.cron === "0 1 * * 0" ||
      event.cron === "0 * * * *"
    )
      await withDatabase(env, (database) => cleanup(database));
    else await drainOutbox(env, 25);
  },
};
