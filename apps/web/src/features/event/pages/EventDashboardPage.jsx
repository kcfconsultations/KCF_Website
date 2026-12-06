import React, { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  ClipboardCheck,
  Loader2,
  LogOut,
  QrCode,
  Star,
  Users,
} from "lucide-react";
import {
  DEFAULT_EVENT_EXTRA_FIELDS,
  isCmsRole,
  OFFICE_ROLE,
} from "@kcf/contracts";
import {
  fetchEventConfig,
  fetchEventStaffMe,
  signOutStaff,
} from "../services/recruitment-client.js";
import { eventPath, isEventHost, MAIN_SITE_ORIGIN } from "../event.manifest.js";
import {
  getCachedDashboardSnapshot,
  getDashboardConnectionState,
  isConnectionOrDbError,
  reportDashboardConnectionLost,
  reportDashboardConnectionRestored,
  subscribeDashboardConnection,
} from "../dashboard/dashboard-connection.js";
import DatabaseOfflineView from "../dashboard/DatabaseOfflineView.jsx";
import EventToast from "../dashboard/EventToast.jsx";
import RegistrationsTab from "../dashboard/RegistrationsTab.jsx";
import AttendanceTab from "../dashboard/AttendanceTab.jsx";
import ProctorTerminalTab from "../dashboard/ProctorTerminalTab.jsx";
import NominationsTab from "../dashboard/NominationsTab.jsx";
import FeedbackTab from "../dashboard/FeedbackTab.jsx";

const VALID_DASHBOARD_TABS = new Set([
  "registrations",
  "attendance",
  "proctor",
  "nominations",
  "feedback",
]);

function resolveTabFromHash(hash, isLead) {
  const raw = String(hash || "").replace(/^#/, "").trim().toLowerCase();
  if (!VALID_DASHBOARD_TABS.has(raw)) return "registrations";
  if ((raw === "nominations" || raw === "feedback") && !isLead) {
    return "registrations";
  }
  return raw;
}

export default function EventDashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [actor, setActor] = useState(null);
  const [authStatus, setAuthStatus] = useState("checking"); // checking | authenticated | unauthenticated
  const [signingOut, setSigningOut] = useState(false);
  const [formSchema, setFormSchema] = useState(DEFAULT_EVENT_EXTRA_FIELDS);
  const [connection, setConnection] = useState(() =>
    getDashboardConnectionState(),
  );
  const [retrying, setRetrying] = useState(false);

  const checkSessionAndConfig = useCallback(async () => {
    try {
      const [me, cfg] = await Promise.all([
        fetchEventStaffMe(),
        fetchEventConfig().catch(() => null),
      ]);
      if (cfg?.formSchema?.length) setFormSchema(cfg.formSchema);
      reportDashboardConnectionRestored();
      if (me?.id) {
        setActor(me);
        setAuthStatus("authenticated");
      } else {
        setActor(null);
        setAuthStatus("unauthenticated");
      }
      return true;
    } catch (err) {
      if (isConnectionOrDbError(err)) {
        reportDashboardConnectionLost(err);
        return false;
      }
      setActor(null);
      setAuthStatus("unauthenticated");
      return false;
    }
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutStaff();
    } finally {
      setActor(null);
      setAuthStatus("unauthenticated");
      setSigningOut(false);
      navigate(eventPath("dashboard/login"), { replace: true });
    }
  }

  async function handleRetryConnection() {
    setRetrying(true);
    try {
      await checkSessionAndConfig();
    } finally {
      setRetrying(false);
    }
  }

  useEffect(() => {
    const unsubscribe = subscribeDashboardConnection(setConnection);
    const handleBrowserOffline = () => {
      reportDashboardConnectionLost("Browser is offline");
    };
    window.addEventListener("offline", handleBrowserOffline);
    return () => {
      unsubscribe();
      window.removeEventListener("offline", handleBrowserOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchEventStaffMe(),
      fetchEventConfig().catch(() => null),
    ])
      .then(([me, cfg]) => {
        if (!active) return;
        if (cfg?.formSchema?.length) setFormSchema(cfg.formSchema);
        reportDashboardConnectionRestored();
        if (me?.id) {
          setActor(me);
          setAuthStatus("authenticated");
        } else {
          setActor(null);
          setAuthStatus("unauthenticated");
        }
      })
      .catch((err) => {
        if (!active) return;
        if (isConnectionOrDbError(err)) {
          reportDashboardConnectionLost(err);
          return;
        }
        setActor(null);
        setAuthStatus("unauthenticated");
      });
    return () => {
      active = false;
    };
  }, []);

  // Periodic live DB heartbeat so an outage immediately switches away from stale UI
  useEffect(() => {
    if (authStatus !== "authenticated" || connection.offline) return undefined;
    const timer = setInterval(() => {
      fetchEventStaffMe().catch((err) => {
        if (!isConnectionOrDbError(err)) {
          setActor(null);
          setAuthStatus("unauthenticated");
        }
      });
    }, 20000);
    return () => clearInterval(timer);
  }, [authStatus, connection.offline]);

  const isLead = isCmsRole(actor?.role);
  const isOffice = actor?.role === OFFICE_ROLE;
  const activeTab = resolveTabFromHash(location.hash, isLead);

  function selectTab(tabId) {
    navigate(
      { pathname: location.pathname, hash: `#${tabId}` },
      { replace: true },
    );
  }

  const tabs = [
    { id: "registrations", label: "Registrations", icon: Users },
    { id: "attendance", label: "Attendance", icon: QrCode },
    { id: "proctor", label: "Proctor", icon: ClipboardCheck },
    ...(isLead
      ? [
          { id: "nominations", label: "Nominations", icon: Award },
          { id: "feedback", label: "Feedback", icon: Star },
        ]
      : []),
  ];

  const cachedSnapshot = connection.offline
    ? getCachedDashboardSnapshot()
    : { rows: [], updatedAt: null };

  return (
    <div
      data-page="event-dashboard"
      className="min-h-dvh bg-[var(--ev-dash-canvas)] text-[var(--ev-dash-ink)]"
    >
      <EventToast />

      <a href="#event-dashboard-main" className="skip-link">
        Skip to event dashboard
      </a>

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[var(--ev-dash-canvas)]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <Link
              to={eventPath()}
              className="ev-btn-glass inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 text-[#ED2338]"
                aria-hidden="true"
              />
              <span>Event page</span>
            </Link>
            <span className="ev-heading-font text-base font-semibold text-[var(--ev-dash-ink)]">
              KCF Events
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {actor && !connection.offline ? (
              <>
                <span className="hidden items-center gap-2 rounded-md border border-white/[0.08] bg-[var(--ev-dash-surface)] px-3 py-1 text-xs text-[#cbd5e1] sm:inline-flex">
                  <span>{actor.name || actor.email}</span>
                  <span className="rounded bg-[#ED2338]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#f87171] capitalize">
                    {actor.role}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="ev-btn-glass inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
            ) : null}
            {isEventHost() ? (
              <a
                href={MAIN_SITE_ORIGIN}
                className="ev-btn-glass inline-flex items-center gap-1 rounded-md px-3.5 py-1.5 text-xs"
              >
                <span>Main site</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <Link
                to="/"
                className="ev-btn-glass inline-flex items-center gap-1 rounded-md px-3.5 py-1.5 text-xs"
              >
                <span>Main site</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main
        id="event-dashboard-main"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        {connection.offline ? (
          <DatabaseOfflineView
            reason={connection.reason}
            retrying={retrying}
            onRetry={() => void handleRetryConnection()}
            cachedCount={cachedSnapshot.rows.length}
            cachedAt={cachedSnapshot.updatedAt}
          />
        ) : authStatus === "checking" ? (
          <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-12 text-sm text-[var(--ev-dash-muted)]">
            <Loader2
              className="h-4 w-4 animate-spin text-[#ED2338]"
              aria-hidden="true"
            />
            <span>Checking session</span>
          </div>
        ) : authStatus === "unauthenticated" ? (
          <Navigate to={eventPath("dashboard/login")} replace />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="ev-heading-font text-2xl font-semibold tracking-tight text-[var(--ev-dash-ink)] sm:text-3xl">
                Recruitment Dashboard
              </h1>

              <div
                role="group"
                aria-label="Event dashboard sections"
                className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[var(--ev-dash-surface)] p-1.5"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectTab(tab.id)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
                        active
                          ? "bg-[#991b1b] text-white"
                          : "text-[#cbd5e1] hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeTab === "registrations" ? (
              <RegistrationsTab isOffice={isOffice} />
            ) : null}
            {activeTab === "attendance" ? (
              <AttendanceTab formSchema={formSchema} isOffice={isOffice} />
            ) : null}
            {activeTab === "proctor" ? (
              <ProctorTerminalTab
                actor={actor}
                formSchema={formSchema}
                isOffice={isOffice}
              />
            ) : null}
            {activeTab === "nominations" && isLead ? (
              <NominationsTab formSchema={formSchema} isOffice={isOffice} />
            ) : null}
            {activeTab === "feedback" && isLead ? <FeedbackTab /> : null}
          </div>
        )}
      </main>
    </div>
  );
}
