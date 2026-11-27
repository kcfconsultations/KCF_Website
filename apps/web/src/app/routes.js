export const isAdminPath = (pathname) =>
  pathname === "/admin" || pathname.startsWith("/admin/");

export const isTasksPath = (pathname) =>
  pathname === "/tasks" || pathname.startsWith("/tasks/");
