import { taskPages } from "./navigation.js";

export const TASKS_ROOT_PATH = "/tasks";
export const TASKS_LOGIN_PATH = "/tasks/login";
export const TASKS_OVERVIEW_PATH = "/tasks/overview";

export const tasksRoutePaths = Object.keys(taskPages).map(
  (section) => `${TASKS_ROOT_PATH}/${section}`,
);

export const isProtectedTasksPath = (pathname) =>
  tasksRoutePaths.includes(pathname);

export const isTasksLoginPath = (pathname) => pathname === TASKS_LOGIN_PATH;

export const createTasksLoginPath = (returnTo) => {
  const params = new URLSearchParams({ returnTo });
  return `${TASKS_LOGIN_PATH}?${params}`;
};

export function safeTasksReturnTo(value, origin) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//")
  )
    return TASKS_OVERVIEW_PATH;

  try {
    const target = new URL(value, origin);
    if (target.origin !== origin || !isProtectedTasksPath(target.pathname))
      return TASKS_OVERVIEW_PATH;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return TASKS_OVERVIEW_PATH;
  }
}

export const locationReturnTo = (location) =>
  `${location.pathname}${location.search}${location.hash}`;
