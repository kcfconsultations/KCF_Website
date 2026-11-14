export function memberInvitation(payload) {
  const role = {
    executive: "member",
    "senior-executive": "member",
    leadership: "editor",
  }[payload.memberType];
  const email = (payload.kiitEmail || "").trim().toLowerCase();
  const reason = !role
    ? "Select Executive, Senior Executive, or Leadership to send an invitation."
    : !/^[^\s@]+@kiit\.ac\.in$/.test(email)
      ? "Enter a valid KIIT email to send an invitation."
      : "";
  return { role, email, reason };
}
