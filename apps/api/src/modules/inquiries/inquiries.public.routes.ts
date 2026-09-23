import { Router } from "express";
import {
  type Database,
  HttpError,
  enqueue,
} from "../../../../../packages/db/src/index.js";
import { hashIp, rateLimit } from "../../shared/security.js";
import { inquiryInput } from "../../../../../packages/contracts/src/index.js";
import { published } from "../content/content.service.js";
import type { VerifyChallenge } from "../../integrations/turnstile.js";

export function createPublicInquiryRouter(
  db: Database,
  verify: VerifyChallenge,
) {
  const router = Router();
  router.post("/inquiries", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const input = inquiryInput.parse(req.body);
    const ipHash = hashIp(req.ip || "unknown");
    await rateLimit(db, `inquiry:${ipHash}`, 5, 3600);
    if (input.website) throw new HttpError(422, "Submission rejected");
    const settings = (await published(db, "connect-page"))[0]?.payload;
    if (!settings?.audiences.includes(input.audience))
      throw new HttpError(422, "Choose a valid inquiry audience");
    await verify(input.turnstileToken);
    await db.transaction(async (c) => {
      const row = (
        await c.query(
          "INSERT INTO inquiries(request_id,name,email,organization,audience,message,consent,source,ip_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(request_id) DO NOTHING RETURNING id",
          [
            input.requestId,
            input.name,
            input.email.toLowerCase(),
            input.organization,
            input.audience,
            input.message,
            true,
            input.source,
            ipHash,
          ],
        )
      ).rows[0];
      if (row) {
        await enqueue(c, "inquiry-email", {
          inquiryId: row.id,
          target: "admin",
        });
        await enqueue(c, "inquiry-email", {
          inquiryId: row.id,
          target: "visitor",
        });
      }
    });
    res.status(201).json({ message: settings.confirmation });
  });
  return router;
}
