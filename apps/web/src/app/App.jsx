import React from "react";
import { useLocation } from "react-router-dom";
import AdminApp from "../features/admin/AdminApp.jsx";
import TasksApp from "../features/tasks/TasksApp.jsx";
import PublicSite from "../features/public-site/PublicSite.jsx";
import { isAdminPath, isTasksPath } from "./routes.js";

export default function App() {
  const { pathname } = useLocation();
  if (isAdminPath(pathname)) return <AdminApp />;
  if (isTasksPath(pathname)) return <TasksApp />;
  return <PublicSite />;
}
