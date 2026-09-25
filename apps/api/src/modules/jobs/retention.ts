import {
  type Database,
  enqueue,
} from "../../../../../packages/db/src/index.js";

export async function cleanup(db: Database) {
  await db.transaction(async (client) => {
    await client.query(
      "DELETE FROM outbox_jobs WHERE payload->>'inquiryId' IN (SELECT id::text FROM inquiries WHERE created_at<now()-interval '12 months')",
    );
    await client.query(
      "DELETE FROM inquiries WHERE created_at<now()-interval '12 months'",
    );
    await client.query("DELETE FROM rate_limits WHERE expires_at<now()");
    await client.query(
      "DELETE FROM outbox_jobs WHERE status='done' AND created_at<now()-interval '30 days'",
    );
    const abandoned = (
      await client.query(
        "UPDATE media_assets SET deleted_at=now(),status='deleted' WHERE status='pending' AND created_at<now()-interval '1 day' RETURNING public_id",
      )
    ).rows;
    for (const row of abandoned)
      await enqueue(client, "media-delete", { publicId: row.public_id });
  });
}
