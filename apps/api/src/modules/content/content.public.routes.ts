import { Hono } from "hono";
import {
  type Database,
  HttpError,
} from "../../../../../packages/db/src/index.js";
import { z } from "zod";
import { publicEntries } from "./content.service.js";
import type { ApiEnv } from "../../http/types.js";

export function createPublicContentRouter(db: Database) {
  const router = new Hono<ApiEnv>();
  router.get("/site", async (c) => {
    const entries = await publicEntries(db);
    const serialized = JSON.stringify(entries);
    const media = (
      await db.query(
        "SELECT url,alt,caption FROM media_assets WHERE status='ready' AND deleted_at IS NULL ORDER BY id",
      )
    ).rows.filter((m) => serialized.includes(JSON.stringify(m.url)));
    return c.json({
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
  router.get("/pages/:slug", async (c) => {
    const entry = (await publicEntries(db, "page")).find(
      (p) => p.slug === c.req.param("slug") && p.payload.enabled,
    );
    if (!entry) throw new HttpError(404, "Page not found");
    return c.json(entry);
  });
  router.get("/pillars", async (c) =>
    c.json({ entries: await publicEntries(db, "pillar") }),
  );
  router.get("/cases", async (c) =>
    c.json({
      entries: (await publicEntries(db)).filter((e) =>
        ["case-study", "simulator-case", "case-page"].includes(e.type),
      ),
    }),
  );
  router.get("/members", async (c) => {
    let entries = await publicEntries(db, "member");
    const q = String(c.req.query("q") || "")
      .slice(0, 200)
      .toLowerCase();
    if (q)
      entries = entries.filter((e) =>
        JSON.stringify(e.payload).toLowerCase().includes(q),
      );
    const type = c.req.query("type");
    const team = c.req.query("team");
    if (type)
      entries = entries.filter((e) => e.payload.memberType === type);
    if (team)
      entries = entries.filter((e) =>
        e.payload.teamSlugs.includes(team),
      );
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .parse(c.req.query("offset") || 0);
    return c.json({
      entries: entries.slice(offset, offset + 50),
      total: entries.length,
    });
  });
  return router;
}
