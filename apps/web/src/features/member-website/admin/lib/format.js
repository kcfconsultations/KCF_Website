export const readable = (value = "") => {
  const labels = {
    url: "URL",
    logoUrl: "Logo",
    socialImageUrl: "Social preview",
    eventCta: "Event link",
    footerContacts: "Contact links",
    socialLinks: "Social profiles",
    needsReview: "Needs review",
    teamSlugs: "Team",
    memberType: "Member type",
    kiitEmail: "KIIT Email",
    joiningYear: "Joining year",
    leavingYear: "Leaving year",
  };
  return (
    labels[value] ||
    String(value)
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[-_]/g, " ")
      .replace(/^./, (c) => c.toUpperCase())
  );
};

export const dateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Not recorded";
