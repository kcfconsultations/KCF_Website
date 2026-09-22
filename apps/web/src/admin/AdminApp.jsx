import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Files,
  Image,
  Inbox,
  Users,
  History,
  Workflow,
  ArrowUpRight,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { api } from "../lib/content";
import ContentWorkspace from "./ContentWorkspace";
import Dashboard from "./Dashboard";
import {
  MediaLibrary,
  InquiryInbox,
  TeamAccess,
  ActivityLog,
  BackgroundJobs,
} from "./AdminPanels";
import { Badge } from "./AdminUI";
import Turnstile from "../components/Turnstile";
import "./admin.css";

const pages = {
  dashboard: {
    label: "Overview",
    icon: LayoutDashboard,
    description:
      "Your content, conversations, and next steps. All in one place.",
  },
  content: {
    label: "Content",
    icon: Files,
    description:
      "Shape the website. Save your work, review its history, then publish.",
  },
  media: {
    label: "Media library",
    icon: Image,
    description: "A shared home for the images that tell the KCF story.",
  },
  inquiries: {
    label: "Inquiries",
    icon: Inbox,
    description:
      "Conversations start here. Review messages and keep track of follow-ups.",
  },
  admins: {
    label: "Team access",
    icon: Users,
    description:
      "Invite collaborators and manage who can work in this workspace.",
    owner: true,
  },
  audit: {
    label: "Activity log",
    icon: History,
    description: "An immutable record of changes across your workspace.",
    owner: true,
  },
  jobs: {
    label: "Background jobs",
    icon: Workflow,
    description:
      "Review email deliveries, deployment requests, and media cleanup.",
    owner: true,
  },
};

export default function AdminApp() {
  const [loginToken, setLoginToken] = useState("");
  const location = useLocation();
  const tab = location.pathname.split("/")[2] || "dashboard";
  const page = pages[tab];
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
  const owners = user?.role === "owner";
  const allowed = page && (!page.owner || owners);
  const requestKey = tab + ":" + offset;
  const data = response?.key === requestKey ? response.value : null;
  useEffect(() => {
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex, nofollow");
    void api("/admin/me")
      .then(setUser)
      .catch((e) => setError(e.message))
      .finally(() => setChecking(false));
  }, []);
  useEffect(() => {
    document.title = (page?.label || "Workspace") + " · KCF Administration";
  }, [page]);
  const refresh = useCallback(
    async function refresh(signal) {
      if (tab === "content" || !allowed) return;
      const sequence = ++requestSequence.current;
      const value = await api(
        "/admin/" +
          (tab === "admins" ? "invites" : tab) +
          (["inquiries", "audit"].includes(tab) ? "?offset=" + offset : ""),
        signal
          ? { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) }
          : {},
      );
      if (sequence === requestSequence.current && !signal?.aborted)
        setResponse({ key: requestKey, value });
    },
    [tab, offset, requestKey, allowed],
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
  async function run(fn, success = "Saved", shouldRefresh = true) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
      if (success) setMessage(success);
      if (shouldRefresh) await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const props = { data, owners, busy, run };
  return (
    <div
      className={
        "kcf-admin " + (user ? "admin-authenticated" : "admin-signed-out")
      }
      data-component="admin-workspace"
      onClickCapture={(event) => {
        const link = event.target.closest("a[href]");
        if (
          tab === "content" &&
          link &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !link.getAttribute("href").startsWith("#") &&
          link.getAttribute("href") !== location.pathname &&
          contentLeaveGuard.current &&
          !contentLeaveGuard.current()
        ) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <a className="admin-skip" href="#admin-main">
        Skip to workspace
      </a>
      {user && (
        <aside className="admin-sidebar">
          <Link className="admin-brand" to="/admin/dashboard">
            <span className="admin-monogram">K</span>
            <span>
              KCF<span className="admin-brand-caption">Administration</span>
            </span>
          </Link>
          <nav aria-label="Admin sections">
            <span className="admin-nav-caption">Workspace</span>
            {Object.entries(pages)
              .filter(([, item]) => !item.owner || owners)
              .map(([name, item]) => {
                const Icon = item.icon;
                return (
                  <React.Fragment key={name}>
                    {name === "admins" && (
                      <span className="admin-nav-caption">Administration</span>
                    )}
                    <Link
                      to={"/admin/" + name}
                      aria-current={tab === name ? "page" : undefined}
                      onClick={(event) => {
                        if (
                          event.ctrlKey ||
                          event.metaKey ||
                          event.shiftKey ||
                          event.altKey
                        )
                          return;
                        if (name === tab) event.preventDefault();
                        else setOffset(0);
                      }}
                    >
                      <Icon size={18} aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  </React.Fragment>
                );
              })}
          </nav>
          <div className="admin-account">
            <span className="admin-avatar" aria-hidden="true">
              {(user.email || user.name || "K")[0].toUpperCase()}
            </span>
            <div>
              <strong>{user.email}</strong>
              <small>
                {user.name} · {user.role}
              </small>
            </div>
          </div>
        </aside>
      )}
      <div className="admin-body">
        <header className="admin-topbar">
          <span className="admin-breadcrumb">
            KCF workspace <span aria-hidden="true">/</span>{" "}
            <strong>{user ? page?.label || "Not found" : "Welcome"}</strong>
          </span>
          <div className="admin-topbar-actions">
            <Link to="/">
              Public website <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            {user && (
              <button
                disabled={busy}
                type="button"
                onClick={() => {
                  if (contentLeaveGuard.current && !contentLeaveGuard.current())
                    return;
                  return run(
                    async () => {
                      await api("/auth/sign-out", {
                        method: "POST",
                        body: "{}",
                      });
                      setUser(null);
                      setLoginToken("");
                    },
                    "Signed out",
                    false,
                  );
                }}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        </header>
        {!user ? (
          <main id="admin-main" className="admin-login" tabIndex={-1}>
            <div className="admin-login-card">
              <span className="admin-monogram">K</span>
              <p className="admin-eyebrow">KCF ADMINISTRATION</p>
              <h1>Administrator sign in</h1>
              <p className="admin-muted">
                Welcome back. Use the Google account invited by a KCF owner to
                access your workspace.
              </p>
              <Turnstile onToken={setLoginToken} />
              {checking ? (
                <p role="status">Checking session…</p>
              ) : (
                <button
                  className="admin-primary admin-google"
                  disabled={busy || !loginToken}
                  onClick={() =>
                    run(async () => {
                      const result = await api("/auth/sign-in/social", {
                        method: "POST",
                        headers: { "X-Turnstile-Token": loginToken },
                        body: JSON.stringify({
                          provider: "google",
                          callbackURL:
                            window.location.origin + "/admin/dashboard",
                        }),
                      });
                      if (result.url) window.location.assign(result.url);
                    }, "Opening Google")
                  }
                >
                  Continue with Google
                </button>
              )}
              <p role="alert" className="admin-error">
                {error}
              </p>
              <p role="status">{message}</p>
              <div className="admin-login-note">
                <ShieldCheck size={16} aria-hidden="true" /> Invitation-only
                access · Secure Google sign-in
              </div>
            </div>
          </main>
        ) : (
          <main id="admin-main" tabIndex={-1}>
            <div className="admin-page-heading">
              <div>
                <p className="admin-eyebrow">
                  {page?.owner ? "ADMINISTRATION" : "WORKSPACE"}
                </p>
                <h1>{page?.label || "Page not found"}</h1>
                <p>
                  {page?.description || "This workspace page does not exist."}
                </p>
              </div>
              <Badge status="neutral">
                {owners ? "Owner workspace" : "Editor workspace"}
              </Badge>
            </div>
            <p role="alert" className="admin-error">
              {error}
            </p>
            {tab !== "content" && (
              <p role="status" className="admin-feedback">
                {message}
              </p>
            )}
            {!allowed ? (
              <div className="admin-empty">
                <h2>
                  {page
                    ? "Owner access required"
                    : "Let’s get you back to work"}
                </h2>
                <Link to="/admin/dashboard">Return to overview →</Link>
              </div>
            ) : (
              <>
                {tab !== "content" && !data && !error && (
                  <div className="admin-loading" role="status">
                    <span className="admin-loading-dot" />
                    Loading {page.label.toLowerCase()}…
                  </div>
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
                {data && tab === "media" && <MediaLibrary {...props} />}
                {data && tab === "inquiries" && (
                  <InquiryInbox key={offset} {...props} />
                )}
                {data && tab === "admins" && (
                  <TeamAccess {...props} user={user} />
                )}
                {data && tab === "audit" && (
                  <ActivityLog key={offset} data={data} />
                )}
                {data && tab === "jobs" && <BackgroundJobs {...props} />}
                {["audit", "inquiries"].includes(tab) && (
                  <div className="admin-pagination">
                    <span>
                      Page {Math.floor(offset / 100) + 1} · {data?.length || 0}{" "}
                      records loaded
                    </span>
                    <div className="admin-actions">
                      <button
                        disabled={busy || offset === 0}
                        onClick={() => setOffset((n) => Math.max(0, n - 100))}
                      >
                        Previous page
                      </button>
                      <button
                        disabled={
                          busy || !Array.isArray(data) || data.length < 100
                        }
                        onClick={() => setOffset((n) => n + 100)}
                      >
                        Next page
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
            <footer className="admin-footer">
              <span>KCF Administration</span>
              <span>A considered space for your work.</span>
            </footer>
          </main>
        )}
      </div>
    </div>
  );
}
