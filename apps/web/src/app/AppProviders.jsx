import React from "react";
import { useLocation } from "react-router-dom";
import { ContentProvider } from "../features/public-website/content/ContentProvider.jsx";
import { isAdminPath, isEventRoute } from "./routes.js";

export default function AppProviders({ children }) {
  const { pathname } = useLocation();
  // Admin and isolated Event microsites do not poll public CMS content.
  return isAdminPath(pathname) || isEventRoute(pathname) ? (
    children
  ) : (
    <ContentProvider>{children}</ContentProvider>
  );
}
