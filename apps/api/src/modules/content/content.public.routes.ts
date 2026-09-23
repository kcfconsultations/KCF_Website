import { Router } from "express";
import {
  type Database,
  HttpError,
} from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { publicEntries } from "./content.service.js";

export function createPublicContentRouter(db: Database) {
  const router = Router();
  router.get("/site", async (_req, res) => {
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
  router.get("/pages/:slug", async (req, res) => {
    const entry = (await publicEntries(db, "page")).find(
      (p) => p.slug === req.params.slug && p.payload.enabled,
    );
    if (!entry) throw new HttpError(404, "Page not found");
    res.json(entry);
  });
  router.get("/pillars", async (_req, res) =>
    res.json({ entries: await publicEntries(db, "pillar") }),
  );
  router.get("/cases", async (_req, res) =>
    res.json({
      entries: (await publicEntries(db)).filter((e) =>
        ["case-study", "simulator-case", "case-page"].includes(e.type),
      ),
    }),
  );
  router.get("/members", async (req, res) => {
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
  return router;
}
