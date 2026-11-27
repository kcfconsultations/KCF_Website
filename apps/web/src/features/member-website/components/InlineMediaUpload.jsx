import React from "react";
import { Upload, Loader2 } from "lucide-react";
import useMediaUpload from "../hooks/useMediaUpload.js";
import { showToast } from "./toast.js";

export default function InlineMediaUpload({
  value,
  onChange,
  label = "Image",
  disabled = false,
  alt = "",
  caption = "",
  aspectRatio = "1 / 1",
  previewDescription = "Uploaded image",
  successMessage = "Image uploaded and attached.",
}) {
  const { upload, uploading } = useMediaUpload();
  async function handleFileChange(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || disabled || uploading) return;
    try {
      const asset = await upload({
        file,
        alt: alt.trim() || file.name.replace(/\.[^/.]+$/, ""),
        caption,
      });
      if (!asset) return;
      onChange(asset.url);
      showToast({
        type: "success",
        title: "Image uploaded",
        message: successMessage,
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Upload failed",
        message: error.message || "Could not upload image.",
      });
    } finally {
      input.value = "";
    }
  }

  return (
    <div className="admin-inline-media-upload space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--member-ink)] font-mono block">
          {label}
        </span>
        {value && (
          <span className="text-[10px] text-[var(--member-muted)] font-mono">
            {aspectRatio}
          </span>
        )}
      </div>

      {value ? (
        <div
          style={{ aspectRatio }}
          className="relative group overflow-hidden rounded-xl border border-[var(--member-line)] bg-[var(--member-surface-elevated)] max-w-[210px] mx-auto shadow-sm"
        >
          <img
            src={value}
            alt={alt || previewDescription}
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
                  disabled={disabled || uploading}
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => onChange("")}
                className="text-[11px] text-[var(--member-danger-ink)] bg-[var(--member-danger-bg)] px-2 py-1 rounded border border-[var(--member-danger-border)] transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{ aspectRatio }}
          className="max-w-[210px] mx-auto border-2 border-dashed border-[var(--member-line-strong)] hover:border-[var(--member-accent-border)] rounded-xl bg-[var(--member-surface-elevated)] hover:bg-[var(--member-tint)] flex flex-col items-center justify-center p-4 text-center transition-all"
        >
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
                <span className="text-[var(--member-ink)] font-medium">
                  Uploading image…
                </span>
              ) : (
                <>
                  <label className="text-[var(--member-accent)] hover:text-[var(--member-link-hover)] cursor-pointer font-medium underline block">
                    Upload image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={disabled || uploading}
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                </>
              )}
            </div>
            <p className="text-[10px] text-[var(--member-subtle)] font-mono">
              JPG, PNG, WebP, AVIF · up to 10 MiB
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
