import { Hono } from "hono";
import {
  type Database,
  HttpError,
} from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { hashIp, rateLimit } from "../../shared/security.js";
import { published } from "../content/content.service.js";
import type { ApiEnv } from "../../http/types.js";
import { requestIp } from "../../http/types.js";

export function createSimulatorRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.post("/simulators/:slug/evaluate", async (c) => {
    c.header("Cache-Control", "no-store");
    await rateLimit(
      db,
      `simulator:${hashIp(requestIp(c.req.raw))}`,
      120,
      600,
    );
    const input = z
      .strictObject({
        revisionId: z.string().uuid(),
        step: z.number().int().min(0),
        option: z.number().int().min(0),
      })
      .parse(await c.req.json());
    const row = (await published(db, "simulator-case")).find(
      (r) => r.slug === c.req.param("slug") && r.enabled,
    );
    if (!row) throw new HttpError(404, "Scenario unavailable");
    if (row.revision_id !== input.revisionId)
      throw new HttpError(
        409,
        "This scenario changed; reload to start the new version",
      );
    const step = row.payload.steps[input.step];
    if (!step?.options[input.option])
      throw new HttpError(422, "Invalid answer");
    return c.json({
      correct: step.options[input.option].correct,
      feedback: step.options[input.option].feedback,
      correctOption: step.options.findIndex((o: any) => o.correct),
      correctFeedback: step.options.find((o: any) => o.correct).feedback,
    });
  });
  return router;
}
