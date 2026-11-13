import React, { useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { api } from "../../../../../../shared/api/client.js";
import { showToast } from "../../../../components/toast.js";

export default function InlineMediaUpload({ value, onChange, label = "Photo" }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const altText = "";

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const alt = altText.trim() || file.name.replace(/\.[^/.]+$/, "");
      const signed = await api("/admin/media/sign", {
        method: "POST",
        body: JSON.stringify({
          name: file.name,
          mimeType: file.type,
          bytes: file.size,
          alt,
          caption: "",
        }),
      });

      const uploadData = new FormData();
      uploadData.set("file", file);
      for (const [key, val] of Object.entries(signed.params)) {
        uploadData.set(key, String(val));
      }
      uploadData.set("signature", signed.signature);
      uploadData.set("api_key", signed.apiKey);

      const cloudinaryRes = await fetch(
        `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
        { method: "POST", body: uploadData },
      );

      if (!cloudinaryRes.ok) {
        throw new Error("Failed to upload image to cloud storage");
      }

      const completed = await api(`/admin/media/${signed.asset.id}/complete`, {
        method: "POST",
        body: "{}",
      });

      onChange(completed.url);
      showToast({
        type: "success",
        title: "Photo Uploaded",
        message: "Portrait attached to member profile.",
      });
    } catch (err) {
      setError(err.message || "Upload failed. Please try again.");
      showToast({
        type: "error",
        title: "Upload Failed",
        message: err.message || "Could not upload image.",
      });
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="admin-inline-media-upload space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--member-ink)] font-mono block">
          {label}
        </span>
        {value && (
          <span className="text-[10px] text-[var(--member-muted)] font-mono">Portrait 3:4</span>
        )}
      </div>

      {value ? (
        <div className="relative group overflow-hidden rounded-xl border border-[var(--member-line)] bg-[var(--member-surface-elevated)] aspect-[3/4] max-w-[210px] mx-auto shadow-sm">
          <img
            src={value}
            alt="Uploaded member portrait"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />

          {/* Hover overlay with action buttons */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent opacity-90 group-hover:opacity-100 flex flex-col justify-end p-3 transition-opacity">
            <span className="text-[10px] text-white/90 font-mono truncate mb-2 block drop-shadow-xs">
              {value.split("/").pop()}
            </span>
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-medium text-white bg-white/20 hover:bg-white/30 backdrop-blur-xs px-2.5 py-1 rounded cursor-pointer border border-white/30 transition-colors">
                Replace
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploading}
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => onChange("")}
                className="text-[11px] text-red-300 hover:text-white bg-red-950/80 hover:bg-red-900/90 px-2 py-1 rounded border border-red-700/50 transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="aspect-[3/4] max-w-[210px] mx-auto border-2 border-dashed border-[var(--member-line-strong)] hover:border-[var(--member-accent-border)] rounded-xl bg-[var(--member-surface-elevated)] hover:bg-[var(--member-tint)] flex flex-col items-center justify-center p-4 text-center transition-all">
          <div className="flex flex-col items-center justify-center gap-2.5">
            {uploading ? (
              <Loader2 className="w-8 h-8 text-[var(--member-accent)] animate-spin" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[var(--member-surface)] border border-[var(--member-line)] flex items-center justify-center text-[var(--member-muted)] shadow-xs">
                <Upload className="w-5 h-5 text-[var(--member-muted)]" />
              </div>
            )}
            <div className="text-xs text-[var(--member-muted)]">
              {uploading ? (
                <span className="text-[var(--member-ink)] font-medium">Uploading portrait…</span>
              ) : (
                <>
                  <label className="text-[var(--member-accent)] hover:text-[var(--member-link-hover)] cursor-pointer font-medium underline block">
                    Upload portrait
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploading}
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-[11px] text-[var(--member-subtle)] mt-0.5 block">
                    or drag & drop
                  </span>
                </>
              )}
            </div>
            <p className="text-[10px] text-[var(--member-subtle)] font-mono">
              3:4 ratio · JPG, PNG, WebP up to 10MB
            </p>
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-[var(--member-danger-ink)] bg-[var(--member-danger-bg)] border border-[var(--member-danger-border)] p-2 rounded mt-1">
          {error}
        </p>
      )}
    </div>
  );
}
