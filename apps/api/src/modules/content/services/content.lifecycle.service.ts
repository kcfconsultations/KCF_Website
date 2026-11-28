import {
  validateContent,
  type ContentType,
  type PublishRequest,
} from "@kcf/contracts";
import { conflict, notFound, unprocessable } from "../../../shared/errors.js";
import {
  resolveScope,
  resolveUnitOfWork,
  type ScopeInput,
  type StoreInput,
} from "../../../uow.js";
import type { Actor } from "../../auth/auth.types.js";
import { requireOwner } from "../../auth/authorization.js";
import { checkEdit, checkWritable } from "./content.policy.js";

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

export async function publishContent(
  store: StoreInput,
  actor: Actor,
  id: string,
  input: PublishRequest,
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
      (action === "unpublish" ||
        !revision.enabled ||
        !(revision.payload as { enabled: boolean }).enabled)
    ) {
      throw unprocessable("The home route must stay enabled");
    }
    await tx.content.archivePublishedRevisions(id);
    const version = entry.version + 1;
    const email = await tx.content.findActorEmail(actor.id);
    const authorEmail =
      revision.author_email ??
      (revision.author
        ? await tx.content.findActorEmail(revision.author)
        : null);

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
    const updated = await tx.content.findAdminEntryById(id);
    return { id, version, entry: updated };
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
      throw unprocessable("Only collection entries can be archived or deleted");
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
    const updated = await tx.content.findAdminEntryById(id);
    return {
      id,
      version,
      archived_at: changed.archived_at,
      deleted_at: changed.deleted_at,
      permanentlyDeleted: false,
      entry: updated,
    };
  });
}

export async function mediaReferences(store: ScopeInput, url: string) {
  return resolveScope(store).content.findMediaReferences(url);
}
