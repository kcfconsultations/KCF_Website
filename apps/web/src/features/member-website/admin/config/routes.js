import { adminPages } from "./navigation.js";

export const ADMIN_ROOT_PATH = "/admin";
export const ADMIN_LOGIN_PATH = "/admin/login";
export const ADMIN_DASHBOARD_PATH = "/admin/dashboard";

export const adminRoutePaths = Object.keys(adminPages).map(
  (section) => `${ADMIN_ROOT_PATH}/${section}`,
);

export const isProtectedAdminPath = (pathname) =>
  adminRoutePaths.includes(pathname);

export const isAdminLoginPath = (pathname) => pathname === ADMIN_LOGIN_PATH;

export const createLoginPath = (returnTo) => {
  const params = new URLSearchParams({ returnTo });
  return `${ADMIN_LOGIN_PATH}?${params}`;
};

export function safeAdminReturnTo(value, origin) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//")
  )
    return ADMIN_DASHBOARD_PATH;

  try {
    const target = new URL(value, origin);
    if (target.origin !== origin || !isProtectedAdminPath(target.pathname))
      return ADMIN_DASHBOARD_PATH;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return ADMIN_DASHBOARD_PATH;
  }
}

export const locationReturnTo = (location) =>
  `${location.pathname}${location.search}${location.hash}`;
