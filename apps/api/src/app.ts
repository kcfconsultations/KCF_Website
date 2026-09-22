import express, { type RequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  entryInput,
  draftInput,
  publishInput,
  inquiryInput,
  roleSchema,
} from "../../../packages/contracts/src/index.js";
import {
  type Database,
  HttpError,
  audit,
  enqueue,
} from "../../../packages/db/src/index.js";
import {
  publicEntries,
  published,
  saveContent,
  publishContent,
  requireOwner,
  mediaReferences,
  contentHistory,
  changeContentLifecycle,
} from "./content.js";
import { hashIp, rateLimit, verifyTurnstile, csvCell } from "./security.js";
import { signUpload, completeUpload, deleteMedia } from "./media.js";
import { createTicker, validateSymbols } from "./ticker.js";
import { config } from "./config.js";
import { dashboard } from "./dashboard.js";
import { createInvitation } from "../../../packages/db/src/invitations.js";
import templates from "../../../packages/db/src/seed-content.json" with { type: "json" };
const idSchema = z.string().uuid();
export function createApp(
  db: Database,
  auth: { handler: RequestHandler; resolve: (req: any) => Promise<any> },
  verify = verifyTurnstile,
) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.TRUST_PROXY_HOPS);
  app.set("etag", "strong");
  app.use(helmet());
  app.use((req, res, next) => {
    res.setHeader("X-Request-ID", randomUUID());
    res.setHeader("Cache-Control", "no-store");
    const origin = req.get("origin");
    if (origin && !config.origins.includes(origin))
      return next(new HttpError(403, "Origin not allowed"));
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !origin)
      return next(new HttpError(403, "Origin header required"));
    next();
  });
  app.use(cors({ origin: config.origins, credentials: true }));
  app.use("/api/v1/auth", async (req, _res, next) => {
    try {
      await rateLimit(db, `auth:${hashIp(req.ip || "unknown")}`, 40, 600);
      if (
        req.path.replace(/\/+$/, "") === "/sign-in/social" &&
        req.method === "POST"
      )
        await verify(req.get("x-turnstile-token") || "");
      next();
    } catch (e) {
      next(e);
    }
  });
  app.all("/api/v1/auth/*splat", auth.handler);
  app.use(express.json({ limit: "256kb" }));
  app.get("/health/live", (_req, res) => res.json({ status: "ok" }));
  app.get("/health/ready", async (_req, res) => {
    await db.query("SELECT 1");
    res.json({ status: "ready" });
  });
  const pub = express.Router();
  pub.use((_req, res, next) => {
    res.set(
      "Cache-Control",
      "public, max-age=0, s-maxage=30, stale-while-revalidate=30",
    );
    next();
  });
  pub.get("/site", async (_req, res) => {
    const entries = await publicEntries(db);
    const serialized = JSON.stringify(entries);
    const media = (
      await db.query(
        "SELECT url,alt,caption FROM media_assets WHERE status='ready' AND deleted_at IS NULL ORDER BY id",
      )
    ).rows.filter((m) => serialized.includes(JSON.stringify(m.url)));
    res.json({
      entries: [
        ...entries,
        ...media.map((payload: any) => ({
          type: "media",
          slug: payload.url,
          order: 0,
          enabled: true,
          payload,
        })),
      ],
    });
  });
  pub.get("/pages/:slug", async (req, res) => {
    const entry = (await publicEntries(db, "page")).find(
      (p) => p.slug === req.params.slug && p.payload.enabled,
    );
    if (!entry) throw new HttpError(404, "Page not found");
    res.json(entry);
  });
  pub.get("/pillars", async (_req, res) =>
    res.json({ entries: await publicEntries(db, "pillar") }),
  );
  pub.get("/cases", async (_req, res) =>
    res.json({
      entries: (await publicEntries(db)).filter((e) =>
        ["case-study", "simulator-case", "case-page"].includes(e.type),
      ),
    }),
  );
  pub.get("/members", async (req, res) => {
    let entries = await publicEntries(db, "member");
    const q = String(req.query.q || "")
      .slice(0, 200)
      .toLowerCase();
    if (q)
      entries = entries.filter((e) =>
        JSON.stringify(e.payload).toLowerCase().includes(q),
      );
    if (req.query.type)
      entries = entries.filter((e) => e.payload.memberType === req.query.type);
    if (req.query.team)
      entries = entries.filter((e) =>
        e.payload.teamSlugs.includes(req.query.team),
      );
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .parse(req.query.offset || 0);
    res.json({
      entries: entries.slice(offset, offset + 50),
      total: entries.length,
    });
  });
  pub.get("/ticker", async (_req, res) => res.json(await ticker()));
  const ticker = createTicker(db);
  pub.post("/simulators/:slug/evaluate", async (req, res) => {
    res.set("Cache-Control", "no-store");
    await rateLimit(db, `simulator:${hashIp(req.ip || "unknown")}`, 120, 600);
    const input = z
      .strictObject({
        revisionId: z.string().uuid(),
        step: z.number().int().min(0),
        option: z.number().int().min(0),
      })
      .parse(req.body);
    const row = (await published(db, "simulator-case")).find(
      (r) => r.slug === req.params.slug && r.enabled,
    );
    if (!row) throw new HttpError(404, "Scenario unavailable");
    if (row.revision_id !== input.revisionId)
      throw new HttpError(
        409,
        "This scenario changed; reload to start the new version",
      );
    const step = row.payload.steps[input.step];
    if (!step?.options[input.option])
      throw new HttpError(422, "Invalid answer");
    res.json({
      correct: step.options[input.option].correct,
      feedback: step.options[input.option].feedback,
      correctOption: step.options.findIndex((o: any) => o.correct),
      correctFeedback: step.options.find((o: any) => o.correct).feedback,
    });
  });
  pub.post("/inquiries", async (req, res) => {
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
  app.use("/api/v1/public", pub);
  const admin = express.Router();
  admin.use(async (req, res, next) => {
    try {
      res.locals.actor = {
        ...(await auth.resolve(req)),
        ipHash: hashIp(req.ip || "unknown"),
      };
      next();
    } catch (e) {
      next(e);
    }
  });
  admin.get("/me", (_req, res) => res.json(res.locals.actor));
  admin.get("/templates", (_req, res) => res.json(templates));
  admin.get("/dashboard", async (_req, res) =>
    res.json(await dashboard(db, res.locals.actor.role === "owner")),
  );
  admin.get("/content", async (req, res) => {
    const includeDeleted = req.query.includeDeleted === "true";
    if (includeDeleted) requireOwner(res.locals.actor);
    res.json(
      (
        await db.query(
          'SELECT e.*,r.payload,r.ordering AS "order",r.enabled,r.status,r.id AS revision_id FROM content_entries e LEFT JOIN LATERAL (SELECT * FROM content_revisions WHERE entry_id=e.id ORDER BY version DESC LIMIT 1) r ON true WHERE ($1 OR e.deleted_at IS NULL) ORDER BY e.type,r.ordering,e.slug',
          [includeDeleted],
        )
      ).rows,
    );
  });
  admin.post("/content", async (req, res) => {
    const input = entryInput.parse(req.body);
    if (input.type === "ticker-config") validateSymbols(input.payload);
    res.status(201).json(await saveContent(db, res.locals.actor, input));
  });
  admin.get("/content/:id/revisions", async (req, res) =>
    res.json(
      await contentHistory(db, res.locals.actor, idSchema.parse(req.params.id)),
    ),
  );
  admin.put("/content/:id", async (req, res) => {
    const input = draftInput.parse(req.body);
    const entry = (
      await db.query("SELECT type FROM content_entries WHERE id=$1", [
        idSchema.parse(req.params.id),
      ])
    ).rows[0];
    if (entry?.type === "ticker-config") validateSymbols(input.payload);
    res.json(await saveContent(db, res.locals.actor, input, req.params.id));
  });
  for (const action of ["publish", "unpublish", "rollback"] as const)
    admin.post(`/content/:id/${action}`, async (req, res) =>
      res.json(
        await publishContent(
          db,
          res.locals.actor,
          idSchema.parse(req.params.id),
          publishInput.parse(req.body),
          action,
        ),
      ),
    );
  const lifecycleInput = z.strictObject({ expectedVersion: z.number().int().positive() });
  for (const action of ["archive", "unarchive"] as const)
    admin.post(`/content/:id/${action}`, async (req, res) => {
      const { expectedVersion } = lifecycleInput.parse(req.body);
      res.json(await changeContentLifecycle(db, res.locals.actor, idSchema.parse(req.params.id), expectedVersion, action));
    });
  admin.delete("/content/:id", async (req, res) => {
    requireOwner(res.locals.actor);
    const { expectedVersion } = lifecycleInput.parse(req.body);
    res.json(await changeContentLifecycle(db, res.locals.actor, idSchema.parse(req.params.id), expectedVersion, "delete"));
  });
  admin.get("/media", async (_req, res) =>
    res.json(
      (
        await db.query(
          "SELECT * FROM media_assets WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 500",
        )
      ).rows,
    ),
  );
  admin.post("/media/sign", async (req, res) =>
    res.json(await signUpload(db, res.locals.actor, req.body)),
  );
  admin.post("/media/:id/complete", async (req, res) =>
    res.json(
      await completeUpload(db, res.locals.actor, idSchema.parse(req.params.id)),
    ),
  );
  admin.get("/media/:id/references", async (req, res) => {
    const row = (
      await db.query("SELECT url FROM media_assets WHERE id=$1", [
        idSchema.parse(req.params.id),
      ])
    ).rows[0];
    if (!row) throw new HttpError(404, "Media not found");
    res.json(row.url ? await mediaReferences(db, row.url) : []);
  });
  admin.patch("/media/:id", async (req, res) => {
    const input = z
      .strictObject({
        alt: z.string().trim().min(1).max(500),
        caption: z.string().max(2000),
      })
      .parse(req.body);
    res.json(
      await db.transaction(async (c) => {
        const before = (
          await c.query(
            "SELECT * FROM media_assets WHERE id=$1 AND deleted_at IS NULL FOR UPDATE",
            [idSchema.parse(req.params.id)],
          )
        ).rows[0];
        if (!before) throw new HttpError(404, "Media not found");
        const after = (
          await c.query(
            "UPDATE media_assets SET alt=$2,caption=$3 WHERE id=$1 RETURNING *",
            [req.params.id, input.alt, input.caption],
          )
        ).rows[0];
        await audit(
          c,
          res.locals.actor.id,
          "edit-media",
          req.params.id,
          before,
          after,
          res.locals.actor.ipHash,
        );
        return after;
      }),
    );
  });
  admin.delete("/media/:id", async (req, res) => {
    await deleteMedia(db, res.locals.actor, idSchema.parse(req.params.id));
    res.sendStatus(204);
  });
  admin.get("/inquiries", async (req, res) => {
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .parse(req.query.offset || 0);
    res.json(
      (
        await db.query(
          "SELECT id,name,email,organization,audience,message,status,created_at FROM inquiries ORDER BY created_at DESC LIMIT 100 OFFSET $1",
          [offset],
        )
      ).rows,
    );
  });
  admin.get("/inquiries/export", async (_req, res) => {
    const rows = (
      await db.query(
        "SELECT name,email,organization,audience,message,status,created_at FROM inquiries ORDER BY created_at DESC",
      )
    ).rows;
    await audit(
      db,
      res.locals.actor.id,
      "export-inquiries",
      "inquiries",
      null,
      { count: rows.length },
      res.locals.actor.ipHash,
    );
    res
      .type("text/csv")
      .attachment("inquiries.csv")
      .send(
        [
          "name,email,organization,audience,message,status,created_at",
          ...rows.map((r) => Object.values(r).map(csvCell).join(",")),
        ].join("\r\n"),
      );
  });
  admin.patch("/inquiries/:id", async (req, res) => {
    const { status } = z
      .strictObject({ status: z.enum(["new", "read", "archived"]) })
      .parse(req.body);
    const id = idSchema.parse(req.params.id);
    const row = await db.transaction(async (c) => {
      const before = (
        await c.query("SELECT status FROM inquiries WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (!before) throw new HttpError(404, "Inquiry not found");
      await c.query("UPDATE inquiries SET status=$2 WHERE id=$1", [id, status]);
      await audit(
        c,
        res.locals.actor.id,
        "inquiry-status",
        id,
        before,
        { status },
        res.locals.actor.ipHash,
      );
      return { id, status };
    });
    res.json(row);
  });
  admin.delete("/inquiries/:id", async (req, res) => {
    requireOwner(res.locals.actor);
    const id = idSchema.parse(req.params.id);
    await db.transaction(async (c) => {
      await c.query("DELETE FROM outbox_jobs WHERE payload->>'inquiryId'=$1", [
        id,
      ]);
      await c.query("DELETE FROM inquiries WHERE id=$1", [id]);
      await audit(
        c,
        res.locals.actor.id,
        "delete-inquiry",
        id,
        null,
        null,
        res.locals.actor.ipHash,
      );
    });
    res.sendStatus(204);
  });
  admin.get("/invites", async (_req, res) => {
    requireOwner(res.locals.actor);
    res.json({
      invites: (
        await db.query("SELECT * FROM admin_invites ORDER BY created_at DESC")
      ).rows,
      users: (await db.query('SELECT id,name,email,role,disabled FROM "user"'))
        .rows,
    });
  });
  admin.post("/invites", async (req, res) => {
    requireOwner(res.locals.actor);
    const input = z
      .strictObject({ email: z.string().email(), role: roleSchema })
      .parse(req.body);
    await db.transaction(async (c) => {
      if (
        (
          await c.query('SELECT id FROM "user" WHERE lower(email)=$1', [
            input.email.toLowerCase(),
          ])
        ).rows.length
      )
        throw new HttpError(409, "This administrator already exists");
      await createInvitation(c, input.email, input.role, res.locals.actor.id);
      await audit(
        c,
        res.locals.actor.id,
        "invite-admin",
        input.email,
        null,
        input,
        res.locals.actor.ipHash,
      );
    });
    res.sendStatus(201);
  });
  admin.delete("/invites/:id", async (req, res) => {
    requireOwner(res.locals.actor);
    await db.transaction(async (c) => {
      await c.query("DELETE FROM admin_invites WHERE id=$1", [
        idSchema.parse(req.params.id),
      ]);
      await audit(
        c,
        res.locals.actor.id,
        "revoke-invitation",
        req.params.id,
        null,
        null,
        res.locals.actor.ipHash,
      );
    });
    res.sendStatus(204);
  });
  admin.patch("/users/:id", async (req, res) => {
    requireOwner(res.locals.actor);
    const input = z
      .strictObject({ role: roleSchema, disabled: z.boolean() })
      .parse(req.body);
    if (req.params.id === res.locals.actor.id)
      throw new HttpError(
        422,
        "You cannot change your own administrator access",
      );
    await db.transaction(async (c) => {
      await c.query("SELECT id FROM \"user\" WHERE role='owner' FOR UPDATE");
      const before = (
        await c.query(
          'SELECT role,disabled FROM "user" WHERE id=$1 FOR UPDATE',
          [req.params.id],
        )
      ).rows[0];
      if (!before) throw new HttpError(404, "Administrator not found");
      if (
        before.role === "owner" &&
        (input.disabled || input.role !== "owner") &&
        (
          await c.query(
            "SELECT id FROM \"user\" WHERE role='owner' AND disabled=false AND id<>$1",
            [req.params.id],
          )
        ).rows.length === 0
      )
        throw new HttpError(422, "At least one active owner must remain");
      await c.query('UPDATE "user" SET role=$2,disabled=$3 WHERE id=$1', [
        req.params.id,
        input.role,
        input.disabled,
      ]);
      await c.query('DELETE FROM session WHERE "userId"=$1', [req.params.id]);
      await audit(
        c,
        res.locals.actor.id,
        "update-admin",
        req.params.id,
        before,
        input,
        res.locals.actor.ipHash,
      );
    });
    res.sendStatus(204);
  });
  admin.get("/audit", async (req, res) => {
    requireOwner(res.locals.actor);
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .parse(req.query.offset || 0);
    res.json(
      (
        await db.query(
          "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100 OFFSET $1",
          [offset],
        )
      ).rows,
    );
  });
  admin.get("/jobs", async (_req, res) => {
    requireOwner(res.locals.actor);
    res.json(
      (
        await db.query(
          "SELECT id,type,status,attempts,last_error,created_at FROM outbox_jobs ORDER BY created_at DESC LIMIT 100",
        )
      ).rows,
    );
  });
  admin.post("/jobs/:id/retry", async (req, res) => {
    requireOwner(res.locals.actor);
    await db.query(
      "UPDATE outbox_jobs SET status='pending',attempts=0,available_at=now() WHERE id=$1 AND status='failed'",
      [idSchema.parse(req.params.id)],
    );
    await audit(db, res.locals.actor.id, "retry-job", req.params.id);
    res.sendStatus(204);
  });
  app.use("/api/v1/admin", admin);
  app.use((_req, _res, next) => next(new HttpError(404, "Endpoint not found")));
  app.use(
    (
      error: any,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      const status =
        error instanceof z.ZodError
          ? 422
          : error.code === "23505"
            ? 409
            : error instanceof HttpError
              ? error.status
              : error.type === "entity.too.large"
                ? 413
                : error instanceof SyntaxError
                  ? 400
                  : 500;
      res
        .status(status)
        .set("Cache-Control", "no-store")
        .json({
          error:
            status === 500
              ? "Service unavailable; try again shortly"
              : error instanceof z.ZodError
                ? "Validation failed"
                : error.code === "23505"
                  ? "A record with that identifier already exists"
                  : error.message,
          issues: error instanceof z.ZodError ? error.issues : undefined,
        });
      if (status === 500)
        console.error(
          "Request failed",
          res.getHeader("X-Request-ID"),
          error.name,
          error.code || "",
        );
    },
  );
  return app;
}
