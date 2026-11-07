import {
  createProtectedRouteHelpers,
  locationReturnTo,
} from "../../lib/routeHelpers.js";
import { adminPages } from "./navigation.js";

export const ADMIN_ROOT_PATH = "/admin";
export const ADMIN_LOGIN_PATH = "/admin/login";
export const ADMIN_DASHBOARD_PATH = "/admin/dashboard";

const helpers = createProtectedRouteHelpers({
  rootPath: ADMIN_ROOT_PATH,
  loginPath: ADMIN_LOGIN_PATH,
  defaultProtectedPath: ADMIN_DASHBOARD_PATH,
  pages: adminPages,
});

export const adminRoutePaths = helpers.routePaths;
export const isProtectedAdminPath = helpers.isProtectedPath;
export const isAdminLoginPath = helpers.isLoginPath;
export const createLoginPath = helpers.createLoginUrl;
export const safeAdminReturnTo = helpers.safeReturnTo;
export { locationReturnTo };
