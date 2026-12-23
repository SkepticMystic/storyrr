import * as React from "react";

/**
 * The sidebar's context, apart from `sidebar.tsx` (the vendored shadcn component). That
 * file can't be hot-reloaded in place (it exports a hook next to its components), so an
 * edit to anything it imports can leave two copies of it in the page. With the context
 * inside it, the provider and its readers then held different contexts, and the app
 * failed with "useSidebar must be used within a SidebarProvider" until a full reload.
 * Keep this module free of app imports, so nothing reloads it.
 */
export type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
};

export const SidebarContext = React.createContext<SidebarContextProps | null>(null);

export function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}
