import React from "react";
import { Link } from "react-router-dom";

export default function MediaChecklistPanel({ data }) {
  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-media">
      <h2 id="dashboard-media">Media checklist</h2>
      <p>
        {data.media.missing_alt
          ? `${data.media.missing_alt} ready images need alt text.`
          : data.media.ready
            ? "All ready images have alt text."
            : "No ready images yet. Upload your first image."}
      </p>
      <p className="dashboard-caption">
        {data.media.pending
          ? `${data.media.pending} uploads have not completed. Check the media library before using them.`
          : "No uploads waiting to finish."}
      </p>
      <Link className="dashboard-text-link" to="/admin/media">
        Open media library →
      </Link>
    </section>
  );
}
