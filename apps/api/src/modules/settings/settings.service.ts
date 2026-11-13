import {
  draftInput,
  entryInput,
  singletonTypes,
  validateContent,
  type ContentType,
} from "@kcf/contracts";
import templates from "../../db/seed-content.json" with { type: "json" };
import { conflict, notFound, unprocessable } from "../../shared/errors.js";
import {
  resolveUnitOfWork,
  type StoreInput,
} from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireOwner } from "../auth/authorization.js";
import { validateSymbols } from "../ticker/ticker.service.js";
import type { ContentEntryRecord } from "../content/content.repository.js";
import {
  changeContentLifecycle,
  contentHistory,
  publishContent,
} from "../content/content.service.js";

export const SETTINGS_TYPES = new Set<string>([
  "site-settings",
  "ticker-config",
  "radar-hotspot",
]);

function checkWritable(
  entry: ContentEntryRecord | undefined,
): asserts entry is ContentEntryRecord {
  if (!entry || entry.deleted_at) {
    throw notFound("Settings entry not found");
  }
  if (entry.archived_at) {
    throw conflict(
      "Restore this entry from the archive before editing or publishing",
    );
  }
}

export function checkEdit(actor: Actor, type: string) {
  if (type === "site-settings") requireOwner(actor);
}

export async function listAdminSettings(
  store: StoreInput,
  actor: Actor,
  includeDeleted: boolean,
) {
  if (includeDeleted) requireOwner(actor);
  return resolveUnitOfWork(store).content.listAdminEntries(
    includeDeleted,
    Array.from(SETTINGS_TYPES),
  );
}

export async function createDraftSetting(
  store: StoreInput,
  actor: Actor,
  body: unknown,
) {
  const input = entryInput.parse(body);
  if (!SETTINGS_TYPES.has(input.type)) {
    throw unprocessable("Invalid settings type");
  }
  checkEdit(actor, input.type);

  if (input.type === "ticker-config") {
    await validateSymbols(input.payload);
  }

  const payload = validateContent(input.type as ContentType, input.payload);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    if (singletonTypes.has(input.type as ContentType)) {
      await tx.content.acquireSingletonLock(input.type);
      if (await tx.content.entryExistsByType(input.type)) {
        throw conflict("This setting already exists");
      }
    }
    const entry = await tx.content.insertEntry(input.type, input.slug);
    await tx.content.updateEntryVersion(entry.id, 1);
    const actorEmail = await tx.content.findActorEmail(actor.id);
    const revision = await tx.content.insertDraftRevision({
      entryId: entry.id,
      version: 1,
      payload,
      order: input.order,
      enabled: input.enabled,
      actorId: actor.id,
      actorEmail,
    });
    await tx.recordAudit(
      actor.id,
      "create-draft-setting",
      entry.id,
      null,
      { revisionId: revision.id, version: 1 },
      actor.ipHash,
    );
    return { ...entry, version: 1, revision };
  });
}

export async function updateDraftSetting(
  store: StoreInput,
  actor: Actor,
  id: string,
  body: unknown,
) {
  const input = draftInput.parse(body);
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    const entry = await tx.content.findEntryForUpdate(id);
    checkWritable(entry);
    if (!SETTINGS_TYPES.has(entry.type)) {
      throw unprocessable("Invalid settings type");
    }
    checkEdit(actor, entry.type);

    if (entry.type === "ticker-config") {
      await validateSymbols(input.payload);
    }

    const payload = validateContent(entry.type as ContentType, input.payload);
    if (entry.version !== input.expectedVersion) {
      throw conflict("Settings changed; reload before saving");
    }

    const version = entry.version + 1;
    await tx.content.updateEntryVersion(id, version);
    const actorEmail = await tx.content.findActorEmail(actor.id);
    const revision = await tx.content.insertDraftRevision({
      entryId: id,
      version,
      payload,
      order: input.order,
      enabled: input.enabled,
      actorId: actor.id,
      actorEmail,
    });
    await tx.recordAudit(
      actor.id,
      "update-draft-setting",
      id,
      null,
      { revisionId: revision.id, version },
      actor.ipHash,
    );
    return { ...entry, version, revision };
  });
}

export async function publishSetting(
  store: StoreInput,
  actor: Actor,
  id: string,
  input: { expectedVersion: number; revisionId?: string },
  action: "publish" | "unpublish" | "rollback",
) {
  return publishContent(store, actor, id, input, action);
}

export async function changeSettingLifecycle(
  store: StoreInput,
  actor: Actor,
  id: string,
  expectedVersion: number,
  action: "archive" | "unarchive" | "delete" | "restore",
) {
  return changeContentLifecycle(store, actor, id, expectedVersion, action);
}

export async function settingHistory(
  store: StoreInput,
  actor: Actor,
  id: string,
) {
  return contentHistory(store, actor, id);
}

export function getSettingsTemplates() {
  return templates.filter((t) => SETTINGS_TYPES.has(t.type));
}
