const IST_TIME_ZONE = "Asia/Kolkata";

const istDateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST_TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const istMonthNameFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST_TIME_ZONE,
  month: "long",
  year: "numeric",
});

export function formatIstDateTime(iso) {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return `${istDateTimeFormatter.format(date)} IST`;
}

export function formatIstMonthLabel(periodMonth) {
  if (!periodMonth || !/^\d{4}-\d{2}$/.test(periodMonth))
    return periodMonth || "-";
  const date = new Date(`${periodMonth}-01T00:00:00+05:30`);
  if (Number.isNaN(date.getTime())) return periodMonth;
  return istMonthNameFormatter.format(date);
}

export function formatDurationCompact(totalSeconds) {
  const abs = Math.max(0, Math.floor(Math.abs(totalSeconds)));
  const days = Math.floor(abs / 86400);
  const hours = Math.floor((abs % 86400) / 3600);
  const minutes = Math.floor((abs % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

export function getDeadlineMeta(deadlineIso, status, isLate = false) {
  if (!deadlineIso) return { label: "No deadline", tone: "neutral" };
  const deadlineMs = new Date(deadlineIso).getTime();
  const nowMs = Date.now();
  const diffSeconds = Math.floor((deadlineMs - nowMs) / 1000);

  if (status === "completed" || status === "pending_evaluation") {
    return isLate
      ? { label: "Submitted after deadline", tone: "danger" }
      : { label: "Submitted on time", tone: "success" };
  }

  if (diffSeconds < 0) {
    return {
      label: `Overdue by ${formatDurationCompact(-diffSeconds)}`,
      tone: "danger",
    };
  }
  if (diffSeconds <= 24 * 3600) {
    return {
      label: `Due in ${formatDurationCompact(diffSeconds)}`,
      tone: "warning",
    };
  }
  return {
    label: `Due in ${formatDurationCompact(diffSeconds)}`,
    tone: "neutral",
  };
}

export function getStatusBadge(status, isLate = false, lateFallback = false) {
  switch (status) {
    case "completed":
      return { label: "Completed · Points allocated", tone: "success" };
    case "pending_evaluation":
      return {
        label: lateFallback
          ? "Completed · Late review required"
          : "Completed · Waiting for evaluation",
        tone: "warning",
      };
    case "revision_requested":
      return { label: "Revision requested", tone: "danger" };
    case "cancelled":
      return { label: "Cancelled", tone: "neutral" };
    default:
      return isLate
        ? { label: "Overdue", tone: "danger" }
        : { label: "Assigned", tone: "info" };
  }
}

export function toDatetimeLocalValue(iso) {
  const date = iso ? new Date(iso) : new Date(Date.now() + 72 * 3600 * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDatetimeLocalValue(localValue) {
  if (!localValue) return "";
  const parsed = new Date(localValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString();
}
