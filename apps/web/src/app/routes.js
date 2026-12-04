import {
  isEventHost,
  isMainSiteHost,
} from "../features/event/event.manifest.js";

export const isAdminPath = (pathname) =>
  pathname === "/admin" || pathname.startsWith("/admin/");

export const isTasksPath = (pathname) =>
  pathname === "/tasks" || pathname.startsWith("/tasks/");

export const isEventPath = (pathname) =>
  pathname === "/event" || pathname.startsWith("/event/");

export const isEventRoute = (pathname, hostname) =>
  isEventHost(hostname) || (!isMainSiteHost(hostname) && isEventPath(pathname));
