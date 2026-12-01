/**
 * Public route definitions and path helpers.
 * Parallels the admin workspace route architecture.
 */
export const PUBLIC_HOME_PATH = '/';
export const PUBLIC_EVENTS_PATH = '/events';
export const PUBLIC_MEMBERS_PATH = '/members';
export const PUBLIC_CONNECT_PATH = '/connect';

export const isPublicRoute = (pathname) =>
  [PUBLIC_HOME_PATH, PUBLIC_EVENTS_PATH, PUBLIC_MEMBERS_PATH, PUBLIC_CONNECT_PATH].includes(pathname);
