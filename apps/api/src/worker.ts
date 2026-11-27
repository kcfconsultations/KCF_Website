import { createRequestDatabase } from "./db/index.js";
import { createHonoApp } from "./app.js";
import { createAuth } from "./modules/auth/auth.service.js";
import { cleanup, processOutboxBatch } from "./modules/jobs/jobs.service.js";
import { createUnitOfWork, type UnitOfWork } from "./uow.js";

interface WorkerBindings {
  HYPERDRIVE: { connectionString: string };
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface ScheduledEvent {
  cron: string;
}

async function withUnitOfWork<T>(
  env: WorkerBindings,
  operation: (uow: UnitOfWork) => Promise<T>,
) {
  const database = await createRequestDatabase(env.HYPERDRIVE.connectionString);
  const uow = createUnitOfWork(database);
  try {
    return await operation(uow);
  } finally {
    await database.close();
  }
}

async function drainOutbox(env: WorkerBindings, limit: number) {
  return withUnitOfWork(env, (uow) => processOutboxBatch(uow, limit));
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
    const uow = createUnitOfWork(database);
    const auth = createAuth(uow, env.HYPERDRIVE.connectionString);
    try {
      const response = await createHonoApp(uow, auth).fetch(request);
      if (
        response.status < 400 &&
        !["GET", "HEAD", "OPTIONS"].includes(request.method)
      ) {
        context.waitUntil(drainOutbox(env, 5));
      }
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
    ) {
      await withUnitOfWork(env, (uow) => cleanup(uow));
    } else {
      await drainOutbox(env, 25);
    }
  },
};
