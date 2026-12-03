import React, { useEffect, useRef } from "react";
import { Download } from "lucide-react";
import { encode } from "uqr";

/**
 * Pure-JS QR code renderer with one-click PNG download.
 * Uses `uqr` (zero external network calls) so students can save their pass immediately.
 */
export default function QrCodeCanvas({
  value,
  size = 200,
  downloadFilename = "kcf-recruitment-pass.png",
  showDownload = true,
  bare = false,
  bgColor = "#ffffff",
  border = 3,
  className = "",
  canvasRef: externalCanvasRef = null,
}) {
  const internalCanvasRef = useRef(null);
  const canvasRef = externalCanvasRef || internalCanvasRef;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !value) return;

    const qr = encode(value, { ecc: "M", border });
    const modules = qr.size;
    const scale = Math.max(4, Math.floor(size / modules));
    const dim = modules * scale;

    canvas.width = dim;
    canvas.height = dim;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = "#09090b";

    for (let y = 0; y < modules; y++) {
      const row = qr.data[y];
      for (let x = 0; x < modules; x++) {
        if (row[x]) {
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
  }, [value, size, bgColor, border, canvasRef]);

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = downloadFilename;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  if (bare) {
    return (
      <canvas
        ref={canvasRef}
        aria-label="Scannable recruitment QR code pass"
        style={className ? undefined : { width: size, height: size }}
        className={className || "block max-w-full"}
      />
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-2xl border border-white/15 bg-white p-3 shadow-lg">
        <canvas
          ref={canvasRef}
          aria-label="Scannable recruitment QR code pass"
          style={{ width: size, height: size }}
          className="block"
        />
      </div>
      {showDownload ? (
        <button
          type="button"
          onClick={handleDownload}
          className="ev-btn-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium"
        >
          <Download className="h-3.5 w-3.5 text-[#f87171]" aria-hidden="true" />
          <span>Download QR Pass (PNG)</span>
        </button>
      ) : null}
    </div>
  );
}
