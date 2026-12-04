import React from "react";
import { useLocation } from "react-router-dom";
import AdminApp from "../features/member-website/admin/AdminApp.jsx";
import TasksApp from "../features/member-website/tasks/TasksApp.jsx";
import EventApp from "../features/event/EventApp.jsx";
import PublicSite from "../features/public-website/PublicSite.jsx";
import { isAdminPath, isEventRoute, isTasksPath } from "./routes.js";

export default function App() {
  const { pathname } = useLocation();
  if (isEventRoute(pathname)) return <EventApp />;
  if (isAdminPath(pathname)) return <AdminApp />;
  if (isTasksPath(pathname)) return <TasksApp />;
  return <PublicSite />;
}
