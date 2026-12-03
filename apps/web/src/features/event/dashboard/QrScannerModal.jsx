import React, { useEffect, useId, useRef, useState } from "react";
import { Camera, RefreshCw, X } from "lucide-react";
import jsQR from "jsqr";
import { useNativeDialog } from "../hooks/useNativeDialog.js";

async function acquireCameraStream() {
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
  } catch (err) {
    if (
      err?.name === "OverconstrainedError" ||
      err?.name === "NotFoundError"
    ) {
      return navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }
    throw err;
  }
}

function formatCameraError(err) {
  const name = err?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera permission was blocked. Allow camera access for this site in your browser settings, then click Retry.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was detected on this device.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Camera is currently in use by another app or tab. Close it and click Retry.";
  }
  return "Unable to start camera. Check browser permissions and click Retry.";
}

/**
 * Lightweight camera QR scanner using getUserMedia + jsQR (cross-browser).
 * Automatically prefers rear camera on mobile and falls back to any available webcam on desktop.
 */
export default function QrScannerModal({ open, onClose, onDetected }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const onDetectedRef = useRef(onDetected);
  const titleId = useId();
  const [cameraError, setCameraError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useNativeDialog(dialogRef, open);

  useEffect(() => {
    if (!open) return undefined;

    let stopped = false;
    let stream = null;
    let rafId = null;

    async function startCamera() {
      setCameraError("");
      if (typeof window !== "undefined" && !window.isSecureContext) {
        setCameraError("Camera access requires a secure HTTPS connection.");
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera API is unavailable in this browser.");
        return;
      }
      try {
        stream = await acquireCameraStream();
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const tick = () => {
          if (stopped) return;
          const canvas = canvasRef.current;
          if (video.readyState === video.HAVE_ENOUGH_DATA && canvas) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(
                0,
                0,
                canvas.width,
                canvas.height,
              );
              const hit = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: "attemptBoth",
              });
              if (hit?.data) {
                stopped = true;
                onDetectedRef.current?.(hit.data.trim());
                return;
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch (err) {
        if (!stopped) {
          setCameraError(formatCameraError(err));
        }
      }
    }

    void startCamera();

    return () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [open, retryKey]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={onClose}
      className="kcf-event-dialog"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0b0b0f] px-6 py-4">
        <div className="flex items-center gap-2.5">
          <Camera className="h-4 w-4 text-[#dc2626]" aria-hidden="true" />
          <h2
            id={titleId}
            className="ev-heading-font text-lg font-medium text-[#fafafa]"
          >
            Scan Student QR Pass
          </h2>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close QR scanner"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#94a3b8] hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-6">
        {cameraError ? (
          <div className="space-y-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-center text-sm text-amber-200">
            <span className="block leading-relaxed">{cameraError}</span>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="ev-btn-glass inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs text-[#F0EDE5]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry camera</span>
            </button>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              className="aspect-[4/3] w-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="h-48 w-48 rounded-2xl border-2 border-[#dc2626]/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
