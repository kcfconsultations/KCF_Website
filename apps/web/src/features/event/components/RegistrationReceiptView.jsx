import React, { useRef } from "react";
import { Download, LogOut } from "lucide-react";
import qrPassTemplateUrl from "../assets/qr-pass-template.webp";
import EventFeedbackCard from "./EventFeedbackCard.jsx";
import QrCodeCanvas from "./QrCodeCanvas.jsx";
import WhatsAppGroupCard from "./WhatsAppGroupCard.jsx";

// Measured pixel bounds of the off-white (#F2EDE7) QR frame in qr-pass-template.webp (1792x2400)
const QR_BOX = {
  left: 372 / 1792,
  top: 1010 / 2400,
  width: 1048 / 1792,
  height: 982 / 2400,
  qrFillRatio: 0.934, // ~3.3% off-white padding top & bottom (matches previous 8px/238px card padding)
  bgColor: "#F2EDE7",
};

function exportPosterPassPng(templateImg, qrCanvas, filename) {
  if (!qrCanvas) return;

  const drawWithImage = (img) => {
    const W = img.naturalWidth || 1200;
    const H = img.naturalHeight || 1607;
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, W, H);

    const boxX = QR_BOX.left * W;
    const boxY = QR_BOX.top * H;
    const boxW = QR_BOX.width * W;
    const boxH = QR_BOX.height * H;
    const qrSize = Math.round(Math.min(boxW, boxH) * QR_BOX.qrFillRatio);
    const qrX = Math.round(boxX + (boxW - qrSize) / 2);
    const qrY = Math.round(boxY + (boxH - qrSize) / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
    ctx.restore();

    const link = document.createElement("a");
    link.href = out.toDataURL("image/png");
    link.download = filename || "kcf-2026-pass.png";
    link.click();
  };

  if (templateImg && templateImg.complete && templateImg.naturalWidth > 0) {
    drawWithImage(templateImg);
    return;
  }

  const fallbackImg = new Image();
  fallbackImg.onload = () => drawWithImage(fallbackImg);
  fallbackImg.src = qrPassTemplateUrl;
}

export default function RegistrationReceiptView({
  receipt,
  authBusy,
  onSignOut,
  onContactPoc,
}) {
  const qrCanvasRef = useRef(null);
  const templateImgRef = useRef(null);

  function handleDownloadPoster() {
    exportPosterPassPng(
      templateImgRef.current,
      qrCanvasRef.current,
      `${receipt.shortCode || "kcf-2026-pass"}.png`,
    );
  }

  return (
    <div data-part="application-receipt" className="space-y-4">
      {/* Top Sign Out Action — matches RegistrationForm */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onSignOut}
          disabled={authBusy}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#A3A3A3] transition-colors hover:text-[#F0EDE5] disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

      {/* Full-width column inside the compact 29rem receipt dialog */}
      <div className="w-full space-y-4">
        {/* Dedicated WhatsApp Group Card */}
        <WhatsAppGroupCard />

        {/* Poster QR Pass Card using template image */}
        <div
          data-part="qr-pass-card"
          className="relative w-full overflow-hidden rounded-2xl border border-[#ED2338]/40 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
          style={{ aspectRatio: "1792 / 2400" }}
        >
          <img
            ref={templateImgRef}
            src={qrPassTemplateUrl}
            alt="KCF 2026 Recruitment Pass"
            draggable={false}
            className="block h-full w-full select-none object-cover"
          />

          {receipt.qrToken ? (
            <div
              data-part="qr-pass-slot"
              className="absolute flex items-center justify-center"
              style={{
                left: `${(QR_BOX.left * 100).toFixed(3)}%`,
                top: `${(QR_BOX.top * 100).toFixed(3)}%`,
                width: `${(QR_BOX.width * 100).toFixed(3)}%`,
                height: `${(QR_BOX.height * 100).toFixed(3)}%`,
              }}
            >
              <div
                className="aspect-square"
                style={{
                  height: `${(QR_BOX.qrFillRatio * 100).toFixed(1)}%`,
                  maxWidth: `${(QR_BOX.qrFillRatio * 100).toFixed(1)}%`,
                }}
              >
                <QrCodeCanvas
                  value={receipt.qrToken}
                  size={360}
                  border={0}
                  bare
                  bgColor={QR_BOX.bgColor}
                  className="block h-full w-full"
                  canvasRef={qrCanvasRef}
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Download Full QR Pass Card */}
        {receipt.qrToken ? (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleDownloadPoster}
              className="ev-btn-glass inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-1.5 text-xs font-medium"
            >
              <Download
                className="h-3.5 w-3.5 text-[#f87171]"
                aria-hidden="true"
              />
              <span>Download QR Pass (PNG)</span>
            </button>
          </div>
        ) : null}

        <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-white/[0.08] bg-[#0D0D0D] p-4 text-sm sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-xs text-[#777777]">Name</dt>
            <dd className="mt-0.5 font-medium text-[#F0EDE5]">
              {receipt.fullName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#777777]">Roll No.</dt>
            <dd className="ev-mono mt-0.5 text-[#F0EDE5]">{receipt.rollNo}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#777777]">Domain</dt>
            <dd className="mt-0.5 font-medium text-[#ED2338]">
              {receipt.domain}
            </dd>
          </div>
        </dl>

        <div className="rounded-xl border border-white/[0.08] bg-[#0D0D0D] p-3.5 text-center text-xs text-[#D4D4D4]">
          <p>Had any issue during registration?</p>
          <a
            href="#faq"
            onClick={(e) => {
              e.preventDefault();
              onContactPoc?.();
            }}
            className="mt-1 inline-block font-medium text-[#ED2338] underline underline-offset-4 transition-colors hover:text-[#f87171]"
          >
            Contact our POC
          </a>
        </div>

        {/* Website Experience 5-Star Feedback */}
        <EventFeedbackCard initialFeedback={receipt.feedback || null} />
      </div>
    </div>
  );
}
