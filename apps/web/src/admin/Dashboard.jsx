import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  FilePenLine,
  Inbox,
  Image,
  Layers,
  RefreshCw,
} from "lucide-react";

const collections = [
  ["member", "Members", "members"],
  ["team", "Teams", "teams"],
  ["case-study", "Case studies", "cases"],
  ["simulator-case", "Simulator cases", "simulators"],
  ["radar-hotspot", "Radar hotspots", "radar"],
  ["site-settings", "Site settings", "event"],
  ["ticker-config", "Ticker settings", "ticker"],
];
const info = (type) => collections.find(([key]) => key === type);
const contentUrl = (type, id) =>
  `/admin/content?section=${info(type)?.[2] || "event"}${id ? `&entry=${encodeURIComponent(id)}` : ""}`;
const date = (value) =>
  new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function RecordList({ records, empty, published = false }) {
  if (!records.length) return <p className="dashboard-empty">{empty}</p>;
  return (
    <ul className="dashboard-records">
      {records.map((record) => (
        <li key={record.id}>
          <Link to={contentUrl(record.type, record.id)}>
            <span>
              <strong>
                {["site-settings", "ticker-config"].includes(record.type)
                  ? info(record.type)[1]
                  : record.title}
              </strong>
              <small>
                {info(record.type)?.[1]} ·{" "}
                <time
                  dateTime={published ? record.published_at : record.created_at}
                >
                  {date(published ? record.published_at : record.created_at)}
                </time>
              </small>
            </span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Dashboard({ data, owner, busy, onRefresh }) {
  const drafts = data.counts.reduce((total, row) => total + row.drafts, 0);
  const published = data.counts.reduce(
    (total, row) => total + row.published,
    0,
  );
  const jobs = Object.fromEntries(
    data.jobs.map((job) => [job.status, job.count]),
  );
  const stats = [
    {
      label: "New inquiries",
      value: data.inquiries,
      detail: "Messages awaiting a first review",
      to: "/admin/inquiries",
      icon: Inbox,
      attention: data.inquiries > 0,
    },
    {
      label: "Saved drafts",
      value: drafts,
      detail: "Latest revisions not yet published",
      to: "/admin/content",
      icon: FilePenLine,
      attention: drafts > 0,
    },
    {
      label: "Published records",
      value: published,
      detail: "Managed content and site settings",
      to: "/admin/content",
      icon: Layers,
    },
    {
      label: "Ready images",
      value: data.media.ready,
      detail: `${data.media.pending} uploads pending`,
      to: "/admin/media",
      icon: Image,
    },
  ];
  return (
    <div className="admin-dashboard">
      <div className="dashboard-intro">
        <div>
          <span className="dashboard-eyebrow">WORKSPACE OVERVIEW</span>
          <h2>Your next move starts here.</h2>
          <p>
            Review incoming messages, finish drafts, and keep KCF up to date.
          </p>
        </div>
        <div className="dashboard-refresh">
          <button onClick={onRefresh} disabled={busy}>
            <RefreshCw size={15} aria-hidden="true" />{" "}
            {busy ? "Refreshing…" : "Refresh overview"}
          </button>
          <small>
            Updated{" "}
            <time dateTime={data.updatedAt}>{date(data.updatedAt)}</time>
          </small>
        </div>
      </div>

      <div className="dashboard-stats" aria-label="Workspace totals">
        {stats.map(({ label, value, detail, to, icon: Icon, attention }) => (
          <Link
            className={`dashboard-stat${attention ? " needs-attention" : ""}`}
            to={to}
            key={label}
          >
            <span className="dashboard-stat-title">
              {label}
              <Icon size={19} aria-hidden="true" />
            </span>
            <strong>{value}</strong>
            <small>{detail}</small>
          </Link>
        ))}
      </div>

      <div className="dashboard-columns">
        <div>
          <section
            className="dashboard-panel"
            aria-labelledby="dashboard-drafts"
          >
            <div className="dashboard-panel-heading">
              <h2 id="dashboard-drafts">Ready for your attention</h2>
              <span className="dashboard-badge">{drafts} drafts</span>
            </div>
            <p className="dashboard-caption">
              Save and publish separately. Draft changes are not on the website
              yet.
            </p>
            {data.inquiries > 0 && (
              <Link className="dashboard-callout" to="/admin/inquiries">
                <Inbox size={20} aria-hidden="true" />
                <span>
                  <strong>
                    {data.inquiries} new{" "}
                    {data.inquiries === 1 ? "inquiry" : "inquiries"}
                  </strong>
                  <small>
                    Open the inbox to review and update their status.
                  </small>
                </span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            )}
            <RecordList
              records={data.drafts}
              empty="No saved drafts waiting. Open Content to start an update."
            />
            {drafts > data.drafts.length && (
              <Link className="dashboard-text-link" to="/admin/content">
                View all {drafts} drafts in Content →
              </Link>
            )}
            {!owner && (
              <p className="dashboard-caption">
                An owner manages social links, footer, and event settings.
              </p>
            )}
          </section>

          <section
            className="dashboard-panel"
            aria-labelledby="dashboard-collections"
          >
            <div className="dashboard-panel-heading">
              <h2 id="dashboard-collections">Content library</h2>
              <Link to="/admin/content">Manage content →</Link>
            </div>
            <p className="dashboard-caption">
              Published counts include enabled records. A record can be live and
              also have a newer draft.
            </p>
            <div className="dashboard-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Collection</th>
                    <th>Total</th>
                    <th>Published</th>
                    <th>Drafts</th>
                  </tr>
                </thead>
                <tbody>
                  {collections.slice(0, 5).map(([type, label]) => {
                    const row = data.counts.find((item) => item.type === type);
                    return (
                      <tr key={type}>
                        <th scope="row">
                          <Link to={contentUrl(type)}>
                            {label}{" "}
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </Link>
                        </th>
                        <td>{row?.count || 0}</td>
                        <td>{row?.published || 0}</td>
                        <td>{row?.drafts || 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section
            className="dashboard-panel"
            aria-labelledby="dashboard-recent"
          >
            <div className="dashboard-panel-heading">
              <h2 id="dashboard-recent">Recent publications</h2>
              {owner && <Link to="/admin/audit">View activity →</Link>}
            </div>
            <p className="dashboard-caption">
              The five most recent publications that are still enabled.
            </p>
            <RecordList
              records={data.recent}
              published
              empty="No published content yet."
            />
          </section>
        </div>

        <div>
          <section
            className="dashboard-panel"
            aria-labelledby="dashboard-shortcuts"
          >
            <h2 id="dashboard-shortcuts">Quick actions</h2>
            <div className="dashboard-shortcuts">
              <Link to="/admin/inquiries">
                Review inquiries <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link to={contentUrl("member")}>
                Manage members <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/admin/media">
                Upload an image <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              {owner && (
                <Link to="/admin/admins">
                  Manage administrator access{" "}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
          <section
            className="dashboard-panel"
            aria-labelledby="dashboard-settings"
          >
            <h2 id="dashboard-settings">Published settings</h2>
            {data.settings ? (
              <>
                <dl className="dashboard-settings">
                  <div>
                    <dt>Join the event</dt>
                    <dd>
                      <span
                        className={`dashboard-badge ${data.settings.event_enabled ? "is-on" : ""}`}
                      >
                        {data.settings.event_enabled ? "Enabled" : "Disabled"}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>Social links</dt>
                    <dd>{data.settings.social_links}</dd>
                  </div>
                  <div>
                    <dt>Footer contacts</dt>
                    <dd>{data.settings.footer_contacts}</dd>
                  </div>
                </dl>
                <p className="dashboard-caption">
                  Published {date(data.settings.published_at)}. Publication does
                  not confirm a completed website deployment.
                </p>
              </>
            ) : (
              <p className="dashboard-empty">No published site settings.</p>
            )}
            {owner && (
              <Link
                className="dashboard-text-link"
                to={contentUrl("site-settings")}
              >
                Edit site settings →
              </Link>
            )}
          </section>
          <section
            className="dashboard-panel"
            aria-labelledby="dashboard-media"
          >
            <h2 id="dashboard-media">Media checklist</h2>
            <p>
              {data.media.missing_alt
                ? `${data.media.missing_alt} ready images need alt text.`
                : data.media.ready
                  ? "All ready images have alt text."
                  : "No ready images yet. Upload your first image."}
            </p>
            <p className="dashboard-caption">
              {data.media.pending
                ? `${data.media.pending} uploads have not completed. Check the media library before using them.`
                : "No uploads waiting to finish."}
            </p>
            <Link className="dashboard-text-link" to="/admin/media">
              Open media library →
            </Link>
          </section>
          {owner && (
            <section
              className="dashboard-panel"
              aria-labelledby="dashboard-deliveries"
            >
              <h2 id="dashboard-deliveries">Background deliveries</h2>
              <p className={jobs.failed ? "admin-error" : "dashboard-caption"}>
                {jobs.failed
                  ? `${jobs.failed} failed ${jobs.failed === 1 ? "delivery needs" : "deliveries need"} review.`
                  : "No failed deliveries recorded."}
              </p>
              <dl className="dashboard-settings">
                <div>
                  <dt>Queued</dt>
                  <dd>{jobs.pending || 0}</dd>
                </div>
                <div>
                  <dt>Processing</dt>
                  <dd>{jobs.processing || 0}</dd>
                </div>
                <div>
                  <dt>Failed</dt>
                  <dd>{jobs.failed || 0}</dd>
                </div>
              </dl>
              <p className="dashboard-caption">
                Email, deployment requests, and media cleanup. Queued deliveries
                may be awaiting retry.
              </p>
              <Link className="dashboard-text-link" to="/admin/jobs">
                Review deliveries →
              </Link>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
