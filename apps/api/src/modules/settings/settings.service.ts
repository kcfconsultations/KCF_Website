import {
  draftInput,
  entryInput,
  singletonTypes,
  validateContent,
  type ContentType,
} from "@kcf/contracts";
import templates from "../../db/seed-content.json" with { type: "json" };
import { conflict, notFound, unprocessable } from "../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireOwner } from "../auth/authorization.js";
import { validateSymbols } from "../ticker/ticker.service.js";
import { persistDraftRevision } from "../content/services/content.drafts.service.js";
import { checkEdit, checkWritable } from "../content/services/content.policy.js";
import {
  changeContentLifecycle,
  contentHistory,
  publishContent,
} from "../content/services/content.service.js";

export const SETTINGS_TYPES = new Set<string>([
  "site-settings",
  "ticker-config",
  "radar-hotspot",
]);

export { checkEdit } from "../content/services/content.policy.js";

async function requireSettingsEntry(store: StoreInput, id: string) {
  const type = await resolveUnitOfWork(store).content.findEntryTypeById(id);
  if (!type || !SETTINGS_TYPES.has(type)) {
    throw notFound("Settings entry not found");
  }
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
  if (singletonTypes.has(input.type as ContentType) && !input.enabled) {
    throw unprocessable(
      "Required settings must remain enabled; use section-specific controls",
    );
  }
  const uow = resolveUnitOfWork(store);

  return uow.transaction(async (tx) => {
    if (singletonTypes.has(input.type as ContentType)) {
      await tx.content.acquireSingletonLock(input.type);
      if (await tx.content.entryExistsByType(input.type)) {
        throw conflict("This setting already exists");
      }
    }
    const entry = await tx.content.insertEntry(input.type, input.slug);
    return persistDraftRevision(
      tx,
      actor,
      entry,
      1,
      { payload, order: input.order, enabled: input.enabled },
      "create-draft-setting",
    );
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
    checkWritable(entry, "Settings entry");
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
    if (singletonTypes.has(entry.type as ContentType) && !input.enabled) {
      throw unprocessable(
        "Required settings must remain enabled; use section-specific controls",
      );
    }

    const version = entry.version + 1;
    return persistDraftRevision(
      tx,
      actor,
      entry,
      version,
      { payload, order: input.order, enabled: input.enabled },
      "update-draft-setting",
    );
  });
}

export async function publishSetting(
  store: StoreInput,
  actor: Actor,
  id: string,
  input: { expectedVersion: number; revisionId?: string },
  action: "publish" | "unpublish" | "rollback",
) {
  await requireSettingsEntry(store, id);
  return publishContent(store, actor, id, input, action);
}

export async function changeSettingLifecycle(
  store: StoreInput,
  actor: Actor,
  id: string,
  expectedVersion: number,
  action: "archive" | "unarchive" | "delete" | "restore",
) {
  await requireSettingsEntry(store, id);
  return changeContentLifecycle(store, actor, id, expectedVersion, action);
}

export async function settingHistory(
  store: StoreInput,
  actor: Actor,
  id: string,
) {
  await requireSettingsEntry(store, id);
  return contentHistory(store, actor, id);
}

export function getSettingsTemplates() {
  return templates.filter((t) => SETTINGS_TYPES.has(t.type));
}
