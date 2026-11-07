import {
  Award,
  BarChart3,
  CheckSquare,
  ClipboardPlus,
  LayoutDashboard,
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
