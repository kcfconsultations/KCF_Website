import React from "react";
import { Link } from "react-router-dom";

import { contentUrl, date } from "./dashboard-model.js";

export default function PublishedSettingsPanel({ data, isOwner }) {
  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-settings">
      <h2 id="dashboard-settings">Published settings</h2>
      {data.settings ? (
        <>
          <dl className="dashboard-settings">
            <div>
              <dt>Join the event</dt>
              <dd>
                <span
                  className={`dashboard-badge ${data.settings.event_enabled ? "is-on" : ""}`}
                >
                  {data.settings.event_enabled ? "Enabled" : "Disabled"}
                </span>
              </dd>
            </div>
            <div>
              <dt>Social links</dt>
              <dd>{data.settings.social_links}</dd>
            </div>
            <div>
              <dt>Footer contacts</dt>
              <dd>{data.settings.footer_contacts}</dd>
            </div>
          </dl>
          <p className="dashboard-caption">
            Published {date(data.settings.published_at)}. Publication does not
            confirm a completed website deployment.
          </p>
        </>
      ) : (
        <p className="dashboard-empty">No published site settings.</p>
      )}
      {isOwner && (
        <Link className="dashboard-text-link" to={contentUrl("site-settings")}>
          Edit site settings →
        </Link>
      )}
    </section>
  );
}
