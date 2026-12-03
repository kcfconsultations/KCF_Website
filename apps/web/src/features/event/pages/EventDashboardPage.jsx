import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  ClipboardCheck,
  Lock,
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
} from "../services/recruitment-client.js";
import RegistrationsTab from "../dashboard/RegistrationsTab.jsx";
import AttendanceTab from "../dashboard/AttendanceTab.jsx";
import ProctorTerminalTab from "../dashboard/ProctorTerminalTab.jsx";
import NominationsTab from "../dashboard/NominationsTab.jsx";

export default function EventDashboardPage() {
  const [actor, setActor] = useState(null);
  const [authStatus, setAuthStatus] = useState("checking"); // checking | authenticated | unauthenticated
  const [formSchema, setFormSchema] = useState(DEFAULT_EVENT_EXTRA_FIELDS);
  const [activeTab, setActiveTab] = useState("registrations");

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
              to="/event"
              className="ev-btn-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs"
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
              <span className="hidden rounded-full border border-white/10 bg-[#111115] px-3 py-1 text-xs text-[#cbd5e1] sm:inline-flex">
                {actor.name || actor.email} ·{" "}
                <span className="ml-1 text-[#f87171] capitalize">{actor.role}</span>
              </span>
            ) : null}
            <Link
              to="/"
              className="ev-btn-glass inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs"
            >
              <span>Main site</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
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
          <div className="mx-auto max-w-lg rounded-3xl border border-white/[0.08] bg-[#111115] p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-600/15 text-[#f87171]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="ev-heading-font text-2xl font-semibold text-[#fafafa]">
              KCF Staff Sign-In Required
            </h1>
            <p className="mt-2 text-sm text-[var(--ev-dash-muted)]">
              The Event Operations Dashboard is restricted to invited KCF members,
              proctors, and leads. Students registering for recruitment should
              sign in with their{" "}
              <span className="ev-mono text-[var(--ev-dash-ink)]">@kiit.ac.in</span>{" "}
              Google account on{" "}
              <Link to="/event" className="text-[var(--ev-accent)] underline">
                /event
              </Link>
              .
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                to="/tasks/login"
                className="ev-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm"
              >
                <span>Sign in with KCF Google</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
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
                className="flex flex-wrap gap-1.5 rounded-full border border-white/[0.08] bg-[#111115] p-1.5"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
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
              <NominationsTab isOffice={isOffice} />
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
