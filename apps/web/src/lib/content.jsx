/* oxlint-disable react/only-export-components -- Shared context and hooks form one HMR boundary. */
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import seed from "@published-content";
import { resolvePublicContent } from "./static-content";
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
    throw new Error(
      error.issues
        ? `${error.error}: ${error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`
        : error.error || "Request failed",
    );
  }
  if (response.status === 204) return null;
  const type = response.headers.get("content-type") || "";
  return type.includes("json") ? response.json() : response.text();
}
const ContentContext = createContext({
  entries: resolvePublicContent(seed),
  live: false,
});
export function ContentProvider({ children, initialEntries }) {
  const [state, setState] = useState({
    entries: resolvePublicContent(initialEntries || seed),
    live: !!initialEntries,
  });
  useEffect(() => {
    if (initialEntries) return;
    let stopped = false;
    let controller;
    let sequence = 0;
    async function refresh() {
      const current = ++sequence;
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch(`${API_BASE}/api/v1/public/site`, {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(8000),
          ]),
        });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (
          !Array.isArray(data.entries) ||
          ![
            "site-settings",
            "case-page",
            "member-page",
            "connect-page",
            "ticker-config",
          ].every((type) =>
            data.entries.some((e) => e.type === type && e.enabled !== false),
          )
        )
          throw new Error();
        const entries = resolvePublicContent(data.entries);
        if (!stopped && current === sequence)
          setState((prev) => ({
            entries:
              JSON.stringify(prev.entries) === JSON.stringify(entries)
                ? prev.entries
                : entries,
            live: true,
          }));
      } catch {
        if (!stopped && current === sequence)
          setState((prev) => ({ ...prev, live: false }));
      }
    }
    void refresh();
    const timer = setInterval(refresh, 30000);
    const focus = () => void refresh();
    window.addEventListener("focus", focus);
    return () => {
      stopped = true;
      controller?.abort();
      clearInterval(timer);
      window.removeEventListener("focus", focus);
    };
  }, [initialEntries]);
  return (
    <ContentContext.Provider value={state}>{children}</ContentContext.Provider>
  );
}
export function useEntries(type) {
  const { entries } = useContext(ContentContext);
  return useMemo(
    () =>
      entries
        .filter((e) => e.type === type && e.enabled !== false)
        .sort((a, b) => a.order - b.order)
        .map((e) => ({
          ...e.payload,
          slug: e.slug,
          revisionId: e.revision_id,
        })),
    [entries, type],
  );
}
export function useContent(type) {
  return useEntries(type)[0] || {};
}
export function useSite() {
  return useContent("site-settings");
}
export function EventLabel() {
  return useSite().eventCta?.label || "";
}
function useEventEnabled() {
  const { live } = useContext(ContentContext);
  const event = useSite().eventCta;
  return live && event?.enabled && event.url?.startsWith("https://");
}
export function EventSlot({ children }) {
  return useEventEnabled() ? children : null;
}
export function EventAction({ children, onClick, ...props }) {
  const enabled = useEventEnabled();
  const event = useSite().eventCta;
  if (!enabled) return null;
  return (
    <a
      {...props}
      data-event-action=""
      href={event.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
    >
      {children || event.label}
    </a>
  );
}
export function useMediaAlt(url) {
  const { entries } = useContext(ContentContext);
  return (
    entries.find((e) => e.type === "media" && e.payload.url === url)?.payload
      .alt || ""
  );
}
