import React from "react";
import { useLocation } from "react-router-dom";
import { ContentProvider } from "../features/public-website/content/ContentProvider.jsx";
import { isAdminPath } from "./routes.js";

export default function AppProviders({ children }) {
  const { pathname } = useLocation();
  // Admin loads its own authenticated data and does not poll public content.
  return isAdminPath(pathname) ? (
    children
  ) : (
    <ContentProvider>{children}</ContentProvider>
  );
}
