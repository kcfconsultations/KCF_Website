import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/content";
import ContentWorkspace from "./ContentWorkspace";
import Dashboard from "./Dashboard";
import "./admin.css";
import Turnstile from "../components/Turnstile";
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
  const [response, setResponse] = useState(null);
  const requestSequence = useRef(0);
  const contentLeaveGuard = useRef(null);
  const registerContentGuard = useCallback((guard) => {
    contentLeaveGuard.current = guard;
  }, []);
  const [offset, setOffset] = useState(0);
  const requestKey = `${tab}:${offset}`;
  // A route changes before its effect runs. Never render another section's data.
  const data = response?.key === requestKey ? response.value : null;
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
    async function refresh(signal) {
      if (tab === "content") return;
      const sequence = ++requestSequence.current;
      const value = await api(
        "/admin/" +
          (tab === "admins" ? "invites" : tab) +
          (tab === "inquiries" || tab === "audit" ? `?offset=${offset}` : ""),
        signal
          ? { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) }
          : {},
      );
      if (sequence === requestSequence.current && !signal?.aborted)
        setResponse({ key: requestKey, value });
    },
    [tab, offset, requestKey],
  );
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    void Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return;
        setResponse(null);
        setError("");
        setMessage("");
        return refresh(controller.signal);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => {
      controller.abort();
      requestSequence.current += 1;
    };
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
  const owners = user?.role === "owner";
  return (
    <div
      className="kcf-admin"
      onClickCapture={(event) => {
        const link = event.target.closest("a[href]");
        if (
          tab === "content" &&
          link &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          link.getAttribute("href") !== location.pathname &&
          contentLeaveGuard.current &&
          !contentLeaveGuard.current()
        ) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <header>
        <Link to="/admin/dashboard">KCF Administration</Link>
        <Link to="/">Public website</Link>
        {user && (
          <button
            onClick={() => {
              if (contentLeaveGuard.current && !contentLeaveGuard.current())
                return;
              return run(async () => {
                await api("/auth/sign-out", { method: "POST", body: "{}" });
                setUser(null);
              }, "Signed out");
            }}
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
                  if (tab === "content" && name === tab) return;
                  if (
                    name !== tab &&
                    contentLeaveGuard.current &&
                    !contentLeaveGuard.current()
                  )
                    return;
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
            {tab !== "content" && <p role="status">{message}</p>}
            {tab !== "content" && !data && !error && (
              <p role="status">Loading {tab}…</p>
            )}
            {tab !== "content" && error && (
              <button
                disabled={busy}
                onClick={() => run(() => Promise.resolve(), "")}
              >
                Retry loading
              </button>
            )}
            {tab === "dashboard" && data && (
              <Dashboard
                data={data}
                owner={owners}
                busy={busy}
                onRefresh={() =>
                  run(() => Promise.resolve(), "Dashboard updated")
                }
              />
            )}
            {tab === "content" && (
              <ContentWorkspace
                owner={owners}
                onLeaveGuard={registerContentGuard}
              />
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
                {data?.invites?.map((i) => (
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
                {data?.users?.map((u) => (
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
