import React, { useEffect, useId, useRef, useState } from "react";
import { Camera, Search, X } from "lucide-react";
import jsQR from "jsqr";
import { useNativeDialog } from "../hooks/useNativeDialog.js";

/**
 * Lightweight camera QR scanner using getUserMedia + jsQR (cross-browser).
 * Includes an instant manual code / roll-number fallback input.
 */
export default function QrScannerModal({ open, onClose, onDetected }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const onDetectedRef = useRef(onDetected);
  const titleId = useId();
  const [cameraError, setCameraError] = useState("");
  const [manualCode, setManualCode] = useState("");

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
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera API unavailable in this browser. Use manual lookup below.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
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
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const hit = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: "dontInvert",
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
      } catch {
        setCameraError("Camera permission denied or no camera found. Enter code or roll number below.");
      }
    }

    void startCamera();

    return () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [open]);

  function handleManualSubmit(e) {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    setManualCode("");
    onDetected(cleaned);
  }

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
          <h2 id={titleId} className="ev-heading-font text-lg font-medium text-[#fafafa]">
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

      <div className="space-y-4 p-6">
        {cameraError ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            {cameraError}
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

        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Or type KCF-26-XXXX / Roll No. / QR token..."
            className="ev-field-input flex-1"
          />
          <button
            type="submit"
            className="ev-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-sm"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Lookup</span>
          </button>
        </form>
      </div>
    </dialog>
  );
}
