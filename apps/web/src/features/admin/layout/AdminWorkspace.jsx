import React from "react";
import { Link } from "react-router-dom";

import AdminPageHeading from "../components/AdminPageHeading.jsx";
import AdminRoutes from "../routes/AdminRoutes.jsx";
import AdminPagination from "../components/AdminPagination.jsx";
export default function AdminWorkspace({ workspace }) {
  const {
    tab,
    page,
    isOwner,
    allowed,
    data,
    busy,
    run,
    error,
    message,
    offset,
    setOffset,
  } = workspace;
  return (
    <main id="admin-main" tabIndex={-1}>
      <AdminPageHeading page={page} isOwner={isOwner} />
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
            {page ? "Owner access required" : "Let’s get you back to work"}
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
          <AdminRoutes workspace={workspace} />
          {["audit", "inquiries"].includes(tab) && (
            <AdminPagination
              data={data}
              offset={offset}
              busy={busy}
              onChange={setOffset}
            />
          )}
        </>
      )}
      <footer className="admin-footer">
        <span>KCF Administration</span>
        <span>A considered space for your work.</span>
      </footer>
    </main>
  );
}
