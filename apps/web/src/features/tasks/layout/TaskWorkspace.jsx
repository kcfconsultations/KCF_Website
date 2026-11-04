import React from "react";
import { Link } from "react-router-dom";
import OverviewPage from "../pages/overview/OverviewPage.jsx";
import MyTasksPage from "../pages/my-tasks/MyTasksPage.jsx";
import ManageTasksPage from "../pages/manage/ManageTasksPage.jsx";
import ReviewsPage from "../pages/reviews/ReviewsPage.jsx";
import ReportsPage from "../pages/reports/ReportsPage.jsx";

export default function TaskWorkspace({ workspace }) {
  const { tab, page, allowed, user, error, message } = workspace;

  if (!page) {
    return (
      <main id="tasks-main" tabIndex={-1}>
        <div className="tasks-empty">
          <h1>Section not found</h1>
          <p>That task workspace page does not exist.</p>
          <p>
            <Link className="tasks-button-link tasks-primary" to="/tasks/overview">
              Return to overview
            </Link>
          </p>
        </div>
      </main>
    );
  }

  if (!allowed) {
    return (
      <main id="tasks-main" tabIndex={-1}>
        <div className="tasks-empty">
          <h1>Restricted workspace section</h1>
          <p>
            {page.ownerOnly
              ? "Monthly club-wide performance reports are restricted to KCF Owners."
              : "Task assignment and evaluation tools require Coordinator (Editor) or Owner access."}
          </p>
          <p>
            <Link className="tasks-button-link tasks-primary" to="/tasks/overview">
              Back to my overview
            </Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main id="tasks-main" tabIndex={-1}>
      <div className="tasks-page-heading">
        <div>
          <p className="tasks-eyebrow">KCF TASKS & CONTRIBUTIONS</p>
          <h1>{page.label}</h1>
          <p>{page.description}</p>
        </div>
        <span className="tasks-badge tone-info">
          Signed in as {user?.role}
        </span>
      </div>

      <p role="alert" className="tasks-error">
        {error}
      </p>
      <p role="status" className="tasks-status">
        {message}
      </p>

      {tab === "overview" && <OverviewPage workspace={workspace} />}
      {tab === "my-tasks" && <MyTasksPage workspace={workspace} />}
      {tab === "manage" && <ManageTasksPage workspace={workspace} />}
      {tab === "reviews" && <ReviewsPage workspace={workspace} />}
      {tab === "reports" && <ReportsPage workspace={workspace} />}

      <footer className="tasks-footer">
        <span>Katalyst Consulting Forum · Member Task & Contribution System</span>
        <span>All periods calculated in IST (Asia/Kolkata)</span>
      </footer>
    </main>
  );
}
