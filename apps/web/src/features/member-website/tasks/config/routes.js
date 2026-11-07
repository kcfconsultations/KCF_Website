import {
  createProtectedRouteHelpers,
  locationReturnTo,
} from "../../lib/routeHelpers.js";
import { taskPages } from "./navigation.js";

export const TASKS_ROOT_PATH = "/tasks";
export const TASKS_LOGIN_PATH = "/tasks/login";
export const TASKS_OVERVIEW_PATH = "/tasks/overview";

const helpers = createProtectedRouteHelpers({
  rootPath: TASKS_ROOT_PATH,
  loginPath: TASKS_LOGIN_PATH,
  defaultProtectedPath: TASKS_OVERVIEW_PATH,
  pages: taskPages,
});

export const tasksRoutePaths = helpers.routePaths;
export const isProtectedTasksPath = helpers.isProtectedPath;
export const isTasksLoginPath = helpers.isLoginPath;
export const createTasksLoginPath = helpers.createLoginUrl;
export const safeTasksReturnTo = helpers.safeReturnTo;
export { locationReturnTo };
