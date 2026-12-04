import React from "react";
import {
  CodeXml,
  FlaskConical,
  Handshake,
  Megaphone,
  PenTool,
  Ticket,
  Workflow,
} from "lucide-react";

/**
 * One consistent monoline symbol per recruitment domain.
 * Drawn from a single icon family at a shared stroke weight so the set reads
 * as a system; rendered bare (no tinted tile) and coloured via currentColor.
 * Decorative: the domain name beside it is always the accessible label.
 */
const DOMAIN_ICONS = {
  marketing: Megaphone,
  operations: Workflow,
  pr: Handshake,
  "project-rnd": FlaskConical,
  tech: CodeXml,
  creative: PenTool,
  "event-management": Ticket,
};

export default function DomainIconSvg({
  domainId,
  className = "h-5 w-5",
  strokeWidth = 1.5,
}) {
  const Icon = DOMAIN_ICONS[domainId] || Ticket;
  return (
    <Icon
      className={className}
      strokeWidth={strokeWidth}
      aria-hidden="true"
      focusable="false"
    />
  );
}
