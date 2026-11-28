import React, { useMemo } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { CheckSquare, ShieldAlert } from "lucide-react";
import Pagination from "../components/Pagination.jsx";
import MemberSignInCard, {
  MemberAccessDeniedCard,
  MemberCheckingCard,
  MemberSessionErrorCard,
} from "../layout/MemberAuthGate.jsx";
import MemberShell from "../layout/MemberShell.jsx";
import MemberWorkspaceFrame from "../layout/MemberWorkspaceFrame.jsx";
import { buildAdminSidebarGroups } from "./config/navigation.js";
import {
  ADMIN_DASHBOARD_PATH,
  ADMIN_ROOT_PATH,
  createLoginPath,
  isAdminLoginPath,
  isProtectedAdminPath,
  locationReturnTo,
  safeAdminReturnTo,
} from "./config/routes.js";
import useAdminWorkspace from "./hooks/useAdminWorkspace.js";
import { readable } from "./lib/format.js";
import AdminRoutes from "./routes/AdminRoutes.jsx";
import "./styles/admin.css";

export default function AdminApp() {
  const workspace = useAdminWorkspace();
  const location = useLocation();
  const login = isAdminLoginPath(location.pathname);
  const origin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  const returnTo = safeAdminReturnTo(
    new URLSearchParams(location.search).get("returnTo"),
    origin,
  );

  const sidebarGroups = useMemo(
    () => buildAdminSidebarGroups(workspace.isOwner),
    [workspace.isOwner],
  );

  if (location.pathname === ADMIN_ROOT_PATH) {
    return <Navigate replace to={ADMIN_DASHBOARD_PATH} />;
  }

  const shellProps = {
    panelClass: "kcf-admin",
    dataComponent: "admin-workspace",
    skipHref: "#admin-main",
    skipLabel: "Skip to workspace content",
    user: workspace.user,
    onClickCapture: workspace.guardNavigation,
    sidebarProps: workspace.user
      ? {
          brandCaption: "Administration",
          homeTo: ADMIN_DASHBOARD_PATH,
          navLabel: "Admin sections",
          groups: sidebarGroups,
          activeKey: workspace.tab,
          accountPrimary: workspace.user.email,
          accountSecondary: workspace.user.name
            ? `${workspace.user.name} · ${workspace.user.role}`
            : workspace.user.role,
        }
      : null,
    topbarProps: {
      breadcrumbRoot: "KCF workspace",
      breadcrumbCurrent: workspace.page?.label || "Workspace",
      switchLink: {
        to:
          workspace.user || workspace.deniedMember
            ? "/tasks/overview"
            : "/tasks/login",
        label: "Task workspace",
        icon: CheckSquare,
        className: "admin-nav-link-tasks",
      },
      busy: workspace.busy,
      onSignOut: workspace.signOut,
    },
  };

  if (workspace.checking) {
    return (
      <MemberShell {...shellProps}>
        <MemberCheckingCard mainId="admin-main" label="Checking session…" />
      </MemberShell>
    );
  }

  if (workspace.deniedMember) {
    return (
      <MemberShell {...shellProps}>
        <MemberAccessDeniedCard
          mainId="admin-main"
          email={workspace.deniedMember.email}
          busy={workspace.busy}
          workspaceTo="/tasks/overview"
          workspaceLabel="Open task workspace"
          onSignOut={workspace.signOut}
        />
      </MemberShell>
    );
  }

  if (workspace.sessionError) {
    return (
      <MemberShell {...shellProps}>
        <MemberSessionErrorCard
          mainId="admin-main"
          title="Unable to check your session"
          error={workspace.sessionError}
          onRetry={workspace.checkSession}
        />
      </MemberShell>
    );
  }

  if (login && workspace.user) {
    return <Navigate replace to={returnTo} />;
  }

  if (isProtectedAdminPath(location.pathname) && !workspace.user) {
    return (
      <Navigate replace to={createLoginPath(locationReturnTo(location))} />
    );
  }

  return (
    <MemberShell {...shellProps}>
      {login ? (
        <MemberSignInCard
          mainId="admin-main"
          eyebrow="KCF ADMINISTRATION"
          title="Administrator sign in"
          description="Sign in with an invited Google account to manage content, media, inquiries, and publication history."
          securityNote="Protected with invited Google accounts and active sessions."
          busy={workspace.busy}
          loginToken={workspace.loginToken}
          onToken={workspace.setLoginToken}
          onSignIn={() => workspace.signIn(returnTo)}
        />
      ) : (
        <MemberWorkspaceFrame
          mainId="admin-main"
          page={workspace.page}
          allowed={workspace.allowed}
          eyebrow={
            workspace.page?.ownerOnly ? "OWNER ADMINISTRATION" : "WORKSPACE"
          }
          badge={`${readable(workspace.user.role)} access`}
          loadError={workspace.loadError}
          onRetryLoad={() => void workspace.retryData()}
          loading={
            !workspace.data &&
            !workspace.loadError &&
            workspace.tab !== "content" &&
            workspace.tab !== "settings"
          }
          loadingLabel="Loading workspace…"
          missingTitle="This workspace page was not found"
          missingBody="Choose a section from the sidebar to continue."
          fallbackTo={ADMIN_DASHBOARD_PATH}
          fallbackLabel="Return to overview"
          restrictedIcon={ShieldAlert}
          restrictedTitle="Owner access required"
          restrictedBody="An owner manages team access, activity logs, and background job retries."
          showRestrictedFallback={false}
          pagination={
            workspace.data &&
            ["inquiries", "audit"].includes(workspace.tab) ? (
              <Pagination
                offset={workspace.offset}
                count={workspace.data.length}
                busy={workspace.busy}
                onChange={workspace.setOffset}
              />
            ) : null
          }
          footerLeft="KCF Administration"
          footerRight="Drafts stay private until published."
        >
          <AdminRoutes workspace={workspace} />
        </MemberWorkspaceFrame>
      )}
    </MemberShell>
  );
}
