import React from "react";
import { useLocation } from "react-router-dom";
import AdminApp from "../features/admin/AdminApp.jsx";
import PublicSite from "../features/public-site/PublicSite.jsx";
import { isAdminPath } from "./routes.js";

export default function App() {
  const { pathname } = useLocation();
  return isAdminPath(pathname) ? <AdminApp /> : <PublicSite />;
}
