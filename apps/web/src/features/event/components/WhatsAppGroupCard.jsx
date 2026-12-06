import React from "react";
import { ArrowUpRight } from "lucide-react";
import { RECRUITMENT_BRAND } from "../data/recruitment.data.js";

export default function WhatsAppGroupCard() {
  return (
    <div
      data-part="whatsapp-group-card"
      className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0D0D0D] p-4 sm:flex-row sm:items-center"
    >
      <div className="text-xs leading-relaxed">
        <p className="font-semibold text-[#F0EDE5]">WhatsApp Group</p>
        <p className="mt-0.5 text-[#A3A3A3]">
          Join the recruitment&apos;s WhatsApp group to get future updates about
          the event.
        </p>
      </div>

      <a
        href={RECRUITMENT_BRAND.whatsappGroupUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="ev-btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
      >
        <span>Join Group</span>
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </div>
  );
}
