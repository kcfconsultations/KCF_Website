export const locationReturnTo = (location) =>
  `${location.pathname}${location.search}${location.hash}`;

export function createProtectedRouteHelpers({
  rootPath,
  loginPath,
  defaultProtectedPath,
  pages,
}) {
  const routePaths = Object.keys(pages).map(
    (section) => `${rootPath}/${section}`,
  );

  const isProtectedPath = (pathname) => routePaths.includes(pathname);
  const isLoginPath = (pathname) => pathname === loginPath;

  const createLoginUrl = (returnTo) => {
    const params = new URLSearchParams({ returnTo });
    return `${loginPath}?${params}`;
  };

  function safeReturnTo(value, origin) {
    if (
      typeof value !== "string" ||
      !value.startsWith("/") ||
      value.startsWith("//")
    ) {
      return defaultProtectedPath;
    }

    try {
      const target = new URL(value, origin);
      if (target.origin !== origin || !isProtectedPath(target.pathname)) {
        return defaultProtectedPath;
      }
      return `${target.pathname}${target.search}${target.hash}`;
    } catch {
      return defaultProtectedPath;
    }
  }

  return {
    routePaths,
    isProtectedPath,
    isLoginPath,
    createLoginUrl,
    safeReturnTo,
  };
}
