import React from "react";
import { Award, Zap } from "lucide-react";
import Badge from "../../components/Badge.jsx";

export default function AllocationModeBadge({
  autoAwardPoints,
  maxPoints,
  variant = "job",
}) {
  let label;
  if (variant === "compact") {
    label = autoAwardPoints
      ? `Instant · ${maxPoints} pts`
      : `Evaluatory · up to ${maxPoints} pts`;
  } else if (variant === "policy") {
    label = autoAwardPoints ? "Instant allocation" : "Evaluatory review";
  } else {
    label = autoAwardPoints
      ? "Instant completion job"
      : "Evaluatory review job";
  }

  return (
    <Badge tone={autoAwardPoints ? "instant" : "eval"}>
      {autoAwardPoints ? (
        <Zap size={12} aria-hidden="true" />
      ) : (
        <Award size={12} aria-hidden="true" />
      )}{" "}
      {label}
    </Badge>
  );
}
