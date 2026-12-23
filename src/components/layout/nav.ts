import {
  BanIcon,
  BookAudioIcon,
  BookOpenIcon,
  CompassIcon,
  InboxIcon,
  SettingsIcon,
  TriangleAlertIcon,
  UsersIcon,
  type Icon,
} from "#/components/icons";
import type { Permission } from "#/lib/permissions";
import { m } from "#/paraglide/messages.js";

type NavItem = { href: string; label: () => string; icon: Icon; permission?: Permission };

/**
 * The app's pages, in menu order (the sidebar and the Ctrl+K palette). In its own module: a
 * component file that also exports data can't be hot-reloaded on its own, and the sidebar
 * then ends up reading another copy of its context than the one provided.
 */
export const NAV: readonly NavItem[] = [
  { href: "/", label: m.nav_discover, icon: CompassIcon },
  { href: "/books", label: m.nav_books, icon: BookOpenIcon },
  { href: "/audiobooks", label: m.nav_audiobooks, icon: BookAudioIcon },
  { href: "/requests", label: m.nav_requests, icon: InboxIcon },
  {
    href: "/blocklist",
    label: m.nav_blocklist,
    icon: BanIcon,
    permission: "manage_blocklist",
  },
  { href: "/issues", label: m.nav_issues, icon: TriangleAlertIcon },
  { href: "/users", label: m.nav_users, icon: UsersIcon, permission: "manage_users" },
  { href: "/settings", label: m.nav_settings, icon: SettingsIcon, permission: "manage_settings" },
];
