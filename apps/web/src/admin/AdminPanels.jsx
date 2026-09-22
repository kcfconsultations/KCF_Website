import React, { useState } from "react";
import {
  Download,
  Upload,
  Image,
  Mail,
  ArrowUpRight,
  Clock,
  ShieldCheck,
  Users,
  RefreshCw,
} from "lucide-react";
import { api } from "../lib/content";
import { Badge, EmptyState, PanelHeading, SearchField } from "./AdminUI";
import { dateTime, readable } from "./admin-format";

const matches = (query, ...values) =>
  values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
function StatusFilter({
  value,
  onChange,
  options,
  label = "Filter by status",
}) {
  return (
    <label className="admin-filter">
      <span className="admin-sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="all">All statuses</option>
        {options.map((status) => (
          <option key={status} value={status}>
            {readable(status)}
          </option>
        ))}
      </select>
    </label>
  );
}

function MediaCard({ asset, owners, busy, run }) {
  const [references, setReferences] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  async function showReferences() {
    setLoading(true);
    setError("");
    try {
      setReferences(await api("/admin/media/" + asset.id + "/references"));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <article className="admin-media-card">
      <div className="admin-media-preview">
        {asset.url && !imageFailed ? (
          <img
            loading="lazy"
            src={asset.url}
            alt={asset.alt || ""}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div>
            <Image size={28} aria-hidden="true" />
            <span>
              {imageFailed ? "Preview unavailable" : "Awaiting upload"}
            </span>
          </div>
        )}
      </div>
      <div className="admin-media-info">
        <div className="admin-panel-heading">
          <h2>{asset.name}</h2>
          <Badge status={asset.status}>{readable(asset.status)}</Badge>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const body = Object.fromEntries(new FormData(e.currentTarget));
            void run(
              () =>
                api("/admin/media/" + asset.id, {
                  method: "PATCH",
                  body: JSON.stringify(body),
                }),
              "Image details saved",
            );
          }}
        >
          <label>
            Alt text
            <input
              name="alt"
              defaultValue={asset.alt}
              maxLength={500}
              required
            />
          </label>
          <label>
            Caption
            <input
              name="caption"
              defaultValue={asset.caption}
              maxLength={2000}
            />
          </label>
          <button disabled={busy}>Save metadata</button>
        </form>
        <div className="admin-actions">
          <button
            type="button"
            disabled={loading}
            onClick={() => void showReferences()}
          >
            {loading ? "Checking references…" : "Show references"}
          </button>
          {owners && (
            <button
              className="admin-danger"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    `Delete “${asset.name}”? This removes the image after background cleanup. Images referenced in content or retained history cannot be deleted.`,
                  )
                )
                  void run(
                    () => api("/admin/media/" + asset.id, { method: "DELETE" }),
                    "Media scheduled for deletion",
                  );
              }}
            >
              Delete unreferenced image
            </button>
          )}
        </div>
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        {references && (
          <div className="admin-reference-list">
            <h3>Content references</h3>
            {references.length ? (
              <ul>
                {references.map((item) => (
                  <li key={item.id}>
                    <strong>{item.slug}</strong>
                    <span>{readable(item.type)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No content revisions reference this image.</p>
            )}
            <small>
              Includes retained revision history, not only live pages.
            </small>
          </div>
        )}
      </div>
    </article>
  );
}

export function MediaLibrary({ data, owners, busy, run }) {
  const [query, setQuery] = useState("");
  const records = data.filter((asset) =>
    matches(query, asset.name, asset.alt, asset.caption),
  );
  return (
    <div data-component="admin-media">
      <details className="admin-upload admin-surface">
        <summary>
          <Upload size={18} aria-hidden="true" />
          <span>
            Upload an image
            <small>JPG, PNG, WebP or AVIF · Add descriptive alt text</small>
          </span>
          <span className="admin-disclosure-hint">Open upload</span>
        </summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            void run(async () => {
              const values = new FormData(form);
              const file = values.get("file");
              const signed = await api("/admin/media/sign", {
                method: "POST",
                body: JSON.stringify({
                  name: file.name,
                  mimeType: file.type,
                  bytes: file.size,
                  alt: values.get("alt"),
                  caption: values.get("caption"),
                }),
              });
              const upload = new FormData();
              upload.set("file", file);
              for (const [key, value] of Object.entries(signed.params))
                upload.set(key, String(value));
              upload.set("signature", signed.signature);
              upload.set("api_key", signed.apiKey);
              const result = await fetch(
                "https://api.cloudinary.com/v1_1/" +
                  signed.cloudName +
                  "/image/upload",
                { method: "POST", body: upload },
              );
              if (!result.ok) throw new Error("Media upload failed");
              await api("/admin/media/" + signed.asset.id + "/complete", {
                method: "POST",
                body: "{}",
              });
              form.reset();
            }, "Media uploaded");
          }}
        >
          <fieldset disabled={busy} className="admin-form-grid">
            <label className="admin-file-field">
              Image
              <input
                name="file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                required
              />
            </label>
            <label>
              Alt text
              <input
                name="alt"
                required
                maxLength={500}
                placeholder="Describe what the image communicates"
              />
            </label>
            <label>
              Caption <span className="admin-muted">(optional)</span>
              <input name="caption" maxLength={2000} />
            </label>
            <div className="admin-form-submit">
              <button className="admin-primary">
                {busy ? "Working…" : "Upload image"}
              </button>
            </div>
          </fieldset>
        </form>
      </details>
      <div className="admin-toolbar">
        <SearchField
          label="Search loaded media"
          placeholder="Search images by name or alt text…"
          value={query}
          onChange={setQuery}
        />
        <span className="admin-muted">
          {records.length} of {data.length} loaded images
        </span>
      </div>
      {records.length ? (
        <div className="admin-media-grid">
          {records.map((asset) => (
            <MediaCard
              key={asset.id}
              asset={asset}
              owners={owners}
              busy={busy}
              run={run}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={query ? "No matching images" : "Your library starts here"}
        >
          {query
            ? "Try another name or clear your search."
            : "Upload an image above to make it available to content editors."}
        </EmptyState>
      )}
    </div>
  );
}

export function InquiryInbox({ data, owners, busy, run }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const records = data.filter(
    (item) =>
      (status === "all" || item.status === status) &&
      matches(query, item.name, item.email, item.organization, item.message),
  );
  return (
    <div data-component="admin-inquiries">
      <div className="admin-toolbar">
        <SearchField
          label="Search this inquiry page"
          placeholder="Search this page…"
          value={query}
          onChange={setQuery}
        />
        <StatusFilter
          value={status}
          onChange={setStatus}
          options={["new", "read", "archived"]}
        />
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              const csv = await api("/admin/inquiries/export");
              const url = URL.createObjectURL(
                new Blob([csv], { type: "text/csv" }),
              );
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = "inquiries.csv";
              anchor.click();
              URL.revokeObjectURL(url);
            }, "Inquiries exported")
          }
        >
          <Download size={16} aria-hidden="true" />
          Export CSV
        </button>
      </div>
      <p className="admin-result-count">
        {records.length} of {data.length} inquiries on this page
      </p>
      {records.length ? (
        <div className="admin-inbox-list">
          {records.map((item) => (
            <article
              className={`admin-inquiry ${item.status === "new" ? "is-new" : ""}`}
              key={item.id}
            >
              <div className="admin-inquiry-heading">
                <span className="admin-avatar" aria-hidden="true">
                  {item.name[0]?.toUpperCase()}
                </span>
                <div>
                  <h2>{item.name}</h2>
                  <a href={"mailto:" + item.email}>{item.email}</a>
                </div>
                <Badge status={item.status}>{readable(item.status)}</Badge>
              </div>
              <div className="admin-inquiry-meta">
                <span>
                  {readable(item.audience)}
                  {item.organization ? " · " + item.organization : ""}
                </span>
                <time dateTime={item.created_at}>
                  {dateTime(item.created_at)}
                </time>
              </div>
              <p className="admin-message">{item.message}</p>
              <div className="admin-inquiry-footer">
                <a className="admin-text-action" href={"mailto:" + item.email}>
                  <Mail size={15} aria-hidden="true" />
                  Reply by email
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <label>
                  Status
                  <select
                    aria-label="Status"
                    value={item.status}
                    disabled={busy}
                    onChange={(e) =>
                      void run(
                        () =>
                          api("/admin/inquiries/" + item.id, {
                            method: "PATCH",
                            body: JSON.stringify({ status: e.target.value }),
                          }),
                        "Inquiry status updated",
                      )
                    }
                  >
                    {["new", "read", "archived"].map((value) => (
                      <option key={value} value={value}>
                        {readable(value)}
                      </option>
                    ))}
                  </select>
                </label>
                {owners && (
                  <button
                    className="admin-danger"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Permanently delete the inquiry from ${item.name}? This cannot be undone.`,
                        )
                      )
                        void run(
                          () =>
                            api("/admin/inquiries/" + item.id, {
                              method: "DELETE",
                            }),
                          "Inquiry deleted",
                        );
                    }}
                  >
                    Delete inquiry
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title={data.length ? "No matching inquiries" : "A clear inbox"}
        >
          {data.length
            ? "Try another search or status filter."
            : "New website connection requests will appear here."}
        </EmptyState>
      )}
    </div>
  );
}

export function TeamAccess({ data, user, busy, run }) {
  return (
    <div data-component="admin-access" className="admin-access-layout">
      <section
        className="admin-surface admin-invite-panel"
        aria-label="Invite a collaborator"
      >
        <PanelHeading
          title="Invite a collaborator"
          description="Access is linked to their Google account."
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            void run(async () => {
              await api("/admin/invites", {
                method: "POST",
                body: JSON.stringify(Object.fromEntries(new FormData(form))),
              });
              form.reset();
            }, "Invitation created and email queued");
          }}
        >
          <fieldset disabled={busy}>
            <label>
              Google email
              <input
                type="email"
                name="email"
                required
                placeholder="colleague@example.com"
                autoComplete="email"
              />
            </label>
            <label>
              Role
              <select name="role">
                <option value="editor">Editor</option>
                <option value="owner">Owner</option>
              </select>
            </label>
            <button className="admin-primary">
              <Mail size={16} aria-hidden="true" />
              Invite administrator
            </button>
          </fieldset>
        </form>
        <div className="admin-role-guide">
          <div>
            <Users size={17} aria-hidden="true" />
            <p>
              <strong>Editor</strong>Manage collection content, images, and
              inquiries.
            </p>
          </div>
          <div>
            <ShieldCheck size={17} aria-hidden="true" />
            <p>
              <strong>Owner</strong>Full access, including site settings, team
              access, deletion, and system activity.
            </p>
          </div>
        </div>
      </section>
      <div className="admin-access-records">
        <section aria-label="Workspace members">
          <PanelHeading
            title="Workspace members"
            description={`${data.users.length} accounts with workspace access`}
          />
          {data.users.map((member) => (
            <article className="admin-surface admin-member" key={member.id}>
              <div className="admin-panel-heading">
                <div className="admin-member-identity">
                  <span className="admin-avatar" aria-hidden="true">
                    {member.email[0]?.toUpperCase()}
                  </span>
                  <div>
                    <h3>{member.email}</h3>
                    <small>
                      {member.id === user.id ? "Your account" : member.name}
                    </small>
                  </div>
                </div>
                <Badge status={member.disabled ? "disabled" : "ready"}>
                  {member.disabled ? "Disabled" : "Active"}
                </Badge>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  const disabled = form.get("disabled") === "on";
                  const role = form.get("role");
                  if (
                    !window.confirm(
                      `Update access for ${member.email}? Their current sessions will be signed out.`,
                    )
                  )
                    return;
                  void run(
                    () =>
                      api("/admin/users/" + member.id, {
                        method: "PATCH",
                        body: JSON.stringify({ role, disabled }),
                      }),
                    "Administrator access updated",
                  );
                }}
              >
                <fieldset
                  className="admin-member-controls"
                  disabled={member.id === user.id || busy}
                >
                  <label>
                    Role
                    <select name="role" defaultValue={member.role}>
                      <option value="editor">Editor</option>
                      <option value="owner">Owner</option>
                    </select>
                  </label>
                  <label className="admin-checkbox">
                    <input
                      name="disabled"
                      type="checkbox"
                      defaultChecked={member.disabled}
                    />
                    Disable access
                  </label>
                  <button>Update access</button>
                </fieldset>
              </form>
              {member.id === user.id && (
                <p className="admin-muted admin-small">
                  Your own access cannot be changed here.
                </p>
              )}
            </article>
          ))}
        </section>
        <section aria-label="Invitations">
          <PanelHeading
            title="Invitations"
            description="Invitations grant access; email delivery is tracked in Background jobs."
          />
          {data.invites.length ? (
            data.invites.map((invitation) => {
              const state = invitation.accepted_at
                ? "accepted"
                : new Date(invitation.expires_at) <= new Date()
                  ? "expired"
                  : "pending";
              return (
                <article
                  className="admin-surface admin-invitation"
                  key={invitation.id}
                >
                  <div>
                    <h3>{invitation.email}</h3>
                    <p className="admin-muted">
                      {readable(invitation.role)} · Expires{" "}
                      {dateTime(invitation.expires_at)}
                    </p>
                  </div>
                  <Badge status={state}>{readable(state)}</Badge>
                  {!invitation.accepted_at && (
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Revoke the invitation for ${invitation.email}?`,
                          )
                        )
                          void run(
                            () =>
                              api("/admin/invites/" + invitation.id, {
                                method: "DELETE",
                              }),
                            "Invitation revoked",
                          );
                      }}
                    >
                      Revoke invitation
                    </button>
                  )}
                </article>
              );
            })
          ) : (
            <EmptyState title="No invitations yet">
              Invite a colleague using their Google email address.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}

export function ActivityLog({ data }) {
  const [query, setQuery] = useState("");
  const records = data.filter((event) =>
    matches(
      query,
      event.action,
      readable(event.action),
      event.actor,
      event.resource,
    ),
  );
  return (
    <div data-component="admin-activity">
      <div className="admin-toolbar">
        <SearchField
          label="Search this activity page"
          placeholder="Search this page by action, actor, or resource…"
          value={query}
          onChange={setQuery}
        />
        <span className="admin-muted">
          {records.length} events on this page
        </span>
      </div>
      {records.length ? (
        <div className="admin-activity-list">
          {records.map((event) => (
            <details className="admin-audit-event" key={event.id}>
              <summary>
                <span className="admin-event-icon">
                  <Clock size={17} aria-hidden="true" />
                </span>
                <span className="admin-event-text">
                  <strong>{readable(event.action)}</strong>
                  <small>Actor: {event.actor}</small>
                </span>
                <time dateTime={event.created_at}>
                  {dateTime(event.created_at)}
                </time>
              </summary>
              <div className="admin-event-details">
                <p className="admin-muted">Resource: {event.resource}</p>
                <h3>Recorded event</h3>
                <pre>{JSON.stringify(event, null, 2)}</pre>
              </div>
            </details>
          ))}
        </div>
      ) : (
        <EmptyState
          title={query ? "No matching activity" : "Nothing recorded yet"}
        >
          {query
            ? "Try another action or clear the search."
            : "Changes to your workspace will appear here automatically."}
        </EmptyState>
      )}
    </div>
  );
}

export function BackgroundJobs({ data, busy, run }) {
  const [status, setStatus] = useState("all");
  const records = data.filter(
    (job) => status === "all" || status === job.status,
  );
  return (
    <div data-component="admin-jobs">
      <div className="admin-toolbar">
        <StatusFilter
          value={status}
          onChange={setStatus}
          options={["pending", "processing", "done", "failed"]}
        />
        <span className="admin-muted">
          {records.length} of {data.length} recent jobs
        </span>
        <button
          disabled={busy}
          onClick={() => void run(() => Promise.resolve(), "Jobs updated")}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Refresh jobs
        </button>
      </div>
      <p className="content-help">
        A published revision is not a deployment confirmation. Pending jobs may
        be waiting for the worker or a retry.
      </p>
      {records.length ? (
        <div className="admin-jobs-list">
          {records.map((job) => (
            <article className="admin-surface admin-job" key={job.id}>
              <div className="admin-panel-heading">
                <div>
                  <h2>{readable(job.type)}</h2>
                  <p className="admin-muted">
                    <time dateTime={job.created_at}>
                      {dateTime(job.created_at)}
                    </time>{" "}
                    · {job.attempts}{" "}
                    {job.attempts === 1 ? "attempt" : "attempts"}
                  </p>
                </div>
                <Badge status={job.status}>{readable(job.status)}</Badge>
              </div>
              {job.last_error && (
                <p className="admin-job-error">{job.last_error}</p>
              )}
              {job.status === "failed" && (
                <button
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () =>
                        api("/admin/jobs/" + job.id + "/retry", {
                          method: "POST",
                          body: "{}",
                        }),
                      "Retry queued",
                    )
                  }
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Retry
                </button>
              )}
              <details className="admin-job-details">
                <summary>Job details</summary>
                <p>Job ID: {job.id}</p>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            data.length ? "No jobs with this status" : "No background jobs yet"
          }
        >
          {data.length
            ? "Select another status to see recent jobs."
            : "Email, publishing, and media operations will appear here."}
        </EmptyState>
      )}
    </div>
  );
}
