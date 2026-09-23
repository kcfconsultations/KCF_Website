import ContentPage from "../pages/ContentPage.jsx";
import DashboardPage from "../pages/DashboardPage.jsx";
import MediaPage from "../pages/MediaPage.jsx";
import InquiriesPage from "../pages/InquiriesPage.jsx";
import AdministratorsPage from "../pages/AdministratorsPage.jsx";
import ActivityPage from "../pages/ActivityPage.jsx";
import JobsPage from "../pages/JobsPage.jsx";

import React from "react";
export default function AdminScreen({ workspace }) {
  const { tab, data, owners, busy, run, offset, user, registerContentGuard } =
    workspace;
  const props = { data, owners, busy, run };
  return (
    <>
      {" "}
      {tab === "dashboard" && data && (
        <DashboardPage
          data={data}
          owner={owners}
          busy={busy}
          onRefresh={() => run(() => Promise.resolve(), "Dashboard updated")}
        />
      )}
      {tab === "content" && (
        <ContentPage owner={owners} onLeaveGuard={registerContentGuard} />
      )}
      {data && tab === "media" && <MediaPage {...props} />}
      {data && tab === "inquiries" && <InquiriesPage key={offset} {...props} />}
      {data && tab === "admins" && (
        <AdministratorsPage {...props} user={user} />
      )}
      {data && tab === "audit" && <ActivityPage key={offset} data={data} />}
      {data && tab === "jobs" && <JobsPage {...props} />}
    </>
  );
}
