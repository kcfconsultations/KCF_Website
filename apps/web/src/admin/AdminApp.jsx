import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/content";
import ContentFields from "./ContentFields";
import "./admin.css";
import Turnstile from "../components/Turnstile";
const memberTemplate = {
  name: "",
  role: "",
  memberType: "member",
  cohort: "",
  graduationYear: null,
  biography: "",
  skills: [],
  teamSlugs: [],
  projectCredits: [],
  placements: [],
  photo: "",
  links: [],
  featured: false,
  needsReview: false,
};
export default function AdminApp() {
  const [loginToken, setLoginToken] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const tab = location.pathname.split("/")[2] || "dashboard";
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [entries, setEntries] = useState([]);
  const [media, setMedia] = useState([]);
  const [selected, setSelected] = useState(null);
  const [revisions, setRevisions] = useState([]);
  const [type, setType] = useState("member");
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    document.title = "KCF Administration";
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex, nofollow");
    void api("/admin/me")
      .then(setUser)
      .catch((e) => setError(e.message))
      .finally(() => setChecking(false));
  }, []);
  const refresh = useCallback(
    async function refresh() {
      if (tab === "content") {
        const [rows, assets] = await Promise.all([
          api("/admin/content"),
          api("/admin/media"),
        ]);
        setEntries(rows);
        setMedia(assets);
      } else
        setData(
          await api(
            "/admin/" +
              (tab === "admins" ? "invites" : tab) +
              (tab === "inquiries" || tab === "audit"
                ? `?offset=${offset}`
                : ""),
          ),
        );
    },
    [tab, offset],
  );
  useEffect(() => {
    if (!user) return;
    void Promise.resolve()
      .then(() => {
        setData(null);
        setSelected(null);
        setError("");
        return refresh();
      })
      .catch((e) => setError(e.message));
  }, [user, refresh]);
  async function run(fn, success = "Saved") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
      if (success) setMessage(success);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function select(entry) {
    setSelected({
      ...structuredClone(entry),
      payload:
        entry.type === "case-study"
          ? { cover: "", ...entry.payload }
          : entry.payload,
    });
    setRevisions(await api("/admin/content/" + entry.id + "/revisions"));
  }
  async function create() {
    const rows = await api("/admin/templates");
    const template = rows.find((r) => r.type === type);
    setSelected({
      type,
      slug: "",
      order: entries.filter((e) => e.type === type).length,
      enabled: true,
      payload:
        type === "member"
          ? memberTemplate
          : type === "team"
            ? { name: "", description: "", needsReview: false }
            : template?.payload || {},
    });
    setRevisions([]);
  }
  async function save() {
    const body = {
      order: selected.order,
      enabled: selected.enabled,
      payload: selected.payload,
    };
    const result = await api(
      "/admin/content" + (selected.id ? "/" + selected.id : ""),
      {
        method: selected.id ? "PUT" : "POST",
        body: JSON.stringify(
          selected.id
            ? { ...body, expectedVersion: selected.version }
            : { ...body, type: selected.type, slug: selected.slug },
        ),
      },
    );
    await select({
      ...selected,
      id: result.id,
      version: result.version,
      payload: result.revision.payload,
    });
  }
  async function publish(action, revisionId) {
    const result = await api("/admin/content/" + selected.id + "/" + action, {
      method: "POST",
      body: JSON.stringify({
        expectedVersion: selected.version,
        ...(revisionId ? { revisionId } : {}),
      }),
    });
    await select((await api("/admin/content")).find((e) => e.id === result.id));
  }
  const owners = user?.role === "owner";
  const dirty =
    selected?.id &&
    revisions[0] &&
    (JSON.stringify(selected.payload) !==
      JSON.stringify(revisions[0].payload) ||
      selected.order !== revisions[0].ordering ||
      selected.enabled !== revisions[0].enabled);
  return (
    <div className="kcf-admin">
      <header>
        <Link to="/admin/dashboard">KCF Administration</Link>
        <Link to="/">Public website</Link>
        {user && (
          <button
            onClick={() =>
              run(async () => {
                await api("/auth/sign-out", { method: "POST", body: "{}" });
                setUser(null);
              }, "Signed out")
            }
          >
            Sign out
          </button>
        )}
      </header>
      {!user ? (
        <main>
          <h1>Administrator sign in</h1>
          <p>Use the Google account invited by a KCF owner.</p>
          <Turnstile onToken={setLoginToken} />
          {checking ? (
            <p>Checking session…</p>
          ) : (
            <button
              disabled={busy || !loginToken}
              onClick={() =>
                run(async () => {
                  const result = await api("/auth/sign-in/social", {
                    method: "POST",
                    headers: { "X-Turnstile-Token": loginToken },
                    body: JSON.stringify({
                      provider: "google",
                      callbackURL: window.location.origin + "/admin/dashboard",
                    }),
                  });
                  if (result.url) window.location.assign(result.url);
                }, "Opening Google")
              }
            >
              Continue with Google
            </button>
          )}
          <p role="alert">{error}</p>
        </main>
      ) : (
        <>
          <nav aria-label="Admin sections">
            {[
              "dashboard",
              "content",
              "media",
              "inquiries",
              ...(owners ? ["admins", "audit", "jobs"] : []),
            ].map((name) => (
              <button
                key={name}
                aria-current={tab === name ? "page" : undefined}
                onClick={() => {
                  setOffset(0);
                  navigate("/admin/" + name);
                }}
              >
                {name}
              </button>
            ))}
          </nav>
          <main>
            <h1>{tab}</h1>
            <p>
              {user.name} · {user.role}
            </p>
            <p role="alert" className="admin-error">
              {error}
            </p>
            <p role="status">{message}</p>
            {tab === "dashboard" && data && (
              <>
                <h2>Content</h2>
                <ul>
                  {data.counts.map((c) => (
                    <li key={c.type}>
                      {c.type}: {c.count}
                    </li>
                  ))}
                </ul>
                <p>New inquiries: {data.inquiries}</p>
                <h2>Background deliveries</h2>
                <ul>
                  {data.jobs.map((j) => (
                    <li key={j.status}>
                      {j.status}: {j.count}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {tab === "content" && (
              <div className="admin-content">
                <aside>
                  <label>
                    Collection
                    <select
                      value={type}
                      onChange={(e) => {
                        setType(e.target.value);
                        setSelected(null);
                      }}
                    >
                      {[
                        "site-settings",
                        "page",
                        "home",
                        "pillar",
                        "radar-hotspot",
                        "marquee-item",
                        "case-page",
                        "case-study",
                        "simulator-case",
                        "member-page",
                        "member",
                        "team",
                        "connect-page",
                        "ticker-config",
                      ].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    disabled={busy || (type === "site-settings" && !owners)}
                    onClick={() => run(create, "New draft ready")}
                  >
                    New entry
                  </button>
                  <ul>
                    {entries
                      .filter((e) => e.type === type)
                      .map((e) => (
                        <li key={e.id}>
                          <button
                            onClick={() => run(() => select(e), "")}
                            aria-current={
                              selected?.id === e.id ? "true" : undefined
                            }
                          >
                            {e.slug} · {e.status}
                            {e.payload.needsReview ? " · Needs review" : ""}
                          </button>
                        </li>
                      ))}
                  </ul>
                </aside>
                {selected && (
                  <section>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void run(
                          save,
                          "Draft saved; publish to update the website",
                        );
                      }}
                    >
                      <label>
                        Slug
                        <input
                          value={selected.slug}
                          disabled={!!selected.id}
                          onChange={(e) =>
                            setSelected({ ...selected, slug: e.target.value })
                          }
                          required
                          pattern="[a-z0-9][a-z0-9-]*"
                        />
                      </label>
                      <label>
                        Order
                        <input
                          type="number"
                          value={selected.order}
                          min={0}
                          onChange={(e) =>
                            setSelected({
                              ...selected,
                              order: Number(e.target.value),
                            })
                          }
                        />
                      </label>
                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={selected.enabled}
                          onChange={(e) =>
                            setSelected({
                              ...selected,
                              enabled: e.target.checked,
                            })
                          }
                        />
                        Enabled in published website
                      </label>
                      <ContentFields
                        value={selected.payload}
                        media={media}
                        onChange={(payload) =>
                          setSelected({ ...selected, payload })
                        }
                      />
                      <button
                        disabled={
                          busy || (selected.type === "site-settings" && !owners)
                        }
                      >
                        Save draft
                      </button>
                    </form>
                    {selected.id && (
                      <>
                        <div className="admin-actions">
                          <button
                            disabled={
                              busy ||
                              dirty ||
                              (selected.type === "site-settings" && !owners)
                            }
                            onClick={() =>
                              run(
                                () => publish("publish"),
                                "Latest saved revision published",
                              )
                            }
                          >
                            Publish saved revision
                          </button>
                          <button
                            disabled={
                              busy ||
                              (selected.type === "site-settings" && !owners)
                            }
                            onClick={() =>
                              run(() => publish("unpublish"), "Unpublished")
                            }
                          >
                            Unpublish
                          </button>
                        </div>
                        {dirty && (
                          <p>Save your changes as a draft before publishing.</p>
                        )}
                        <h2>Revision history</h2>
                        {revisions.map((r) => (
                          <details key={r.id}>
                            <summary>
                              Version {r.version} · {r.status} ·{" "}
                              {new Date(r.created_at).toLocaleString()}
                            </summary>
                            <pre>{JSON.stringify(r.payload, null, 2)}</pre>
                            <button
                              disabled={busy}
                              onClick={() =>
                                setSelected({
                                  ...selected,
                                  payload: structuredClone(r.payload),
                                  order: r.ordering,
                                  enabled: r.enabled,
                                })
                              }
                            >
                              Load into editor
                            </button>
                            {owners && (
                              <button
                                disabled={busy}
                                onClick={() =>
                                  run(
                                    () => publish("rollback", r.id),
                                    "Revision restored and published",
                                  )
                                }
                              >
                                Restore and publish
                              </button>
                            )}
                          </details>
                        ))}
                      </>
                    )}
                  </section>
                )}
              </div>
            )}
            {tab === "media" && (
              <>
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
                      for (const [k, v] of Object.entries(signed.params))
                        upload.set(k, String(v));
                      upload.set("signature", signed.signature);
                      upload.set("api_key", signed.apiKey);
                      const result = await fetch(
                        "https://api.cloudinary.com/v1_1/" +
                          signed.cloudName +
                          "/image/upload",
                        { method: "POST", body: upload },
                      );
                      if (!result.ok) throw new Error("Media upload failed");
                      await api(
                        "/admin/media/" + signed.asset.id + "/complete",
                        { method: "POST", body: "{}" },
                      );
                      form.reset();
                    }, "Media uploaded");
                  }}
                >
                  <label>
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
                    <input name="alt" required maxLength={500} />
                  </label>
                  <label>
                    Caption
                    <input name="caption" />
                  </label>
                  <button disabled={busy}>Upload image</button>
                </form>
                {Array.isArray(data) &&
                  data.map((m) => (
                    <article key={m.id}>
                      {m.url && <img src={m.url} alt={m.alt} width={120} />}
                      <h2>{m.name}</h2>
                      <p>{m.status}</p>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const body = Object.fromEntries(
                            new FormData(e.currentTarget),
                          );
                          void run(() =>
                            api("/admin/media/" + m.id, {
                              method: "PATCH",
                              body: JSON.stringify(body),
                            }),
                          );
                        }}
                      >
                        <label>
                          Alt text
                          <input name="alt" defaultValue={m.alt} required />
                        </label>
                        <label>
                          Caption
                          <input name="caption" defaultValue={m.caption} />
                        </label>
                        <button disabled={busy}>Save metadata</button>
                      </form>
                      <button
                        onClick={() =>
                          run(
                            async () =>
                              setMessage(
                                JSON.stringify(
                                  await api(
                                    "/admin/media/" + m.id + "/references",
                                  ),
                                ),
                              ),
                            "",
                          )
                        }
                      >
                        Show references
                      </button>
                      {owners && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            run(
                              () =>
                                api("/admin/media/" + m.id, {
                                  method: "DELETE",
                                }),
                              "Media scheduled for deletion",
                            )
                          }
                        >
                          Delete unreferenced image
                        </button>
                      )}
                    </article>
                  ))}
              </>
            )}
            {tab === "inquiries" && (
              <>
                <button
                  onClick={() =>
                    run(async () => {
                      const csv = await api("/admin/inquiries/export");
                      const url = URL.createObjectURL(
                        new Blob([csv], { type: "text/csv" }),
                      );
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "inquiries.csv";
                      a.click();
                      URL.revokeObjectURL(url);
                    }, "Exported")
                  }
                >
                  Export CSV
                </button>
                {Array.isArray(data) &&
                  data.map((i) => (
                    <article key={i.id}>
                      <h2>
                        {i.name} · {i.audience}
                      </h2>
                      <a href={"mailto:" + i.email}>{i.email}</a>
                      <p>{i.organization}</p>
                      <p className="admin-message">{i.message}</p>
                      <p>{new Date(i.created_at).toLocaleString()}</p>
                      <label>
                        Status
                        <select
                          aria-label="Status"
                          value={i.status}
                          onChange={(e) =>
                            run(() =>
                              api("/admin/inquiries/" + i.id, {
                                method: "PATCH",
                                body: JSON.stringify({
                                  status: e.target.value,
                                }),
                              }),
                            )
                          }
                        >
                          {["new", "read", "archived"].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                      {owners && (
                        <button
                          onClick={() =>
                            run(
                              () =>
                                api("/admin/inquiries/" + i.id, {
                                  method: "DELETE",
                                }),
                              "Inquiry deleted",
                            )
                          }
                        >
                          Delete inquiry
                        </button>
                      )}
                    </article>
                  ))}
              </>
            )}
            {tab === "admins" && owners && (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    void run(async () => {
                      await api("/admin/invites", {
                        method: "POST",
                        body: JSON.stringify(
                          Object.fromEntries(new FormData(form)),
                        ),
                      });
                      form.reset();
                    }, "Invitation created; share the admin URL with this person");
                  }}
                >
                  <label>
                    Google email
                    <input type="email" name="email" required />
                  </label>
                  <label>
                    Role
                    <select name="role">
                      <option>editor</option>
                      <option>owner</option>
                    </select>
                  </label>
                  <button disabled={busy}>Invite administrator</button>
                </form>
                {data?.invites.map((i) => (
                  <article key={i.id}>
                    <p>
                      {i.email} · {i.role} · expires{" "}
                      {new Date(i.expires_at).toLocaleString()}
                    </p>
                    <button
                      onClick={() =>
                        run(
                          () =>
                            api("/admin/invites/" + i.id, { method: "DELETE" }),
                          "Invitation revoked",
                        )
                      }
                    >
                      Revoke invitation
                    </button>
                  </article>
                ))}
                {data?.users.map((u) => (
                  <article key={u.id}>
                    <h2>{u.email}</h2>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void run(() =>
                          api("/admin/users/" + u.id, {
                            method: "PATCH",
                            body: JSON.stringify({
                              role: f.get("role"),
                              disabled: f.get("disabled") === "on",
                            }),
                          }),
                        );
                      }}
                    >
                      <label>
                        Role
                        <select name="role" defaultValue={u.role}>
                          <option>editor</option>
                          <option>owner</option>
                        </select>
                      </label>
                      <label className="admin-checkbox">
                        <input
                          name="disabled"
                          type="checkbox"
                          defaultChecked={u.disabled}
                        />
                        Disabled
                      </label>
                      <button disabled={u.id === user.id || busy}>
                        Update access
                      </button>
                    </form>
                  </article>
                ))}
              </>
            )}
            {tab === "audit" &&
              Array.isArray(data) &&
              data.map((a) => (
                <details key={a.id}>
                  <summary>
                    {new Date(a.created_at).toLocaleString()} · {a.action} ·{" "}
                    {a.actor}
                  </summary>
                  <pre>{JSON.stringify(a, null, 2)}</pre>
                </details>
              ))}
            {tab === "jobs" &&
              Array.isArray(data) &&
              data.map((j) => (
                <article key={j.id}>
                  <p>
                    {j.type} · {j.status} · attempts {j.attempts}
                  </p>
                  <p>{j.last_error}</p>
                  {j.status === "failed" && (
                    <button
                      onClick={() =>
                        run(
                          () =>
                            api("/admin/jobs/" + j.id + "/retry", {
                              method: "POST",
                              body: "{}",
                            }),
                          "Retry queued",
                        )
                      }
                    >
                      Retry
                    </button>
                  )}
                </article>
              ))}
            {["audit", "inquiries"].includes(tab) && (
              <div className="admin-actions">
                <button
                  disabled={offset === 0}
                  onClick={() => setOffset((n) => Math.max(0, n - 100))}
                >
                  Previous page
                </button>
                <button
                  disabled={!Array.isArray(data) || data.length < 100}
                  onClick={() => setOffset((n) => n + 100)}
                >
                  Next page
                </button>
              </div>
            )}
          </main>
        </>
      )}
    </div>
  );
}
