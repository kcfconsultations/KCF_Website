import React from "react";
import { CalendarRange } from "lucide-react";
import useEventDashboardLink from "../hooks/useEventDashboardLink.js";
import useWorkspaceTheme from "../hooks/useWorkspaceTheme.js";
import MemberSidebar from "./MemberSidebar.jsx";
import MemberTopbar from "./MemberTopbar.jsx";
import AppleToast from "../components/AppleToast.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";

export default function MemberShell({
  panelClass = "",
  dataComponent,
  skipHref,
  skipLabel = "Skip to workspace content",
  user,
  onClickCapture,
  sidebarProps,
  topbarProps,
  children,
}) {
  const { theme, toggleTheme } = useWorkspaceTheme();
  const eventDashboardUrl = useEventDashboardLink();
  const eventDashboardLink =
    topbarProps?.eventDashboardLink !== undefined
      ? topbarProps.eventDashboardLink
      : eventDashboardUrl
        ? {
            href: eventDashboardUrl,
            label: "Event dashboard",
            icon: CalendarRange,
            className: "member-nav-link-event-dashboard",
          }
        : null;

  return (
    <div
      className={`kcf-member ${panelClass} ${user ? "member-authenticated" : ""} theme-${theme}`.trim()}
      data-component={dataComponent}
      data-theme={theme}
      onClickCapture={onClickCapture}
    >
      <a className="member-skip" href={skipHref}>
        {skipLabel}
      </a>

      {user && sidebarProps && <MemberSidebar {...sidebarProps} user={user} />}

      <div className="member-body">
        <AppleToast />
        <ConfirmDialog />
        <MemberTopbar
          {...topbarProps}
          eventDashboardLink={eventDashboardLink}
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        {children}
      </div>
    </div>
  );
}
