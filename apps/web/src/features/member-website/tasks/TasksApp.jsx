import React, { useMemo } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import MemberSignInCard, {
  MemberCheckingCard,
  MemberSessionErrorCard,
} from "../layout/MemberAuthGate.jsx";
import MemberShell from "../layout/MemberShell.jsx";
import MemberWorkspaceFrame from "../layout/MemberWorkspaceFrame.jsx";
import {
  buildTaskSidebarGroups,
  buildTaskTopbarSwitchLink,
} from "./config/navigation.js";
import {
  createTasksLoginPath,
  isProtectedTasksPath,
  isTasksLoginPath,
  locationReturnTo,
  safeTasksReturnTo,
  TASKS_OVERVIEW_PATH,
  TASKS_ROOT_PATH,
} from "./config/routes.js";
import useTaskWorkspace from "./hooks/useTaskWorkspace.js";
import ManageTasksPage from "./pages/manage/ManageTasksPage.jsx";
import MyTasksPage from "./pages/my-tasks/MyTasksPage.jsx";
import OverviewPage from "./pages/overview/OverviewPage.jsx";
import ReportsPage from "./pages/reports/ReportsPage.jsx";
import ReviewsPage from "./pages/reviews/ReviewsPage.jsx";
import "./styles/tasks.css";

export default function TasksApp() {
  const workspace = useTaskWorkspace();
  const location = useLocation();
  const login = isTasksLoginPath(location.pathname);
  const origin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  const returnTo = safeTasksReturnTo(
    new URLSearchParams(location.search).get("returnTo"),
    origin,
  );

  const actionNeededCount =
    workspace.meData?.summary?.action_needed_count || 0;
  const pendingReviewsCount = workspace.meData?.pendingReviewsCount || 0;

  const sidebarGroups = useMemo(
    () =>
      buildTaskSidebarGroups({
        isOwner: workspace.isOwner,
        canAssign: workspace.canAssign,
        actionNeededCount,
        pendingReviewsCount,
      }),
    [
      workspace.isOwner,
      workspace.canAssign,
      actionNeededCount,
      pendingReviewsCount,
    ],
  );

  if (location.pathname === TASKS_ROOT_PATH) {
    return <Navigate replace to={TASKS_OVERVIEW_PATH} />;
  }

  const shellProps = {
    panelClass: "kcf-tasks",
    dataComponent: "tasks-workspace",
    skipHref: "#tasks-main",
    skipLabel: "Skip to task workspace",
    user: workspace.user,
    sidebarProps: workspace.user
      ? {
          brandCaption: "Tasks & Points",
          homeTo: TASKS_OVERVIEW_PATH,
          navLabel: "Task workspace sections",
          groups: sidebarGroups,
          activeKey: workspace.tab,
          onNavigate: workspace.clearFeedback,
          accountPrimary: workspace.user.email,
          accountSecondary: `${workspace.user.name || "Member"} · ${workspace.user.role}`,
        }
      : null,
    topbarProps: {
      breadcrumbRoot: "KCF task workspace",
      breadcrumbCurrent: workspace.user
        ? workspace.page?.label || "Not found"
        : "Welcome",
      switchLink: buildTaskTopbarSwitchLink(workspace.user),
      busy: workspace.busy,
      onSignOut: workspace.signOut,
    },
  };

  if (workspace.checking) {
    return (
      <MemberShell {...shellProps}>
        <MemberCheckingCard
          mainId="tasks-main"
          label="Checking member session…"
        />
      </MemberShell>
    );
  }

  if (workspace.sessionError) {
    return (
      <MemberShell {...shellProps}>
        <MemberSessionErrorCard
          mainId="tasks-main"
          title="Unable to verify your session"
          error={workspace.sessionError}
          onRetry={workspace.checkSession}
        />
      </MemberShell>
    );
  }

  if (login && workspace.user) {
    return <Navigate replace to={returnTo} />;
  }

  if (isProtectedTasksPath(location.pathname) && !workspace.user) {
    return (
      <Navigate
        replace
        to={createTasksLoginPath(locationReturnTo(location))}
      />
    );
  }

  return (
    <MemberShell {...shellProps}>
      {login ? (
        <MemberSignInCard
          mainId="tasks-main"
          eyebrow="KCF TASKS & CONTRIBUTIONS"
          title="Member workspace sign in"
          description="Sign in with your invited Google account to view assigned tasks, submit deliverables, and track your monthly contribution points."
          securityNote="Invitation-only member access · Private contribution ledger"
          busy={workspace.busy}
          loginToken={workspace.loginToken}
          onToken={workspace.setLoginToken}
          onSignIn={() => workspace.signIn(returnTo)}
          error={workspace.error}
          message={workspace.message}
        />
      ) : (
        <MemberWorkspaceFrame
          mainId="tasks-main"
          page={workspace.page}
          allowed={workspace.allowed}
          eyebrow="KCF TASKS & CONTRIBUTIONS"
          badge={`Signed in as ${workspace.user?.role}`}
          badgeTone="info"
          error={workspace.error}
          message={workspace.message}
          missingTitle="Section not found"
          missingBody="That task workspace page does not exist."
          fallbackTo={TASKS_OVERVIEW_PATH}
          fallbackLabel={
            !workspace.page ? "Return to overview" : "Back to my overview"
          }
          restrictedIcon={ShieldAlert}
          restrictedTitle="Restricted workspace section"
          restrictedBody={
            workspace.page?.ownerOnly
              ? "Monthly club-wide performance reports are restricted to KCF Owners."
              : "Task assignment and evaluation tools require Coordinator (Editor) or Owner access."
          }
          showRestrictedFallback
          footerLeft="Katalyst Consulting Forum · Member Task & Contribution System"
          footerRight="All periods calculated in IST (Asia/Kolkata)"
        >
          {workspace.tab === "overview" && (
            <OverviewPage workspace={workspace} />
          )}
          {workspace.tab === "my-tasks" && (
            <MyTasksPage workspace={workspace} />
          )}
          {workspace.tab === "manage" && (
            <ManageTasksPage workspace={workspace} />
          )}
          {workspace.tab === "reviews" && (
            <ReviewsPage workspace={workspace} />
          )}
          {workspace.tab === "reports" && (
            <ReportsPage workspace={workspace} />
          )}
        </MemberWorkspaceFrame>
      )}
    </MemberShell>
  );
}
