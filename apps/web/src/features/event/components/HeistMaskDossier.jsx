import React from "react";
import heistMaskImg from "../assets/heist-mask.jpg";
import { RECRUITMENT_HERO } from "../data/recruitment.data.js";

/**
 * Borderless editorial heist mask artwork placed directly on the main hero canvas.
 */
export default function HeistMaskDossier() {
  const { dossierTelemetry } = RECRUITMENT_HERO;

  return (
    <figure
      data-component="heist-mask-dossier"
      className="relative flex h-full flex-col items-center justify-center"
    >
      <img
        src={heistMaskImg}
        alt="Editorial red-hooded heist mask portrait"
        className="ev-mask-blend pointer-events-none max-h-[54svh] w-auto max-w-full object-contain select-none lg:max-h-[calc(100svh-12rem)]"
      />

      <figcaption className="mt-3 text-center">
        <p className="ev-mono text-xs font-medium uppercase tracking-[0.2em] text-[#777777] sm:text-sm">
          {dossierTelemetry.promptLabel}{" "}
          <span className="font-semibold text-[#ED2338]">
            {dossierTelemetry.promptHighlight}
          </span>
        </p>
      </figcaption>
    </figure>
  );
}
