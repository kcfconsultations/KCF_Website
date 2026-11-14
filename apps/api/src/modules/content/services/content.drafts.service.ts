import {
  draftInput,
  entryInput,
  singletonTypes,
  validateContent,
  type ContentType,
} from "@kcf/contracts";
import { conflict, unprocessable } from "../../../shared/errors.js";
import {
  resolveUnitOfWork,
  type StoreInput,
  type TransactionalScope,
} from "../../../uow.js";
import type { Actor } from "../../auth/auth.types.js";
import type { ContentEntryRecord } from "../repositories/content.repository.js";
import { checkEdit, checkWritable } from "./content.policy.js";
import { validateSymbols } from "../../ticker/ticker.service.js";

type DraftInput = {
  type?: string;
  slug?: string;
  payload: unknown;
  order: number;
  enabled: boolean;
  expectedVersion?: number;
};

export async function persistDraftRevision(
  tx: TransactionalScope,
  actor: Actor,
  entry: ContentEntryRecord,
  version: number,
  input: { payload: unknown; order: number; enabled: boolean },
  auditAction: string,
) {
  await tx.content.updateEntryVersion(entry.id, version);
  const actorEmail = await tx.content.findActorEmail(actor.id);
  const revision = await tx.content.insertDraftRevision({
    entryId: entry.id,
    version,
    payload: input.payload,
    order: input.order,
    enabled: input.enabled,
    actorId: actor.id,
    actorEmail,
  });
  await tx.recordAudit(
    actor.id,
    auditAction,
    entry.id,
    null,
    { revisionId: revision.id, version },
    actor.ipHash,
  );
  return { ...entry, version, revision };
}

export async function saveContent(
  store: StoreInput,
  actor: Actor,
  input: DraftInput,
  id?: string,
) {
  const uow = resolveUnitOfWork(store);
  return uow.transaction(async (tx) => {
    let entry: ContentEntryRecord | undefined;
    if (id) {
      entry = await tx.content.findEntryForUpdate(id);
      checkWritable(entry);
      if (entry.version !== input.expectedVersion) {
        throw conflict("Content changed; reload before saving");
      }
    }
    const type = (entry?.type || input.type) as ContentType;
    checkEdit(actor, type);
    const payload = validateContent(type, input.payload);

    if (type === "member") {
      const memberPayload = payload as { memberType?: string };
      if (memberPayload.memberType === "fic") {
        await tx.content.acquireSingletonLock("member-fic-singleton");
        const existingFic = await tx.content.findActiveFicMember(entry?.id);
        if (existingFic) {
          throw conflict(
            "A Faculty in Charge (FIC) member already exists. Only one FIC is permitted.",
          );
        }
      }
    }
    if (singletonTypes.has(type) && !input.enabled) {
      throw unprocessable(
        "Required settings must remain enabled; use section-specific controls",
      );
    }
    if (
      type === "page" &&
      (entry?.slug || input.slug) !== (payload as { id: string }).id
    ) {
      throw unprocessable("Page slug must match its fixed ID");
    }
    if (!id) {
      if (singletonTypes.has(type)) {
        await tx.content.acquireSingletonLock(type);
        if (await tx.content.entryExistsByType(type)) {
          throw conflict("This content type already exists");
        }
      }
      entry = await tx.content.insertEntry(type, input.slug!);
    }
    const resolvedEntry = entry!;
    const version = id ? resolvedEntry.version + 1 : 1;
    return persistDraftRevision(
      tx,
      actor,
      resolvedEntry,
      version,
      { payload, order: input.order, enabled: input.enabled },
      "save-draft",
    );
  });
}

export async function createDraftContent(
  store: StoreInput,
  actor: Actor,
  rawInput: unknown,
) {
  const input = entryInput.parse(rawInput);
  if (input.type === "ticker-config") validateSymbols(input.payload);
  return saveContent(store, actor, input);
}

export async function updateDraftContent(
  store: StoreInput,
  actor: Actor,
  id: string,
  rawInput: unknown,
) {
  const input = draftInput.parse(rawInput);
  const uow = resolveUnitOfWork(store);
  const entryType = await uow.content.findEntryTypeById(id);
  if (entryType === "ticker-config") validateSymbols(input.payload);
  return saveContent(uow, actor, input, id);
}
