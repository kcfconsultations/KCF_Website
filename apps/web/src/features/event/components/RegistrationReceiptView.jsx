import React, { useRef } from "react";
import { Download, LogOut } from "lucide-react";
import { RECRUITMENT_BRAND } from "../data/recruitment.data.js";
import QrCodeCanvas from "./QrCodeCanvas.jsx";

// Shared SVG paths for the authentic blacked-out Money Heist Dalí mask (viewBox 0 0 220 260)
const DALI_MASK_PATHS = {
  // Compact forehead, high cheekbones, strong squared-off jaw & broad rounded-flat chin (no outer haze)
  face: "M110 14C72 14 48 34 41 68c-4 20-6 38-5 56 1 20 7 42 13 66 5 22 9 38 19 48 10 9 26 11 42 11s32-2 42-11c10-10 14-26 19-48 6-24 12-46 13-66 1-18-1-36-5-56-7-34-31-54-69-54Z",
  // Bold, steeply arched Dalí eyebrows
  leftBrow:
    "M48 80c6-24 24-32 44-20 3 2 1 8-4 7-16-7-28-1-35 16-2 3-6 1-5-3Z",
  rightBrow:
    "M172 80c-6-24-24-32-44-20-3 2-1 8 4 7 16-7 28-1 35 16 2 3 6 1 5-3Z",
  // Wide-open arched hollow eye cutouts (no pupils)
  leftEye: "M54 114c4-24 30-26 43-5-12 7-31 8-43 5Z",
  rightEye: "M166 114c-4-24-30-26-43-5 12 7 31 8 43 5Z",
  // Upper eyelid creases
  leftEyelid: "M51 106c6-24 33-26 48-5",
  rightEyelid: "M169 106c-6-24-33-26-48-5",
  // Sculpted nose bridge & nostril shadow
  noseBridge: "M110 92l-7 60 7 4 7-4-7-60Z",
  noseBase:
    "M94 152c5 6 11 8 16 5 5 3 11 1 16-5-4 10-11 12-16 9-5 3-12 1-16-9Z",
  // Sleek Dalí handlebar mustache curving down around mouth then shooting steeply up toward outer eyes
  mustache:
    "M110 165c-8 0-15 4-24 11-11 8-21 10-27 3-5-7-3-26 8-55-15 26-20 50-12 63 8 11 23 7 37-4 7-6 12-9 18-9s11 3 18 9c14 11 29 15 37 4 8-13 3-37-12-63 11 29 13 48 8 55-6 7-16 5-27-3-9-7-16-11-24-11Z",
  // Downturned frowning mouth crease & subtle chin shadow
  mouthSlit: "M86 212c12-14 36-14 48 0-12-8-36-8-48 0Z",
  lowerLipShadow: "M97 222c7-4 19-4 26 0-7 4-19 4-26 0Z",
};

// Shared geometry for the Money Heist Royal Mint / Bank neoclassical facade (viewBox 0 0 640 240)
const BANK_COLUMNS_X = [166, 222, 278, 334, 390, 446];
const BANK_LEFT_WINDOWS_X = [38, 94];
const BANK_RIGHT_WINDOWS_X = [510, 566];

function MaskWatermark() {
  return (
    <svg
      viewBox="0 0 220 260"
      aria-hidden="true"
      data-part="qr-mask-watermark"
      className="pointer-events-none absolute top-14 -right-8 h-68 w-56 rotate-[8deg] select-none sm:h-76 sm:w-64"
    >
      {/* Clean blacked-out mask silhouette (no outer haze) */}
      <path d={DALI_MASK_PATHS.face} fill="#0A0102" opacity="0.2" />

      {/* Hollow negative-space eye openings, nose ridge & mouth slit (no pupils) */}
      <path d={DALI_MASK_PATHS.leftEye} fill="#C5121C" opacity="0.72" />
      <path d={DALI_MASK_PATHS.rightEye} fill="#C5121C" opacity="0.72" />
      <path d={DALI_MASK_PATHS.noseBridge} fill="#C5121C" opacity="0.28" />
      <path d={DALI_MASK_PATHS.mouthSlit} fill="#C5121C" opacity="0.45" />

      {/* Dark Dalí features: arched brows, eyelid arcs, nostril shadow, upturned handlebar mustache */}
      <g fill="#050000" opacity="0.42">
        <path d={DALI_MASK_PATHS.leftBrow} />
        <path d={DALI_MASK_PATHS.rightBrow} />
        <path d={DALI_MASK_PATHS.noseBase} />
        <path d={DALI_MASK_PATHS.mustache} />
      </g>
      <path
        d={DALI_MASK_PATHS.leftEyelid}
        stroke="#050000"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.38"
      />
      <path
        d={DALI_MASK_PATHS.rightEyelid}
        stroke="#050000"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.38"
      />
      <path d={DALI_MASK_PATHS.lowerLipShadow} fill="#050000" opacity="0.32" />
    </svg>
  );
}

function BankWatermark() {
  return (
    <svg
      viewBox="0 0 640 240"
      aria-hidden="true"
      data-part="qr-bank-watermark"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute right-0 bottom-0 left-0 h-48 w-full opacity-[0.25] select-none sm:h-52"
    >
      {/* Left & right neoclassical wings */}
      <rect x="6" y="92" width="144" height="8" fill="#060000" />
      <rect x="14" y="100" width="136" height="124" fill="#0A0102" />
      <rect x="490" y="92" width="144" height="8" fill="#060000" />
      <rect x="490" y="100" width="136" height="124" fill="#0A0102" />

      {/* Recessed tall wing windows (crimson cutouts + cornice lintels) */}
      {BANK_LEFT_WINDOWS_X.map((wx) => (
        <g key={`lw-${wx}`}>
          <rect x={wx - 4} y="116" width="44" height="5" fill="#040000" />
          <rect
            x={wx}
            y="124"
            width="36"
            height="72"
            fill="#C5121C"
            opacity="0.5"
          />
          <rect x={wx + 17} y="124" width="2" height="72" fill="#080102" />
          <rect x={wx} y="156" width="36" height="2" fill="#080102" />
        </g>
      ))}
      {BANK_RIGHT_WINDOWS_X.map((wx) => (
        <g key={`rw-${wx}`}>
          <rect x={wx - 4} y="116" width="44" height="5" fill="#040000" />
          <rect
            x={wx}
            y="124"
            width="36"
            height="72"
            fill="#C5121C"
            opacity="0.5"
          />
          <rect x={wx + 17} y="124" width="2" height="72" fill="#080102" />
          <rect x={wx} y="156" width="36" height="2" fill="#080102" />
        </g>
      ))}

      {/* Central portico shadow recess behind columns */}
      <rect x="148" y="102" width="344" height="122" fill="#040000" opacity="0.62" />

      {/* Central triangular pediment with stepped cornice & recessed tympanum */}
      <polygon points="104,78 320,6 536,78 536,86 104,86" fill="#050000" />
      <polygon points="154,74 320,20 486,74" fill="#C5121C" opacity="0.38" />

      {/* Horizontal entablature / frieze beam */}
      <rect x="138" y="86" width="364" height="18" fill="#070102" />
      <rect x="144" y="90" width="352" height="2" fill="#C5121C" opacity="0.32" />
      <rect x="144" y="100" width="352" height="2" fill="#C5121C" opacity="0.32" />

      {/* 6 classical fluted columns with capitals & plinth bases */}
      {BANK_COLUMNS_X.map((cx) => (
        <g key={`col-${cx}`}>
          {/* Capital */}
          <rect x={cx - 4} y="104" width="30" height="5" fill="#060000" />
          <polygon
            points={`${cx - 2},109 ${cx + 24},109 ${cx + 21},116 ${cx + 1},116`}
            fill="#080102"
          />
          {/* Shaft */}
          <rect x={cx + 1} y="116" width="20" height="96" fill="#0C0203" />
          {/* Vertical fluting highlights */}
          <rect
            x={cx + 5}
            y="118"
            width="2"
            height="92"
            fill="#C5121C"
            opacity="0.32"
          />
          <rect
            x={cx + 10}
            y="118"
            width="2"
            height="92"
            fill="#C5121C"
            opacity="0.32"
          />
          <rect
            x={cx + 15}
            y="118"
            width="2"
            height="92"
            fill="#C5121C"
            opacity="0.32"
          />
          {/* Plinth base */}
          <rect x={cx - 3} y="212" width="28" height="6" fill="#060000" />
          <rect x={cx - 5} y="218" width="32" height="6" fill="#050000" />
        </g>
      ))}

      {/* Grand stepped base podium */}
      <rect x="0" y="224" width="640" height="8" fill="#060000" />
      <rect x="0" y="232" width="640" height="8" fill="#040000" />
    </svg>
  );
}

function drawCornerBrackets(ctx, x, y, w, h, len, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // Top-right
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // Bottom-left
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  // Bottom-right
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawTrackedText(ctx, text, x, y, letterSpacing, align = "center") {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, chars.length - 1) * letterSpacing;

  let cursorX = x;
  if (align === "center") cursorX = x - totalWidth / 2;
  else if (align === "right") cursorX = x - totalWidth;

  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacing;
  }
}

function drawDaliMaskWatermark(ctx, x, y, scale, rotationRad) {
  if (typeof Path2D === "undefined") return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotationRad);
  ctx.scale(scale, scale);

  const fillPath = (d, color, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  };

  fillPath(DALI_MASK_PATHS.face, "#0A0102", 0.2);
  fillPath(DALI_MASK_PATHS.leftEye, "#C5121C", 0.72);
  fillPath(DALI_MASK_PATHS.rightEye, "#C5121C", 0.72);
  fillPath(DALI_MASK_PATHS.noseBridge, "#C5121C", 0.28);
  fillPath(DALI_MASK_PATHS.mouthSlit, "#C5121C", 0.45);

  fillPath(DALI_MASK_PATHS.leftBrow, "#050000", 0.42);
  fillPath(DALI_MASK_PATHS.rightBrow, "#050000", 0.42);
  fillPath(DALI_MASK_PATHS.noseBase, "#050000", 0.42);
  fillPath(DALI_MASK_PATHS.mustache, "#050000", 0.42);
  fillPath(DALI_MASK_PATHS.lowerLipShadow, "#050000", 0.32);

  ctx.globalAlpha = 0.38;
  ctx.strokeStyle = "#050000";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.stroke(new Path2D(DALI_MASK_PATHS.leftEyelid));
  ctx.stroke(new Path2D(DALI_MASK_PATHS.rightEyelid));
  ctx.restore();
}

function drawBankWatermark(ctx, W, H) {
  const bankHeight = 368;
  const scale = bankHeight / 240;
  const drawW = 640 * scale;
  const offsetX = (W - drawW) / 2;
  const offsetY = H - bankHeight;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  const baseAlpha = 0.25;
  const fillRect = (x, y, w, h, color, mult = 1) => {
    ctx.globalAlpha = baseAlpha * mult;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const fillPoly = (pts, color, mult = 1) => {
    ctx.globalAlpha = baseAlpha * mult;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  };

  // Left & right neoclassical wings
  fillRect(6, 92, 144, 8, "#060000");
  fillRect(14, 100, 136, 124, "#0A0102");
  fillRect(490, 92, 144, 8, "#060000");
  fillRect(490, 100, 136, 124, "#0A0102");

  // Wing windows
  for (const wx of [...BANK_LEFT_WINDOWS_X, ...BANK_RIGHT_WINDOWS_X]) {
    fillRect(wx - 4, 116, 44, 5, "#040000");
    fillRect(wx, 124, 36, 72, "#C5121C", 0.5);
    fillRect(wx + 17, 124, 2, 72, "#080102");
    fillRect(wx, 156, 36, 2, "#080102");
  }

  // Portico shadow recess
  fillRect(148, 102, 344, 122, "#040000", 0.62);

  // Triangular pediment & recessed tympanum
  fillPoly(
    [
      [104, 78],
      [320, 6],
      [536, 78],
      [536, 86],
      [104, 86],
    ],
    "#050000",
  );
  fillPoly(
    [
      [154, 74],
      [320, 20],
      [486, 74],
    ],
    "#C5121C",
    0.38,
  );

  // Entablature / frieze beam
  fillRect(138, 86, 364, 18, "#070102");
  fillRect(144, 90, 352, 2, "#C5121C", 0.32);
  fillRect(144, 100, 352, 2, "#C5121C", 0.32);

  // 6 fluted columns
  for (const cx of BANK_COLUMNS_X) {
    fillRect(cx - 4, 104, 30, 5, "#060000");
    fillPoly(
      [
        [cx - 2, 109],
        [cx + 24, 109],
        [cx + 21, 116],
        [cx + 1, 116],
      ],
      "#080102",
    );
    fillRect(cx + 1, 116, 20, 96, "#0C0203");
    fillRect(cx + 5, 118, 2, 92, "#C5121C", 0.32);
    fillRect(cx + 10, 118, 2, 92, "#C5121C", 0.32);
    fillRect(cx + 15, 118, 2, 92, "#C5121C", 0.32);
    fillRect(cx - 3, 212, 28, 6, "#060000");
    fillRect(cx - 5, 218, 32, 6, "#050000");
  }

  // Grand stepped podium
  fillRect(0, 224, 640, 8, "#060000");
  fillRect(0, 232, 640, 8, "#040000");

  ctx.restore();
}

function exportPosterPassPng(qrCanvas, filename) {
  const W = 900;
  const H = 1280;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  if (!ctx) return;

  // Crimson poster gradient background
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#D41722");
  grad.addColorStop(0.5, "#C5121C");
  grad.addColorStop(1, "#AD0F18");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Blacked-out Dalí mask watermark (upper-right) & Royal Mint bank facade (bottom)
  drawDaliMaskWatermark(ctx, 560, 110, 2.0, (9 * Math.PI) / 180);
  drawBankWatermark(ctx, W, H);

  // Outer four white L-shaped corner brackets
  drawCornerBrackets(ctx, 44, 44, W - 88, H - 88, 48, "rgba(255,255,255,0.85)", 3);

  // Top-left eyebrow: THE PROFESSOR'S PLAN (white, 2x diagonal offset inside top-left bracket)
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '600 26px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textBaseline = "top";
  drawTrackedText(ctx, "THE PROFESSOR'S PLAN", 65, 65, 3, "left");

  // Centered subtitle: BELLA CIAO. (larger than SCAN..., smaller than black heading)
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 44px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textBaseline = "alphabetic";
  drawTrackedText(ctx, "BELLA CIAO.", W / 2, 205, 11, "center");

  // Massive black bold display headline
  ctx.fillStyle = "#080808";
  ctx.font = '900 112px Impact, "Arial Black", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("YOU'RE PART", W / 2, 325);
  ctx.fillText("OF THE PLAN.", W / 2, 428);

  // Upper black rule
  ctx.fillStyle = "#080808";
  ctx.fillRect(68, 468, W - 136, 4);

  // Centered off-white QR frame
  const boxSize = 530;
  const boxX = (W - boxSize) / 2;
  const boxY = 534;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.32)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#F7F6F2";
  ctx.fillRect(boxX, boxY, boxSize, boxSize);
  ctx.restore();

  // Crisp scannable QR code with a subtle white border inside the box
  const qrPad = 16;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    qrCanvas,
    boxX + qrPad,
    boxY + qrPad,
    boxSize - qrPad * 2,
    boxSize - qrPad * 2,
  );
  ctx.restore();

  // Footer tagline (not smaller than KCF 2026)
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.font = '500 26px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = "left";
  drawTrackedText(
    ctx,
    "SCAN. CONNECT. JOIN THE RESISTANCE.",
    W / 2,
    1126,
    3,
    "center",
  );

  // Lower black rule
  ctx.fillStyle = "#080808";
  ctx.fillRect(68, 1164, W - 136, 4);

  // Bottom-right label: KCF 2026 (white, 2x diagonal offset inside bottom-right bracket)
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '600 26px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textBaseline = "bottom";
  drawTrackedText(ctx, "KCF 2026", W - 65, H - 65, 3, "right");

  const link = document.createElement("a");
  link.download = filename;
  link.href = out.toDataURL("image/png");
  link.click();
}

export default function RegistrationReceiptView({
  receipt,
  authBusy,
  onSignOut,
}) {
  const qrCanvasRef = useRef(null);

  function handleDownloadPoster() {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    exportPosterPassPng(canvas, `${receipt.shortCode || "kcf-2026-pass"}.png`);
  }

  return (
    <div data-part="application-receipt" className="space-y-5">
      {/* Top Action Bar on dark gray surface */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#1A1A1A] px-4 py-2.5 text-xs">
        <a
          href={RECRUITMENT_BRAND.whatsappGroupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#4ADE80] underline decoration-[#4ADE80]/70 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
        >
          Join the WhatsApp group
        </a>
        <button
          type="button"
          onClick={onSignOut}
          disabled={authBusy}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[#A3A3A3] transition-colors hover:text-[#F0EDE5] disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

      {/* Money Heist Poster QR Pass Card */}
      <div
        data-part="qr-pass-card"
        className="relative overflow-hidden rounded-2xl border border-[#ED2338]/40 bg-gradient-to-b from-[#D41722] via-[#C5121C] to-[#AD0F18] px-6 py-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] sm:px-8 sm:py-10"
      >
        {/* Blacked-out Dalí mask & Royal Mint bank facade watermarks */}
        <MaskWatermark />
        <BankWatermark />

        {/* Outer four white L-shaped corner brackets */}
        <span
          aria-hidden="true"
          data-part="qr-bracket-tl"
          className="pointer-events-none absolute top-4 left-4 h-5 w-5 border-t-[1.5px] border-l-[1.5px] border-white/85"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-4 h-5 w-5 border-t-[1.5px] border-r-[1.5px] border-white/85"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 h-5 w-5 border-b-[1.5px] border-l-[1.5px] border-white/85"
        />
        <span
          aria-hidden="true"
          data-part="qr-bracket-br"
          className="pointer-events-none absolute right-4 bottom-4 h-5 w-5 border-r-[1.5px] border-b-[1.5px] border-white/85"
        />

        {/* Top-left eyebrow tucked 2x diagonally inside top-left bracket */}
        <span
          data-part="qr-label-tl"
          className="ev-mono absolute top-[21px] left-[22px] z-10 text-[11px] leading-none font-semibold tracking-[0.14em] text-white uppercase"
        >
          THE PROFESSOR&apos;S PLAN
        </span>

        {/* Bottom-right label tucked 2x diagonally inside bottom-right bracket */}
        <span
          data-part="qr-label-br"
          className="ev-mono absolute right-[20px] bottom-[20px] z-10 text-[11px] leading-none font-semibold tracking-[0.14em] text-white"
        >
          KCF 2026
        </span>

        <div className="relative z-10 flex flex-col items-center">
          {/* Centered subtitle */}
          <span className="mt-5 text-lg font-bold tracking-[0.28em] text-white uppercase sm:text-xl">
            BELLA CIAO.
          </span>

          {/* Bold impact display headline */}
          <h3 className="ev-heading-font mt-1.5 text-[2.6rem] leading-[0.88] font-black tracking-tight text-[#080808] uppercase sm:text-[3.05rem]">
            YOU&apos;RE PART
            <br />
            OF THE PLAN.
          </h3>

          {/* Upper black rule */}
          <div
            aria-hidden="true"
            className="mt-5 h-[1.5px] w-full bg-[#080808]"
          />

          {/* Centered QR frame with subtle white padding */}
          <div className="relative my-8 aspect-square w-full max-w-[238px] overflow-hidden bg-[#F7F6F2] p-2 shadow-[0_14px_34px_rgba(0,0,0,0.32)]">
            {receipt.qrToken ? (
              <QrCodeCanvas
                value={receipt.qrToken}
                size={240}
                border={0}
                bare
                bgColor="#F7F6F2"
                className="block h-full w-full"
                canvasRef={qrCanvasRef}
              />
            ) : null}
          </div>

          {/* Footer tagline (not smaller than KCF 2026) */}
          <span className="ev-mono text-[11px] font-medium tracking-[0.14em] text-white/95 uppercase">
            SCAN. CONNECT. JOIN THE RESISTANCE.
          </span>

          {/* Lower black rule */}
          <div
            aria-hidden="true"
            className="mt-4 mb-2 h-[1.5px] w-full bg-[#080808]"
          />
        </div>
      </div>

      {/* Download Full QR Pass Card */}
      {receipt.qrToken ? (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleDownloadPoster}
            className="ev-btn-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium"
          >
            <Download
              className="h-3.5 w-3.5 text-[#f87171]"
              aria-hidden="true"
            />
            <span>Download QR Pass (PNG)</span>
          </button>
        </div>
      ) : null}

      <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-white/[0.08] bg-[#0D0D0D] p-4 text-sm sm:grid-cols-3">
        <div>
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
          <dd className="mt-0.5 font-medium text-[#ED2338]">{receipt.domain}</dd>
        </div>
      </dl>

      <div className="rounded-xl border border-white/[0.08] bg-[#0D0D0D] p-3.5 text-center text-xs text-[#D4D4D4]">
        <p>Had any issue during registration?</p>
        <p className="mt-1 text-[#A3A3A3]">Contact our POC.</p>
      </div>
    </div>
  );
}
