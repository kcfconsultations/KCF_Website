import ContentPage from "../pages/content/ContentPage.jsx";
import DashboardPage from "../pages/dashboard/DashboardPage.jsx";
import MediaPage from "../pages/media/MediaPage.jsx";
import InquiriesPage from "../pages/inquiries/InquiriesPage.jsx";
import AdministratorsPage from "../pages/administrators/AdministratorsPage.jsx";
import ActivityPage from "../pages/activity/ActivityPage.jsx";
import JobsPage from "../pages/jobs/JobsPage.jsx";
import React from "react";

export default function AdminRoutes({ workspace }) {
  const { tab, data, isOwner, busy, run, offset, user, registerContentGuard } =
    workspace;
  const props = { data, isOwner, busy, run };
  return (
    <>
      {tab === "dashboard" && data && (
        <DashboardPage
          data={data}
          isOwner={isOwner}
          busy={busy}
          onRefresh={() => run(() => Promise.resolve(), "Dashboard updated")}
        />
      )}
      {tab === "content" && (
        <ContentPage isOwner={isOwner} onLeaveGuard={registerContentGuard} />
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
