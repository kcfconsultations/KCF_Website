import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const TRIPLE_CLICK_WINDOW_MS = 600;

function isLocalEnvironment() {
  return (
    Boolean(import.meta.env.DEV) ||
    (typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "[::1]" ||
        window.location.hostname.endsWith(".local") ||
        window.location.hostname.endsWith(".localhost")))
  );
}

/**
 * Hidden top-left square hotspot on the home page.
 * Triple-clicking navigates to the Task Workspace (/tasks).
 * Renders a 1px border only in local/dev environments; completely invisible in production.
 */
export default function TaskPortalHotspot() {
  const navigate = useNavigate();
  const clickCountRef = useRef(0);
  const resetTimerRef = useRef(null);
  const isLocal = isLocalEnvironment();

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  function handleClick() {
    clickCountRef.current += 1;

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    if (clickCountRef.current >= 3) {
      clickCountRef.current = 0;
      navigate("/tasks");
      return;
    }

    resetTimerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
      resetTimerRef.current = null;
    }, TRIPLE_CLICK_WINDOW_MS);
  }

  return (
    <div
      aria-hidden="true"
      onClick={handleClick}
      className={`absolute top-0 left-0 z-[60] h-4 w-4 bg-transparent select-none ${
        isLocal ? "border border-red-500/70 cursor-pointer" : "border-0 cursor-default"
      }`}
    />
  );
}
