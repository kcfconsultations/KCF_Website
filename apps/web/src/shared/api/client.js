export const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/$/,
  "",
);
export async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}/api/v1${path}`, {
    credentials: "include",
    signal: AbortSignal.timeout(15000),
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Request failed" }));
    const requestError = new Error(
      error.issues
        ? `${error.error}: ${error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`
        : error.error || "Request failed",
    );
    requestError.status = response.status;
    throw requestError;
  }
  if (response.status === 204) return null;
  const type = response.headers.get("content-type") || "";
  return type.includes("json") ? response.json() : response.text();
}
