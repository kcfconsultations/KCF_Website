import { z } from "zod";
import { conflict, notFound, unprocessable } from "../../shared/errors.js";
import { hashIp, rateLimit } from "../../shared/security.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";

const evaluateSimulatorSchema = z.strictObject({
  revisionId: z.string().uuid(),
  step: z.number().int().min(0),
  option: z.number().int().min(0),
});

export async function evaluateSimulatorAnswer(
  store: StoreInput,
  slug: string,
  rawInput: unknown,
  ip: string,
) {
  const uow = resolveUnitOfWork(store);
  await rateLimit(uow.security, `simulator:${hashIp(ip)}`, 120, 600);
  const input = evaluateSimulatorSchema.parse(rawInput);

  const row = (await uow.content.listPublished("simulator-case")).find(
    (r) => r.slug === slug && r.enabled,
  );
  if (!row) throw notFound("Scenario unavailable");
  if (row.revision_id !== input.revisionId) {
    throw conflict("This scenario changed; reload to start the new version");
  }
  const step = row.payload.steps[input.step];
  if (!step?.options[input.option]) {
    throw unprocessable("Invalid answer");
  }
  return {
    correct: step.options[input.option].correct,
    feedback: step.options[input.option].feedback,
    correctOption: step.options.findIndex((o: any) => o.correct),
    correctFeedback: step.options.find((o: any) => o.correct).feedback,
  };
}
