import { manualPointAdjustmentInput } from "@kcf/contracts";
import { notFound } from "../../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../../uow.js";
import type { Actor } from "../../auth/auth.types.js";
import { requireOwner } from "../../auth/authorization.js";

export async function adjustMemberPoints(
  store: StoreInput,
  actor: Actor,
  rawInput: unknown,
  now: Date = new Date(),
) {
  requireOwner(actor);
  const input = manualPointAdjustmentInput.parse(rawInput);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    const member = await tx.tasks.findMemberById(input.userId);
    if (!member) throw notFound("Member not found");

    const ledgerRow = await tx.tasks.insertPointLedger({
      userId: input.userId,
      assignmentId: null,
      points: input.points,
      periodMonth: input.periodMonth,
      sourceType: "manual_adjustment",
      actorId: actor.id,
      note: input.note,
      createdAt: now,
    });

    await tx.recordAudit(
      actor.id,
      "adjust-member-points",
      input.userId,
      null,
      {
        ledgerId: ledgerRow.id,
        points: input.points,
        periodMonth: input.periodMonth,
        note: input.note,
      },
      actor.ipHash ?? null,
    );

    return ledgerRow;
  });
}
