import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  ClipboardCheck,
  LogOut,
  QrCode,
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
import RegistrationsTab from "../dashboard/RegistrationsTab.jsx";
import AttendanceTab from "../dashboard/AttendanceTab.jsx";
import ProctorTerminalTab from "../dashboard/ProctorTerminalTab.jsx";
import NominationsTab from "../dashboard/NominationsTab.jsx";

const VALID_DASHBOARD_TABS = new Set([
  "registrations",
  "attendance",
  "proctor",
  "nominations",
]);

function resolveTabFromHash(hash, isLead) {
  const raw = String(hash || "").replace(/^#/, "").trim().toLowerCase();
  if (!VALID_DASHBOARD_TABS.has(raw)) return "registrations";
  if (raw === "nominations" && !isLead) return "registrations";
  return raw;
}

export default function EventDashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [actor, setActor] = useState(null);
  const [authStatus, setAuthStatus] = useState("checking"); // checking | authenticated | unauthenticated
  const [signingOut, setSigningOut] = useState(false);
  const [formSchema, setFormSchema] = useState(DEFAULT_EVENT_EXTRA_FIELDS);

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

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchEventStaffMe().catch(() => null),
      fetchEventConfig().catch(() => null),
    ]).then(([me, cfg]) => {
      if (!mounted) return;
      if (cfg?.formSchema?.length) setFormSchema(cfg.formSchema);
      if (me?.id) {
        setActor(me);
        setAuthStatus("authenticated");
      } else {
        setAuthStatus("unauthenticated");
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const isLead = isCmsRole(actor?.role);
  const isOffice = actor?.role === OFFICE_ROLE;
  const activeTab = resolveTabFromHash(location.hash, isLead);

  function selectTab(tabId) {
    navigate({ pathname: location.pathname, hash: `#${tabId}` }, { replace: true });
  }

  const tabs = [
    { id: "registrations", label: "Registrations", icon: Users },
    { id: "attendance", label: "Attendance & Walk-In", icon: QrCode },
    { id: "proctor", label: "Proctor Terminal", icon: ClipboardCheck },
    ...(isLead
      ? [{ id: "nominations", label: "Nominations & Invite", icon: Award }]
      : []),
  ];

  return (
    <div data-page="event-dashboard" className="min-h-dvh bg-[#070709]">
      <a href="#event-dashboard-main" className="skip-link">
        Skip to event dashboard
      </a>

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#070709]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              to={eventPath()}
              className="ev-btn-glass inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#dc2626]" aria-hidden="true" />
              <span>Event page</span>
            </Link>
            <span className="ev-heading-font text-base font-semibold text-[#fafafa]">
              KCF Event Operations
            </span>
          </div>

          <div className="flex items-center gap-3">
            {actor ? (
              <>
                <span className="hidden rounded-md border border-white/10 bg-[#111115] px-3 py-1 text-xs text-[#cbd5e1] sm:inline-flex">
                  {actor.name || actor.email} ·{" "}
                  <span className="ml-1 text-[#f87171] capitalize">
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
        {authStatus === "checking" ? (
          <div className="rounded-3xl border border-white/[0.08] bg-[#111115] p-12 text-center text-[#94a3b8]">
            Checking KCF staff session...
          </div>
        ) : authStatus === "unauthenticated" ? (
          <Navigate to={eventPath("dashboard/login")} replace />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="ev-heading-font text-3xl font-semibold tracking-tight text-[#fafafa]">
                Recruitment Operations Console
              </h1>

              {/* Phase Navigation Tabs */}
              <div
                role="group"
                aria-label="Event dashboard sections"
                className="flex flex-wrap gap-1.5 rounded-lg border border-white/[0.08] bg-[#111115] p-1.5"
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
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition-colors ${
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
          </div>
        )}
      </main>
    </div>
  );
}
