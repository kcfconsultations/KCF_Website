import "dotenv/config";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { createDatabase, audit, type Database } from "./index.js";
import { seedDatabase } from "./seed.js";
import {
  validateContent,
  type ContentType,
} from "../../contracts/src/index.js";

// Deliberately separate from the production seed. No OAuth users, tokens or
// active fake invitations are created, and no provider jobs are dispatched.
export async function seedDemo(db: Database) {
  await seedDatabase(db);
  const logo = await readFile(
    new URL("../../../apps/web/public/kcf-logo.png", import.meta.url),
  );
  await db.transaction(async (c) => {
    await c.query(
      "SELECT pg_advisory_xact_lock(hashtext('kcf-local-demo-v1'))",
    );
    if (
      (
        await c.query(
          "SELECT id FROM audit_logs WHERE action='seed-local-demo-v1'",
        )
      ).rows.length
    )
      return;
    async function entry(
      type: ContentType,
      slug: string,
      payload: unknown,
      order: number,
      status = "published",
      history = false,
    ) {
      const parsed = validateContent(type, payload);
      const row = (
        await c.query(
          "INSERT INTO content_entries(type,slug,version) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",
          [type, slug, history ? 3 : 1],
        )
      ).rows[0];
      if (!row) return;
      for (const [version, state] of (history
        ? [
            [1, "archived"],
            [2, "published"],
            [3, "draft"],
          ]
        : [[1, status]]) as [number, string][]) {
        await c.query(
          "INSERT INTO content_revisions(entry_id,version,payload,ordering,enabled,status,author,actor,publisher,action,published_at) VALUES($1,$2,$3,$4,true,$5,'demo-seed','demo-seed',CASE WHEN $5='published' THEN 'demo-seed' ELSE NULL END,CASE WHEN $5='published' THEN 'publish' ELSE 'save-draft' END,CASE WHEN $5='published' THEN now() ELSE NULL END)",
          [row.id, version, JSON.stringify(parsed), order, state],
        );
      }
      await audit(c, "demo-seed", "create-demo-content", row.id, null, {
        type,
        slug,
        demo: true,
      });
    }
    for (const [slug, name] of [
      ["demo-strategy", "DEMO — Strategy Team"],
      ["demo-research", "DEMO — Research Team"],
    ]) {
      await entry(
        "team",
        slug,
        {
          name,
          description: "Fictional team for local testing only.",
          needsReview: true,
        },
        90,
      );
    }
    for (const [i, memberType] of [
      "leadership",
      "member",
      "alumni",
      "mentor",
    ].entries()) {
      await entry(
        "member",
        "demo-" + memberType,
        {
          name:
            "DEMO — " +
            [
              "Sample Leader",
              "Sample Member",
              "Sample Alumni",
              "Sample Mentor",
            ][i],
          role: [
            "Team Lead",
            "Research Associate",
            "Alumni Volunteer",
            "Mentor",
          ][i],
          memberType,
          cohort: "Demo cohort 2026",
          graduationYear: 2027 - i,
          biography:
            "Fictional demonstration profile. This is not a real KCF member.",
          skills: ["Research", "Problem solving"],
          teamSlugs: [i % 2 ? "demo-research" : "demo-strategy"],
          projectCredits: ["DEMO — Fictional campus project"],
          placements:
            i === 2 ? ["DEMO — Example placement, not a real outcome"] : [],
          photo: "/kcf-logo.png",
          links: [{ label: "Demo link", url: "https://example.com" }],
          featured: i === 0,
          needsReview: true,
        },
        i,
      );
    }
    await entry(
      "member",
      "demo-unpublished",
      {
        name: "DEMO — Unpublished Member",
        role: "Draft profile",
        memberType: "member",
        cohort: "Demo",
        graduationYear: null,
        biography: "This draft must not appear in the public directory.",
        skills: [],
        teamSlugs: [],
        projectCredits: [],
        placements: [],
        photo: "",
        links: [],
        featured: false,
        needsReview: true,
      },
      99,
      "draft",
    );
    await entry(
      "case-study",
      "demo-campus-cafe",
      {
        id: "demo-campus-cafe",
        title: "DEMO — Campus Cafe Strategy",
        client: "Fictional Cafe",
        industry: "Training example",
        metric: "Illustrative outcome only",
        overview:
          "Fictional case to test the CMS. No real client engagement or performance claim.",
        tags: ["DEMO", "Training"],
        impact: ["Example customer research", "Example menu analysis"],
        cover: "/kcf-logo.png",
        needsReview: true,
      },
      90,
      "published",
      true,
    );
    await entry(
      "simulator-case",
      "demo-cafe-decision",
      {
        id: "demo-cafe-decision",
        client: "DEMO — Fictional Cafe",
        industry: "Training example",
        difficulty: "Beginner",
        problem:
          "A fictional cafe has fewer repeat customers. What should the team investigate first?",
        needsReview: true,
        steps: [
          {
            question: "Which first step best tests the problem?",
            options: [
              {
                text: "Review repeat visits and interview customers",
                correct: true,
                feedback: "Start by collecting evidence about the problem.",
              },
              {
                text: "Double all prices immediately",
                correct: false,
                feedback:
                  "A price change without evidence does not diagnose the problem.",
              },
            ],
          },
          {
            question: "What should follow the research?",
            options: [
              {
                text: "Test one evidence-based change with a measurable outcome",
                correct: true,
                feedback:
                  "A controlled test helps evaluate whether the change works.",
              },
              {
                text: "Change every process at once",
                correct: false,
                feedback:
                  "Changing everything makes it difficult to identify what helped.",
              },
            ],
          },
        ],
      },
      90,
    );
    // Draft examples for every existing seeded collection; do not replace live
    // content or interfere with anything a person has already edited.
    const seeded = (
      await c.query(
        "SELECT DISTINCT ON(e.type) e.id,e.type,e.version,r.payload,r.ordering,r.enabled FROM content_entries e JOIN content_revisions r ON r.entry_id=e.id WHERE e.version=1 AND r.version=1 AND r.author='seed' ORDER BY e.type,e.slug",
      )
    ).rows;
    for (const row of seeded) {
      const payload = { ...row.payload, needsReview: true };
      if (payload.copy)
        payload.copy = {
          ...payload.copy,
          demoNotice:
            "DEMO draft for local CMS testing. Current published content is unchanged.",
        };
      if (payload.title) payload.title = "DEMO — " + payload.title;
      if (row.type === "site-settings") payload.name = "DEMO — KCF";
      if (row.type === "ticker-config") payload.enabled = false;
      validateContent(row.type, payload);
      await c.query(
        "INSERT INTO content_revisions(entry_id,version,payload,ordering,enabled,status,author,actor,action) VALUES($1,2,$2,$3,$4,'draft','demo-seed','demo-seed','save-draft')",
        [row.id, JSON.stringify(payload), row.ordering, row.enabled],
      );
      await c.query("UPDATE content_entries SET version=2 WHERE id=$1", [
        row.id,
      ]);
    }
    await c.query(
      "INSERT INTO media_assets(public_id,url,mime_type,bytes,width,height,name,alt,caption,uploader,status) VALUES('demo-local/logo','/kcf-logo.png','image/png',$1,$2,$3,'DEMO — Local bundled logo','KCF logo — demo placeholder','Local bundled file, NOT a Cloudinary upload.','demo-seed','ready') ON CONFLICT DO NOTHING",
      [logo.length, logo.readUInt32BE(16), logo.readUInt32BE(20)],
    );
    await c.query(
      "INSERT INTO media_assets(public_id,mime_type,bytes,name,alt,caption,uploader,status) VALUES('demo-local/pending','image/png',1024,'DEMO — Pending upload','Demo placeholder','No file has been uploaded.','demo-seed','pending') ON CONFLICT DO NOTHING",
    );
    for (const [i, status] of ["new", "read", "archived"].entries()) {
      const inquiry = (
        await c.query(
          "INSERT INTO inquiries(request_id,name,email,organization,audience,message,consent,source,status,ip_hash) VALUES($1,$2,$3,'DEMO organization','Partners',$4,true,'connect',$5,'demo-not-a-visitor') RETURNING id",
          [
            randomUUID(),
            "DEMO — Sender " + (i + 1),
            "sender" + i + "@example.invalid",
            "Fictional inquiry for local testing. No visitor submitted this message.",
            status,
          ],
        )
      ).rows[0];
      await c.query(
        "INSERT INTO outbox_jobs(type,payload,status,attempts,last_error) VALUES('inquiry-email',$1,'failed',8,'DEMO ONLY: no email sent; demo delivery is disabled')",
        [
          JSON.stringify({
            demo: true,
            inquiryId: inquiry.id,
            target: "visitor",
          }),
        ],
      );
    }
    await c.query(
      "INSERT INTO admin_invites(email,role,expires_at,inviter) VALUES('demo-editor@example.invalid','editor',now()-interval '1 day','demo-seed') ON CONFLICT DO NOTHING",
    );
    await audit(c, "demo-seed", "seed-local-demo-v1", "local-demo", null, {
      demo: true,
      message:
        "Fictional local fixtures; no real email, CDN upload, or authentication session created.",
    });
  });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const url =
    process.env.DATABASE_URL ||
    "postgresql://kcf:local-development-only@localhost:5432/kcf";
  if (
    process.env.NODE_ENV === "production" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)
  )
    throw new Error("Demo seed is restricted to local development databases");
  const db = createDatabase(url);
  try {
    await seedDemo(db);
    console.log(
      "Local demo data ready. Existing edits preserved; no emails or CDN uploads performed.",
    );
  } finally {
    await db.close();
  }
}
