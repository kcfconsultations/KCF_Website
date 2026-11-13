import "dotenv/config";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  getIstMonthBounds,
  getIstPeriodMonth,
  validateContent,
  type ContentType,
} from "@kcf/contracts";
import {
  createDatabase,
  getDrizzle,
  schema,
  type Database,
  type Queryable,
} from "../src/db/index.js";
import { seedDatabase } from "./seed.js";

async function recordDemoAudit(
  session: Queryable,
  actor: string,
  action: string,
  resource: string,
  before: unknown = null,
  after: unknown = null,
) {
  await getDrizzle(session).insert(schema.auditLogs).values({
    actor,
    action,
    resource,
    before,
    after,
    ipHash: null,
  });
}

// Deliberately separate from the production seed. No OAuth sessions, tokens or
// active fake invitations are created, and no provider jobs are dispatched.
export async function seedDemo(db: Database) {
  await seedDatabase(db);
  const logo = await readFile(
    new URL("../../web/public/kcf-logo.png", import.meta.url),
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
      await recordDemoAudit(c, "demo-seed", "create-demo-content", row.id, null, {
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
      "senior-executive",
      "executive",
      "alumni",
      "fic",
    ].entries()) {
      await entry(
        "member",
        "demo-" + memberType,
        {
          name:
            "DEMO — " +
            [
              "Sample President",
              "Sample Leader",
              "Sample Member",
              "Sample Alumni",
              "Sample Mentor",
            ][i],
          role: [
            "President",
            "Team Lead",
            "Research Associate",
            "Alumni Volunteer",
            "Mentor",
          ][i],
          memberType,
          joiningYear: 2024 - i,
          leavingYear: i === 3 ? 2026 : null,
          kiitEmail: `demo${i}@kiit.ac.in`,
          biography:
            "Fictional demonstration profile. This is not a real KCF member.",
          skills: ["Research", "Problem solving"],
          teamSlugs: i === 0 ? ["executive-board"] : [i % 2 ? "demo-research" : "demo-strategy"],
          projectCredits: ["DEMO — Fictional campus project"],
          placements:
            i === 3 ? ["DEMO — Example placement, not a real outcome"] : [],
          photo: "/kcf-logo.png",
          links: [{ label: "LinkedIn", url: "https://linkedin.com/in/demo-user" }],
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
        memberType: "executive",
        joiningYear: 2025,
        leavingYear: null,
        kiitEmail: "unpublished@kiit.ac.in",
        biography: "This draft must not appear in the public directory.",
        skills: [],
        teamSlugs: [],
        projectCredits: [],
        placements: [],
        photo: "",
        links: [],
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
    await c.query(
      "INSERT INTO admin_invites(email,role,expires_at,inviter) VALUES('demo-member@example.invalid','member',now()-interval '1 day','demo-seed') ON CONFLICT DO NOTHING",
    );

    // Fictional non-loginable (@example.invalid) demo task & ledger records for local inspection.
    await c.query(
      `INSERT INTO "user"(id,name,email,"emailVerified",role,disabled)
       VALUES
         ('demo-coordinator','DEMO — Project Coordinator','demo-coordinator@example.invalid',false,'editor',false),
         ('demo-analyst','DEMO — Research Analyst','demo-analyst@example.invalid',false,'member',false)
       ON CONFLICT DO NOTHING`,
    );

    const now = new Date();
    const currentMonth = getIstPeriodMonth(now);
    const { previousMonth, startUtc } = getIstMonthBounds(currentMonth);
    const prevSubmitTime = new Date(
      startUtc.getTime() - 48 * 3600 * 1000,
    ).toISOString();

    const instantTask = (
      await c.query(
        `INSERT INTO tasks(title,description,deadline,max_points,auto_award_points,priority,created_by)
         VALUES('DEMO — Weekly Market Pulse','Share 3 bullet highlights from this week''s consulting brief.',now()+interval '4 days',30,true,'medium','demo-coordinator')
         RETURNING id`,
      )
    ).rows[0];
    const instantAssignment = (
      await c.query(
        `INSERT INTO task_assignments(task_id,assignee_id,status,submission_note,first_submitted_at,submitted_at,is_late,awarded_points,evaluated_at)
         VALUES($1,'demo-analyst','completed','DEMO summary submitted on time.',now(),now(),false,30,now())
         RETURNING id`,
        [instantTask.id],
      )
    ).rows[0];
    await c.query(
      `INSERT INTO point_ledger(user_id,assignment_id,points,period_month,source_type,actor_id,note)
       VALUES('demo-analyst',$1,30,$2,'task_instant','demo-analyst','DEMO instant task completion')`,
      [instantAssignment.id, currentMonth],
    );

    const evalTask = (
      await c.query(
        `INSERT INTO tasks(title,description,deadline,max_points,auto_award_points,priority,created_by)
         VALUES('DEMO — Sector Sizing Deck','Prepare a 5-slide market sizing model for evaluation.',now()-interval '6 hours',60,false,'high','demo-coordinator')
         RETURNING id`,
      )
    ).rows[0];
    await c.query(
      `INSERT INTO task_assignments(task_id,assignee_id,status,submission_note,first_submitted_at,submitted_at,is_late,late_delay_seconds)
       VALUES($1,'demo-analyst','pending_evaluation','DEMO deck uploaded for coordinator grading.',now(),now(),true,21600)`,
      [evalTask.id],
    );

    await c.query(
      `INSERT INTO point_ledger(user_id,assignment_id,points,period_month,source_type,actor_id,note,created_at)
       VALUES('demo-analyst',NULL,45,$1,'manual_adjustment','demo-coordinator','DEMO prior-month case workshop contribution',$2)`,
      [previousMonth, prevSubmitTime],
    );

    await recordDemoAudit(
      c,
      "demo-seed",
      "seed-local-demo-v1",
      "local-demo",
      null,
      {
        demo: true,
        message:
          "Fictional local fixtures; no real email, CDN upload, or authentication session created.",
      },
    );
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
