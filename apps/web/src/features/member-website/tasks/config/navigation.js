import { isCmsRole } from "@kcf/contracts";
import {
  Award,
  BarChart3,
  CheckSquare,
  ClipboardPlus,
  LayoutDashboard,
  Shield,
} from "lucide-react";

export const taskPages = {
  overview: {
    label: "Overview",
    icon: LayoutDashboard,
    description:
      "Track your current month contribution points, upcoming deadlines, and active deliverables.",
  },
  "my-tasks": {
    label: "My tasks",
    icon: CheckSquare,
    description:
      "Review tasks assigned to you, check completion modes and deadlines, and submit finished work.",
  },
  manage: {
    label: "Assign & manage",
    icon: ClipboardPlus,
    description:
      "Assign tasks to members, set deadlines and maximum points, and toggle instant or evaluatory point allocation.",
    assignerOnly: true,
  },
  reviews: {
    label: "Evaluation queue",
    icon: Award,
    description:
      "Review submitted deliverables, allocate quality-adjusted points, or request revisions.",
    assignerOnly: true,
  },
  reports: {
    label: "Monthly reports",
    icon: BarChart3,
    description:
      "Monitor monthly club contribution points, on-time performance, late submissions, and member history.",
    ownerOnly: true,
  },
};

export function buildTaskTopbarSwitchLink(user) {
  if (!user) {
    return {
      to: "/admin/login",
      label: "CMS admin",
      icon: Shield,
      className: "tasks-nav-link-cms",
    };
  }
  if (!isCmsRole(user.role)) {
    return null;
  }
  return {
    to: "/admin/dashboard",
    label: "CMS admin",
    icon: Shield,
    className: "tasks-nav-link-cms",
  };
}

export function buildTaskSidebarGroups({
  isOwner = false,
  canAssign = false,
  actionNeededCount = 0,
  pendingReviewsCount = 0,
} = {}) {
  const toNavItem = (key) => {
    const item = taskPages[key];
    const count =
      key === "my-tasks" && actionNeededCount > 0
        ? actionNeededCount
        : key === "reviews" && pendingReviewsCount > 0
          ? pendingReviewsCount
          : 0;
    return {
      key,
      to: `/tasks/${key}`,
      label: item.label,
      icon: item.icon,
      count,
    };
  };

  const groups = [
    {
      caption: "Member workspace",
      items: ["overview", "my-tasks"].map(toNavItem),
    },
  ];

  if (canAssign) {
    groups.push({
      caption: "Coordinator tools",
      items: ["manage", "reviews"].map(toNavItem),
    });
  }

  if (isOwner) {
    groups.push({
      caption: "Leadership",
      items: ["reports"].map(toNavItem),
    });
  }

  return groups;
}
