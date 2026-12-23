import { useNavigate, useRouterState } from "@tanstack/react-router";
import { SearchIcon, XIcon } from "#/components/icons";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SearchField } from "react-aria-components";

import { CommandPalette } from "#/components/layout/command-palette";
import { UserMenu } from "#/components/layout/user-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "#/components/ui/input-group";
import { Kbd } from "#/components/ui/kbd";
import type { SessionUser } from "#/functions/auth.functions";
import { m } from "#/paraglide/messages.js";

/** Search across audiobooks and books, and the account menu (phones open the menu from the bottom bar). */
export function TopBar({ user }: { user: SessionUser }) {
  const navigate = useNavigate();
  // On the results page the field holds the search shown, ready to be refined;
  // it follows the address (back, forward, a new search) and empties elsewhere.
  const urlQuery = useRouterState({
    select: (state) => {
      const { q } = state.location.search as { q?: unknown };
      return state.location.pathname === "/search" && typeof q === "string" ? q : "";
    },
  });
  const [query, setQuery] = useState(urlQuery);
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  if (syncedQuery !== urlQuery) {
    setSyncedQuery(urlQuery);
    setQuery(urlQuery);
  }
  const inputRef = useRef<HTMLInputElement>(null);

  const [paletteOpen, setPaletteOpen] = useState(false);
  // ⌘K on Apple keyboards, Ctrl+K elsewhere: known once in the browser.
  const apple = useSyncExternalStore(
    noSubscription,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  );

  // "/" (from anywhere but a field being typed in) puts the cursor in the search
  // field; Ctrl+K (⌘K) opens the palette: titles of both catalogs and the pages.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || isTyping()) return;
      const input = inputRef.current;
      if (!input) return;
      event.preventDefault();
      input.focus();
      input.select();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b bg-background/80 px-4 py-3 backdrop-blur">
      <search className="flex-1">
        {/* React Aria's search field: Enter searches, Escape or the cross empties it. */}
        <SearchField
          aria-label={m.search_label()}
          value={query}
          onChange={setQuery}
          onSubmit={(value) => {
            const q = value.trim();
            if (q.length >= 2) void navigate({ to: "/search", search: { q } });
          }}
          className="group/search"
        >
          <InputGroup className="h-10 rounded-full">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              ref={inputRef}
              placeholder={m.search_placeholder()}
              autoComplete="off"
              aria-keyshortcuts="/"
              // The field has its own cross, the same in every browser.
              className="[&::-webkit-search-cancel-button]:hidden"
            />
            <InputGroupAddon align="inline-end" className="pr-1 group-data-empty/search:hidden">
              <InputGroupButton
                size="icon-xs"
                variant="ghost"
                aria-label={m.combobox_clear()}
                // Larger than the kit's 24 px: it is tapped with a thumb too.
                className="size-8 rounded-full"
              >
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
            {/* The shortcuts, where there is a keyboard to use them, while nothing is typed. */}
            <InputGroupAddon
              align="inline-end"
              className="hidden gap-1.5 pr-3 [@media(hover:hover)]:group-data-empty/search:flex"
              aria-hidden
            >
              <Kbd>/</Kbd>
              <Kbd>{apple ? "⌘K" : `${m.kbd_ctrl()} K`}</Kbd>
            </InputGroupAddon>
          </InputGroup>
        </SearchField>
      </search>
      <UserMenu user={user} />
      <CommandPalette user={user} open={paletteOpen} onOpenChange={setPaletteOpen} />
    </header>
  );
}

/** Whether the keyboard is busy writing somewhere: a "/" typed there is text, not a shortcut. */
function isTyping() {
  const active = document.activeElement;
  return (
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement ||
    active instanceof HTMLSelectElement ||
    (active instanceof HTMLElement && active.isContentEditable)
  );
}

/** The platform doesn't change while the page is open. */
const noSubscription = () => () => undefined;
