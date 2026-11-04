import React from "react";
import TaskSidebar from "./TaskSidebar.jsx";
import TaskTopbar from "./TaskTopbar.jsx";

export default function TaskShell({ workspace, children }) {
  const {
    user,
    meData,
    isOwner,
    canAssign,
    tab,
    page,
    busy,
    signOut,
    clearFeedback,
  } = workspace;
  return (
    <div
      className={
        "kcf-tasks " + (user ? "tasks-authenticated" : "tasks-signed-out")
      }
      data-component="tasks-workspace"
    >
      <a className="tasks-skip" href="#tasks-main">
        Skip to task workspace
      </a>
      {user && (
        <TaskSidebar
          user={user}
          isOwner={isOwner}
          canAssign={canAssign}
          tab={tab}
          actionNeededCount={meData?.summary?.action_needed_count || 0}
          pendingReviewsCount={meData?.pendingReviewsCount || 0}
          onNavigate={clearFeedback}
        />
      )}
      <div className="tasks-body">
        <TaskTopbar
          user={user}
          canAssign={canAssign}
          page={page}
          busy={busy}
          onSignOut={signOut}
        />
        {children}
      </div>
    </div>
  );
}
