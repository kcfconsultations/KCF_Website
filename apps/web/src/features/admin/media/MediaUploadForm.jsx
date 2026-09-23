import React from "react";
import { Upload } from "lucide-react";

import { uploadMedia } from "./media-api.js";
export default function MediaUploadForm({ busy, run }) {
  return (
    <details className="admin-upload admin-surface">
      <summary>
        <Upload size={18} aria-hidden="true" />
        <span>
          Upload an image
          <small>JPG, PNG, WebP or AVIF · Add descriptive alt text</small>
        </span>
        <span className="admin-disclosure-hint">Open upload</span>
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          void run(async () => {
            await uploadMedia(new FormData(form));
            form.reset();
          }, "Media uploaded");
        }}
      >
        <fieldset disabled={busy} className="admin-form-grid">
          <label className="admin-file-field">
            Image
            <input
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              required
            />
          </label>
          <label>
            Alt text
            <input
              name="alt"
              required
              maxLength={500}
              placeholder="Describe what the image communicates"
            />
          </label>
          <label>
            Caption <span className="admin-muted">(optional)</span>
            <input name="caption" maxLength={2000} />
          </label>
          <div className="admin-form-submit">
            <button className="admin-primary">
              {busy ? "Working…" : "Upload image"}
            </button>
          </div>
        </fieldset>
      </form>
    </details>
  );
}
