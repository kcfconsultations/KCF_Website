import { api } from "../../../../../shared/api/client.js";
import React, { useState } from "react";
import { Image } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import Button from "../../../components/Button.jsx";
import { requestConfirm } from "../../../components/confirm.js";
import { showToast } from "../../../components/toast.js";
import { readable } from "../../lib/format.js";
export default function MediaCard({ asset, isOwner, busy, run }) {
  const [references, setReferences] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  async function showReferences() {
    setLoading(true);
    setError("");
    try {
      setReferences(await api("/admin/media/" + asset.id + "/references"));
    } catch (failure) {
      setError(failure.message);
      showToast({
        type: "error",
        title: "Media references could not be loaded",
        message: failure.message,
      });
    } finally {
      setLoading(false);
    }
  }
  return (
    <article className="admin-media-card">
      <div className="admin-media-preview">
        {asset.url && !imageFailed ? (
          <img
            loading="lazy"
            src={asset.url}
            alt={asset.alt || ""}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div>
            <Image size={28} aria-hidden="true" />
            <span>
              {imageFailed ? "Preview unavailable" : "Awaiting upload"}
            </span>
          </div>
        )}
      </div>
      <div className="admin-media-info">
        <div className="admin-panel-heading">
          <h2>{asset.name}</h2>
          <Badge status={asset.status}>{readable(asset.status)}</Badge>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const body = Object.fromEntries(new FormData(e.currentTarget));
            void run(
              () =>
                api("/admin/media/" + asset.id, {
                  method: "PATCH",
                  body: JSON.stringify(body),
                }),
              "Image details saved",
            );
          }}
        >
          <label>
            Alt text
            <input
              name="alt"
              defaultValue={asset.alt}
              maxLength={500}
              required
            />
          </label>
          <label>
            Caption
            <input
              name="caption"
              defaultValue={asset.caption}
              maxLength={2000}
            />
          </label>
          <button disabled={busy}>Save metadata</button>
        </form>
        <div className="admin-actions">
          <button
            type="button"
            disabled={loading}
            onClick={() => void showReferences()}
          >
            {loading ? "Checking references…" : "Show references"}
          </button>
          {isOwner && (
            <Button
              variant="danger"
              disabled={busy}
              onClick={async () => {
                const confirmed = await requestConfirm({
                  title: "Delete unreferenced image?",
                  message: `Delete “${asset.name}”? This removes the image after background cleanup. Images referenced in content or retained history cannot be deleted.`,
                  confirmLabel: "Delete image",
                  cancelLabel: "Cancel",
                  tone: "danger",
                });
                if (confirmed)
                  void run(
                    () => api("/admin/media/" + asset.id, { method: "DELETE" }),
                    "Media scheduled for deletion",
                  );
              }}
            >
              Delete unreferenced image
            </Button>
          )}
        </div>
        {error && (
          <div className="member-load-error admin-load-error" role="alert">
            <strong>Media references could not be loaded</strong>
            <p>{error}</p>
            <button
              type="button"
              disabled={loading}
              onClick={() => void showReferences()}
            >
              Retry references
            </button>
          </div>
        )}
        {references && (
          <div className="admin-reference-list">
            <h3>Content references</h3>
            {references.length ? (
              <ul>
                {references.map((item) => (
                  <li key={item.id}>
                    <strong>{item.slug}</strong>
                    <span>{readable(item.type)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No content revisions reference this image.</p>
            )}
            <small>
              Includes retained revision history, not only live pages.
            </small>
          </div>
        )}
      </div>
    </article>
  );
}
