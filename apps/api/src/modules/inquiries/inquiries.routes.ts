import { Hono } from "hono";
import { csvAttachment } from "../../http/responses.js";
import type { ApiEnv } from "../../http/types.js";
import { requestIp } from "../../http/types.js";
import type { VerifyChallenge } from "../../integrations/turnstile.js";
import { parseOffset, parseUuidParam } from "../../shared/validation.js";
import type { StoreInput } from "../../uow.js";
import {
  deleteInquiry,
  exportInquiriesCsv,
  listAdminInquiries,
  submitPublicInquiry,
  updateInquiryStatus,
} from "./inquiries.service.js";

export function createPublicInquiriesRoutes(
  store: StoreInput,
  verify: VerifyChallenge,
) {
  const router = new Hono<ApiEnv>();
  router.post("/inquiries", async (c) => {
    c.header("Cache-Control", "no-store");
    const result = await submitPublicInquiry(
      store,
      await c.req.json(),
      requestIp(c.req.raw),
      verify,
    );
    return c.json(result, 201);
  });
  return router;
}

export function createAdminInquiriesRoutes(store: StoreInput) {
  const router = new Hono<ApiEnv>();

  router.get("/inquiries", async (c) =>
    c.json(await listAdminInquiries(store, parseOffset(c))),
  );

  router.get("/inquiries/export", async (c) => {
    const csv = await exportInquiriesCsv(store, c.get("actor"));
    return csvAttachment(c, "inquiries.csv", csv);
  });

  router.patch("/inquiries/:id", async (c) =>
    c.json(
      await updateInquiryStatus(
        store,
        c.get("actor"),
        parseUuidParam(c),
        await c.req.json(),
      ),
    ),
  );

  router.delete("/inquiries/:id", async (c) => {
    await deleteInquiry(store, c.get("actor"), parseUuidParam(c));
    return c.body(null, 204);
  });

  return router;
}
