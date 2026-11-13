import {
  LayoutDashboard,
  SlidersHorizontal,
  FolderKanban,
  Inbox,
  Users,
  History,
  Workflow,
} from "lucide-react";

export const adminPages = {
  dashboard: {
    label: "Overview",
    icon: LayoutDashboard,
    description:
      "Your content, conversations, and next steps. All in one place.",
  },
  settings: {
    label: "Site Settings",
    icon: SlidersHorizontal,
    description:
      "Configure global site settings, ticker tape, and radar hotspots.",
  },
  content: {
    label: "Content",
    icon: FolderKanban,
    description:
      "Shape the website. Manage members, practice wings, case studies, and simulator cases.",
  },
  inquiries: {
    label: "Inquiries",
    icon: Inbox,
    description:
      "Conversations start here. Review messages and keep track of follow-ups.",
  },
  admins: {
    label: "Team access",
    icon: Users,
    description:
      "Invite collaborators and manage who can work in this workspace.",
    ownerOnly: true,
  },
  audit: {
    label: "Activity log",
    icon: History,
    description: "An immutable record of changes across your workspace.",
    ownerOnly: true,
  },
  jobs: {
    label: "Background jobs",
    icon: Workflow,
    description:
      "Review email deliveries, deployment requests, and media cleanup.",
    ownerOnly: true,
  },
};

export function buildAdminSidebarGroups(isOwner) {
  const entries = Object.entries(adminPages).filter(
    ([, item]) => !item.ownerOnly || isOwner,
  );
  const toNavItem = ([key, item]) => ({
    key,
    to: `/admin/${key}`,
    label: item.label,
    icon: item.icon,
  });

  return [
    {
      caption: "Workspace",
      items: entries.filter(([, item]) => !item.ownerOnly).map(toNavItem),
    },
    ...(isOwner
      ? [
          {
            caption: "Administration",
            items: entries.filter(([, item]) => item.ownerOnly).map(toNavItem),
          },
        ]
      : []),
  ];
}
