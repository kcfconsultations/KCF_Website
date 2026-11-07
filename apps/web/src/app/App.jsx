import React from "react";
import { useLocation } from "react-router-dom";
import AdminApp from "../features/member-website/admin/AdminApp.jsx";
import TasksApp from "../features/member-website/tasks/TasksApp.jsx";
import PublicSite from "../features/public-website/PublicSite.jsx";
import { isAdminPath, isTasksPath } from "./routes.js";

export default function App() {
  const { pathname } = useLocation();
  if (isAdminPath(pathname)) return <AdminApp />;
  if (isTasksPath(pathname)) return <TasksApp />;
  return <PublicSite />;
}
