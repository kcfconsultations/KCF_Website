import {
  draftInput,
  entryInput,
  publicPayload,
  singletonTypes,
  validateContent,
  type ContentType,
} from "@kcf/contracts";
import { conflict, notFound, unprocessable } from "../../shared/errors.js";
import {
  resolveScope,
  resolveUnitOfWork,
  type ScopeInput,
  type StoreInput,
} from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireOwner } from "../auth/authorization.js";
import { validateSymbols } from "../ticker/ticker.service.js";
import type { ContentEntryRecord } from "./content.repository.js";

const lifecycleTypes = new Set([
  "member",
  "team",
  "case-study",
  "simulator-case",
  "radar-hotspot",
]);

const STATIC_PUBLIC_MEDIA_URLS = new Set([
  "/kcf-logo.png",
  "/kcf-social-card.png",
  "https://kcfkiit.in/kcf-logo.png",
  "https://kcfkiit.in/kcf-social-card.png",
]);

function checkWritable(
  entry: ContentEntryRecord | undefined,
): asserts entry is ContentEntryRecord {
  if (!entry || entry.deleted_at) {
    throw notFound("Content not found");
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

export async function published(
  store: ScopeInput,
  type?: string,
): Promise<any[]> {
  return resolveScope(store).content.listPublished(type);
}

export async function publicEntries(store: ScopeInput, type?: string) {
  return (await published(store, type))
    .filter((r) => r.enabled)
    .map((r) => ({ ...r, payload: publicPayload(r.type, r.payload) }));
}

export async function checkMedia(store: ScopeInput, payload: unknown) {
  const scope = resolveScope(store);
  const values: string[] = [];
  const visit = (v: unknown, key = "") => {
    if (
      typeof v === "string" &&
      ["logoUrl", "socialImageUrl", "photo", "cover"].includes(key)
    ) {
      values.push(v);
    } else if (v && typeof v === "object") {
      Object.entries(v).forEach(([k, x]) => visit(x, k));
    }
  };
  visit(payload);
  for (const value of values) {
    if (!value || STATIC_PUBLIC_MEDIA_URLS.has(value)) continue;
    const valid = await scope.media.hasReadyAccessibleAssetWithAlt(value);
    if (!valid) {
      throw unprocessable("Select a completed media asset with alt text");
    }
  }
}

export async function saveContent(
  store: StoreInput,
  actor: Actor,
  input: any,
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
    if (type === "page" && (entry?.slug || input.slug) !== (payload as any).id) {
      throw unprocessable("Page slug must match its fixed ID");
    }
    if (!id) {
      if (singletonTypes.has(type)) {
        await tx.content.acquireSingletonLock(type);
        if (await tx.content.entryExistsByType(type)) {
          throw conflict("This content type already exists");
        }
      }
      entry = await tx.content.insertEntry(type, input.slug);
    }
    const resolvedEntry = entry!;
    const version = id ? resolvedEntry.version + 1 : 1;
    await tx.content.updateEntryVersion(resolvedEntry.id, version);
    const actorEmail = await tx.content.findActorEmail(actor.id);
    const revision = await tx.content.insertDraftRevision({
      entryId: resolvedEntry.id,
      version,
      payload,
      order: input.order,
      enabled: input.enabled,
      actorId: actor.id,
      actorEmail,
    });
    await tx.recordAudit(
      actor.id,
      "save-draft",
      resolvedEntry.id,
      null,
      { revisionId: revision.id, version },
      actor.ipHash,
    );
    return { ...resolvedEntry, version, revision };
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

export async function publishContent(
  store: StoreInput,
  actor: Actor,
  id: string,
  input: any,
  action: "publish" | "unpublish" | "rollback" = "publish",
) {
  const uow = resolveUnitOfWork(store);
  return uow.transaction(async (tx) => {
    const entry = await tx.content.findEntryForUpdate(id);
    checkWritable(entry);
    checkEdit(actor, entry.type);
    if (action === "rollback") requireOwner(actor);
    if (entry.version !== input.expectedVersion) {
      throw conflict("Content changed; reload before publishing");
    }
    const old = await tx.content.findPublishedRevision(id);
    const revision = await tx.content.findTargetRevision(
      id,
      input.revisionId || undefined,
    );
    if (!revision) throw notFound("Revision not found");
    if (action !== "unpublish") {
      validateContent(entry.type as ContentType, revision.payload);
      await checkMedia(tx, revision.payload);
    }
    if (
      action === "unpublish" &&
      [
        "site-settings",
        "home",
        "case-page",
        "member-page",
        "connect-page",
        "ticker-config",
      ].includes(entry.type)
    ) {
      throw unprocessable(
        "Required singleton content cannot be unpublished; use its enable controls",
      );
    }
    if (
      entry.type === "page" &&
      entry.slug === "home" &&
      (action === "unpublish" || !revision.enabled || !revision.payload.enabled)
    ) {
      throw unprocessable("The home route must stay enabled");
    }
    await tx.content.archivePublishedRevisions(id);
    const version = entry.version + 1;
    const email = await tx.content.findActorEmail(actor.id);
    const authorEmail =
      revision.author_email ??
      (revision.author ? await tx.content.findActorEmail(revision.author) : null);

    await tx.content.insertLifecycleRevision({
      entryId: id,
      version,
      payload: revision.payload,
      ordering: revision.ordering,
      enabled: revision.enabled,
      status: action === "unpublish" ? "unpublished" : "published",
      author: revision.author,
      authorEmail,
      publisher: action === "unpublish" ? null : actor.id,
      publisherEmail: action === "unpublish" ? null : email,
      actor: actor.id,
      actorEmail: email,
      action,
      sourceRevisionId: revision.id,
    });
    await tx.content.updateEntryVersion(id, version);
    await tx.recordAudit(
      actor.id,
      action,
      id,
      old?.payload || null,
      action === "unpublish" ? null : revision.payload,
      actor.ipHash,
    );
    // Every build embeds a public fallback snapshot; refresh it on any publication.
    await tx.enqueueJob("deploy", {});
    return { id, version };
  });
}

export async function contentHistory(
  store: StoreInput,
  actor: Actor,
  id: string,
) {
  const uow = resolveUnitOfWork(store);
  const entry = await uow.content.findEntryDeletedState(id);
  if (!entry) throw notFound("Content not found");
  if (entry.deleted_at) requireOwner(actor);
  return uow.content.listRevisionsWithAttribution(id);
}

export async function changeContentLifecycle(
  store: StoreInput,
  actor: Actor,
  id: string,
  expectedVersion: number,
  action: "archive" | "unarchive" | "delete" | "restore",
) {
  if (action === "delete" || action === "restore") requireOwner(actor);
  const uow = resolveUnitOfWork(store);
  return uow.transaction(async (tx) => {
    const entry = await tx.content.findEntryForUpdate(id);
    if (!entry) {
      throw notFound("Content not found");
    }
    if (!lifecycleTypes.has(entry.type)) {
      throw unprocessable(
        "Only collection entries can be archived or deleted",
      );
    }
    if (entry.version !== expectedVersion) {
      throw conflict("Content changed; reload before continuing");
    }
    if ((action === "archive" || action === "unarchive") && entry.deleted_at) {
      throw notFound("Content not found");
    }
    if (
      action !== "delete" &&
      action !== "restore" &&
      Boolean(entry.archived_at) === (action === "archive")
    ) {
      throw conflict(
        action === "archive"
          ? "This entry is already archived"
          : "This entry is not archived",
      );
    }
    if (action === "restore" && !entry.deleted_at) {
      throw conflict("This entry is not deleted");
    }

    if (action === "delete" && entry.deleted_at) {
      await tx.content.deleteEntryPermanently(id);
      await tx.enqueueJob("deploy", {});
      await tx.recordAudit(
        actor.id,
        "permanent-delete-content",
        id,
        {
          archivedAt: entry.archived_at,
          deletedAt: entry.deleted_at,
          version: entry.version,
        },
        null,
        actor.ipHash,
      );
      return {
        id,
        version: entry.version,
        permanentlyDeleted: true,
      };
    }

    const version = entry.version + 1;
    const changed = await tx.content.updateEntryLifecycle(id, version, action);
    if (action === "delete" || action === "archive") {
      // Retain every revision, including attribution. Remove the live revision
      // from publication and rebuild static public pages in the same transaction.
      await tx.content.archivePublishedRevisions(id);
      await tx.enqueueJob("deploy", {});
    }
    await tx.recordAudit(
      actor.id,
      `${action}-content`,
      id,
      {
        archivedAt: entry.archived_at,
        deletedAt: entry.deleted_at,
        version: entry.version,
      },
      {
        archivedAt: changed.archived_at,
        deletedAt: changed.deleted_at,
        version,
      },
      actor.ipHash,
    );
    return {
      id,
      version,
      archived_at: changed.archived_at,
      deleted_at: changed.deleted_at,
      permanentlyDeleted: false,
    };
  });
}

export async function mediaReferences(store: ScopeInput, url: string) {
  return resolveScope(store).content.findMediaReferences(url);
}

export async function listAdminContent(
  store: StoreInput,
  actor: Actor,
  includeDeleted: boolean,
  types?: string[],
) {
  if (includeDeleted) requireOwner(actor);
  return resolveUnitOfWork(store).content.listAdminEntries(
    includeDeleted,
    types,
  );
}

export async function getPublicSiteBundle(store: ScopeInput) {
  const scope = resolveScope(store);
  const entries = await publicEntries(scope);
  const serialized = JSON.stringify(entries);
  const media = (await scope.media.listReadyPublicMedia()).filter((m) =>
    serialized.includes(JSON.stringify(m.url)),
  );
  return {
    entries: [
      ...entries,
      ...media.map((payload) => ({
        type: "media",
        slug: payload.url,
        order: 0,
        enabled: true,
        payload,
      })),
    ],
  };
}

export async function getPublicPageBySlug(store: ScopeInput, slug: string) {
  const entry = (await publicEntries(store, "page")).find(
    (p) => p.slug === slug && (p.payload as any)?.enabled,
  );
  if (!entry) throw notFound("Page not found");
  return entry;
}

export async function getPublicCasesBundle(store: ScopeInput) {
  const entries = (await publicEntries(store)).filter((e) =>
    ["case-study", "simulator-case", "case-page"].includes(e.type),
  );
  return { entries };
}

export async function searchPublicMembers(
  store: ScopeInput,
  filters: { q?: string; type?: string; team?: string; offset: number },
) {
  let entries = await publicEntries(store, "member");
  const q = String(filters.q || "")
    .slice(0, 200)
    .toLowerCase();
  if (q) {
    entries = entries.filter((e) =>
      JSON.stringify(e.payload).toLowerCase().includes(q),
    );
  }
  if (filters.type) {
    entries = entries.filter(
      (e) => (e.payload as any).memberType === filters.type,
    );
  }
  if (filters.team) {
    entries = entries.filter((e) =>
      (e.payload as any).teamSlugs.includes(filters.team),
    );
  }
  return {
    entries: entries.slice(filters.offset, filters.offset + 50),
    total: entries.length,
  };
}
