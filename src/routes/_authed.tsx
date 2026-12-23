import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";

import { AppSidebar } from "#/components/layout/app-sidebar";
import { AccountWarnings } from "#/components/layout/account-warnings";
import { MobileNav } from "#/components/layout/mobile-nav";
import { UpdateChecker } from "#/components/layout/update-checker";
import { TopBar } from "#/components/layout/top-bar";
import { SidebarInset, SidebarProvider } from "#/components/ui/sidebar";
import { m } from "#/paraglide/messages.js";
import { getLocale, isLocale, setLocale } from "#/paraglide/runtime.js";

/** Layout for every page that needs a signed-in user: sidebar, top bar, content. */
export const Route = createFileRoute("/_authed")({
  beforeLoad: ({ context, location }) => {
    const { setupComplete, user, version } = context.authState;
    if (!setupComplete) throw redirect({ to: "/setup" });
    if (!user) throw redirect({ to: "/sign-in", search: { redirect: location.href } });
    return { user, version };
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user, version } = Route.useRouteContext();
  // The language picked in the user's settings wins over this browser's (e.g. after signing in elsewhere).
  useEffect(() => {
    if (user.locale && isLocale(user.locale) && user.locale !== getLocale())
      void setLocale(user.locale);
  }, [user.locale]);
  return (
    <SidebarProvider>
      {/* First stop for keyboards: past the menu, straight to the page. */}
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:ring-2 focus-visible:ring-ring"
      >
        {m.skip_to_content()}
      </a>
      <AppSidebar user={user} version={version} />
      {/* min-w-0: wide content (scrolling rows) must not stretch the column past the screen,
          or the top bar and its account menu slide out of view. */}
      <SidebarInset className="min-w-0">
        <TopBar user={user} />
        {/* SidebarInset is already the page's <main>. */}
        {/* Bottom padding on phones: room for the bottom menu. */}
        <div
          id="content"
          tabIndex={-1}
          className="w-full min-w-0 flex-1 px-4 pt-6 pb-24 outline-none md:px-8 md:pb-6"
        >
          <AccountWarnings user={user} />
          <Outlet />
        </div>
        <MobileNav />
        <UpdateChecker version={version} />
      </SidebarInset>
    </SidebarProvider>
  );
}
