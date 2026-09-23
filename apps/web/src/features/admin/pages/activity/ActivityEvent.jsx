import React from "react";
import { Clock } from "lucide-react";

import { dateTime, readable } from "../../lib/format.js";

export default function ActivityEvent({ event }) {
  return (
    <details className="admin-audit-event">
      <summary>
        <span className="admin-event-icon">
          <Clock size={17} aria-hidden="true" />
        </span>
        <span className="admin-event-text">
          <strong>{readable(event.action)}</strong>
          <small>Actor: {event.actor}</small>
        </span>
        <time dateTime={event.created_at}>{dateTime(event.created_at)}</time>
      </summary>
      <div className="admin-event-details">
        <p className="admin-muted">Resource: {event.resource}</p>
        <h3>Recorded event</h3>
        <pre>{JSON.stringify(event, null, 2)}</pre>
      </div>
    </details>
  );
}
