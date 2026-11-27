import React from "react";
import { DatabaseZap } from "lucide-react";
import Button from "./Button.jsx";
import EmptyState from "./EmptyState.jsx";

export default function LoadFailureState({
  title = "Data is temporarily unavailable",
  children = "The workspace could not load its latest data. Check the database or API connection, then try again.",
  onRetry,
  busy = false,
}) {
  return (
    <EmptyState
      icon={DatabaseZap}
      title={title}
      action={
        onRetry ? (
          <p style={{ marginTop: 14 }}>
            <Button variant="primary" disabled={busy} onClick={onRetry}>
              Try loading again
            </Button>
          </p>
        ) : null
      }
    >
      {children}
    </EmptyState>
  );
}
