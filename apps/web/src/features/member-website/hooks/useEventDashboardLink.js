import { useEffect, useState } from "react";
import { API_BASE } from "../../../shared/api/client.js";

export function resolveEventDashboardUrl(entries) {
  if (!Array.isArray(entries)) return null;
  const site = entries.find(
    (entry) => entry.type === "site-settings" && entry.enabled !== false,
  );
  const event = site?.payload?.eventCta;
  if (
    event?.enabled &&
    typeof event.dashboardUrl === "string" &&
    event.dashboardUrl.startsWith("https://")
  ) {
    return event.dashboardUrl;
  }
  return null;
}

export default function useEventDashboardLink() {
  const [url, setUrl] = useState(null);

  useEffect(() => {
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
        const nextUrl = resolveEventDashboardUrl(data.entries);
        if (!stopped && current === sequence) {
          setUrl((prev) => (prev === nextUrl ? prev : nextUrl));
        }
      } catch {
        if (!stopped && current === sequence) {
          setUrl(null);
        }
      }
    }

    void refresh();
    const timer = setInterval(refresh, 30000);
    const onRefresh = () => void refresh();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("kcf:site-settings-updated", onRefresh);
    return () => {
      stopped = true;
      controller?.abort();
      clearInterval(timer);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("kcf:site-settings-updated", onRefresh);
    };
  }, []);

  return url;
}
