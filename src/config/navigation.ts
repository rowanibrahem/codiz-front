import type { Role } from "@/types";

export type NavKey =
  | "overview"
  | "cohorts"
  | "students"
  | "finance"
  | "sessions"
  | "tasks";

export interface NavItemConfig {
  key: NavKey;
  href: string;
  roles: Role[];
  badgeByRole?: Partial<Record<Role, "viewOnly">>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    key: "overview",
    href: "/dashboard",
    roles: ["admin", "mentor", "student"],
  },
  {
    key: "cohorts",
    href: "/cohorts",
    roles: ["admin", "mentor"],
  },
  {
    key: "students",
    href: "/students",
    roles: ["admin", "mentor"],
  },
  {
    key: "finance",
    href: "/finance",
    roles: ["admin", "mentor", "student"],
    badgeByRole: {
      mentor: "viewOnly",
    },
  },
  {
    key: "sessions",
    href: "/sessions",
    roles: ["admin", "mentor", "student"],
  },
  {
    key: "tasks",
    href: "/tasks",
    roles: ["admin", "mentor", "student"],
  },
];

export function getNavItemsForRole(role: Role): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
