import { randomUUID } from "node:crypto";
import { z } from "zod";
import { mediaInput } from "@kcf/contracts";
import { config } from "../../config/env.js";
import { cloudinary } from "../../integrations/cloudinary.js";
import {
  conflict,
  notFound,
  serviceUnavailable,
  unprocessable,
} from "../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireOwner } from "../auth/authorization.js";

const updateMediaMetadataSchema = z.strictObject({
  alt: z.string().trim().min(1).max(500),
  caption: z.string().max(2000),
});

const CLOUDINARY_MIME_BY_FORMAT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

export async function listMedia(store: StoreInput) {
  return resolveUnitOfWork(store).media.listActive(500);
}

export async function signUpload(
  store: StoreInput,
  actor: Actor,
  body: unknown,
) {
  const input = mediaInput.parse(body);
  if (!config.CLOUDINARY_API_SECRET) {
    throw serviceUnavailable("Media provider is not configured");
  }
  const uow = resolveUnitOfWork(store);
  const publicId = `kcf/${randomUUID()}`;
  const row = await uow.media.insertPending({
    publicId,
    name: input.name,
    mimeType: input.mimeType,
    bytes: input.bytes,
    alt: input.alt,
    caption: input.caption,
    uploader: actor.id,
  });
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: publicId,
    overwrite: false,
    allowed_formats: "jpg,jpeg,png,webp,avif",
  };
  return {
    asset: row,
    params,
    signature: cloudinary.utils.api_sign_request(
      params,
      config.CLOUDINARY_API_SECRET,
    ),
    apiKey: config.CLOUDINARY_API_KEY,
    cloudName: config.CLOUDINARY_CLOUD_NAME,
  };
}

export async function completeUpload(
  store: StoreInput,
  actor: Actor,
  id: string,
) {
  const uow = resolveUnitOfWork(store);
  const row = await uow.media.findActiveById(id);
  if (!row) throw notFound("Upload not found");
  if (row.uploader !== actor.id) requireOwner(actor);

  const resource = await cloudinary.api.resource(row.public_id, {
    resource_type: "image",
  });
  const detectedMime = CLOUDINARY_MIME_BY_FORMAT[resource.format];
  if (
    !detectedMime ||
    resource.bytes > 10485760 ||
    detectedMime !== row.mime_type
  ) {
    await cloudinary.uploader.destroy(row.public_id, { invalidate: true });
    throw unprocessable(
      "Uploaded media does not match the allowed format or size",
    );
  }

  return uow.transaction(async (tx) => {
    const updated = await tx.media.markReady(id, {
      url: resource.secure_url,
      bytes: resource.bytes,
      width: resource.width,
      height: resource.height,
    });
    if (!updated) throw conflict("Upload was removed");
    await tx.recordAudit(
      actor.id,
      "complete-media",
      id,
      null,
      { url: resource.secure_url },
      actor.ipHash,
    );
    return updated;
  });
}

export async function getMediaReferences(store: StoreInput, id: string) {
  const uow = resolveUnitOfWork(store);
  const row = await uow.media.findUrlById(id);
  if (!row) throw notFound("Media not found");
  return row.url ? uow.content.findMediaReferences(row.url) : [];
}

export async function updateMediaMetadata(
  store: StoreInput,
  actor: Actor,
  id: string,
  rawInput: unknown,
) {
  const input = updateMediaMetadataSchema.parse(rawInput);
  const uow = resolveUnitOfWork(store);
  return uow.transaction(async (tx) => {
    const before = await tx.media.findActiveForUpdate(id);
    if (!before) throw notFound("Media not found");
    const after = await tx.media.updateMetadata(id, input);
    await tx.recordAudit(
      actor.id,
      "edit-media",
      id,
      before,
      after,
      actor.ipHash,
    );
    return after;
  });
}

export async function deleteMedia(store: StoreInput, actor: Actor, id: string) {
  requireOwner(actor);
  const uow = resolveUnitOfWork(store);
  await uow.transaction(async (tx) => {
    const row = await tx.media.findForUpdate(id);
    if (!row) throw notFound("Media not found");
    if (
      row.url &&
      (await tx.content.findMediaReferences(row.url)).length > 0
    ) {
      throw conflict(
        "Media is referenced by content history; replace or retain it",
      );
    }
    await tx.media.markDeleted(id);
    await tx.enqueueJob("media-delete", { publicId: row.public_id });
    await tx.recordAudit(actor.id, "delete-media", id, row, null, actor.ipHash);
  });
}
