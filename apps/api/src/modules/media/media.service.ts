import { randomUUID } from "node:crypto";
import { cloudinary } from "../../integrations/cloudinary.js";
import { mediaInput } from "../../../../../packages/contracts/src/index.js";
import {
  type Database,
  HttpError,
  audit,
  enqueue,
} from "../../../../../packages/db/src/index.js";
import { mediaReferences } from "../content/content.service.js";
import { requireOwner } from "../auth/authorization.js";
import type { Actor } from "../auth/auth.types.js";
import { config } from "../../config/env.js";
export async function signUpload(db: Database, actor: Actor, body: unknown) {
  const input = mediaInput.parse(body);
  if (!config.CLOUDINARY_API_SECRET)
    throw new HttpError(503, "Media provider is not configured");
  const publicId = `kcf/${randomUUID()}`;
  const row = (
    await db.query(
      "INSERT INTO media_assets(public_id,name,mime_type,bytes,alt,caption,uploader) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
      [
        publicId,
        input.name,
        input.mimeType,
        input.bytes,
        input.alt,
        input.caption,
        actor.id,
      ],
    )
  ).rows[0];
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
export async function completeUpload(db: Database, actor: Actor, id: string) {
  const row = (
    await db.query(
      "SELECT * FROM media_assets WHERE id=$1 AND deleted_at IS NULL",
      [id],
    )
  ).rows[0];
  if (!row) throw new HttpError(404, "Upload not found");
  if (row.uploader !== actor.id) requireOwner(actor);
  const resource = await cloudinary.api.resource(row.public_id, {
    resource_type: "image",
  });
  const mime: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    avif: "image/avif",
  };
  if (
    !mime[resource.format] ||
    resource.bytes > 10485760 ||
    mime[resource.format] !== row.mime_type
  ) {
    await cloudinary.uploader.destroy(row.public_id, { invalidate: true });
    throw new HttpError(
      422,
      "Uploaded media does not match the allowed format or size",
    );
  }
  return db.transaction(async (c) => {
    const r = (
      await c.query(
        "UPDATE media_assets SET status='ready',url=$2,bytes=$3,width=$4,height=$5 WHERE id=$1 AND deleted_at IS NULL RETURNING *",
        [
          id,
          resource.secure_url,
          resource.bytes,
          resource.width,
          resource.height,
        ],
      )
    ).rows[0];
    if (!r) throw new HttpError(409, "Upload was removed");
    await audit(
      c,
      actor.id,
      "complete-media",
      id,
      null,
      { url: resource.secure_url },
      actor.ipHash,
    );
    return r;
  });
}
export async function deleteMedia(db: Database, actor: Actor, id: string) {
  requireOwner(actor);
  await db.transaction(async (c) => {
    const row = (
      await c.query("SELECT * FROM media_assets WHERE id=$1 FOR UPDATE", [id])
    ).rows[0];
    if (!row) throw new HttpError(404, "Media not found");
    if (row.url && (await mediaReferences(c, row.url)).length)
      throw new HttpError(
        409,
        "Media is referenced by content history; replace or retain it",
      );
    await c.query(
      "UPDATE media_assets SET deleted_at=now(),status='deleted' WHERE id=$1",
      [id],
    );
    await enqueue(c, "media-delete", { publicId: row.public_id });
    await audit(c, actor.id, "delete-media", id, row, null, actor.ipHash);
  });
}
