import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { SearchIcon } from "#/components/icons";
import { useState } from "react";
import { useFilter } from "react-aria-components";

import { NAV } from "#/components/layout/nav";
import { Cover } from "#/components/media/cover";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "#/components/ui/command";
import type { SessionUser } from "#/functions/auth.functions";
import { useDebouncedValue } from "#/hooks/use-debounced-value";
import { formatList } from "#/lib/format";
import { SEARCHABLE_TYPES, type SearchableType } from "#/lib/media-types";
import { can } from "#/lib/permissions";
import { mediaSearchQuery } from "#/lib/queries/media";
import { m } from "#/paraglide/messages.js";

/** Titles shown per format: a glance, the results page has the rest. */
const PREVIEW_SIZE = 4;
/** Shortest query the catalogs are asked for (the first line, "Search …", works from 2). */
const PREVIEW_MIN_LENGTH = 3;

const groupTitles: Record<SearchableType, () => string> = {
  audiobook: m.search_tab_audiobooks,
  ebook: m.search_tab_books,
};

/**
 * Ctrl+K (⌘K): type to find a title in both catalogs or to jump to a page,
 * without leaving the keyboard. Enter on the first line opens the full results.
 */
export function CommandPalette({
  user,
  open,
  onOpenChange,
}: {
  user: SessionUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const query = input.trim();
  const { contains } = useFilter({ sensitivity: "base" });
  const pages = NAV.filter(
    (page) =>
      (!page.permission || can(user, page.permission)) &&
      (query === "" || contains(page.label(), query)),
  );
  // Closed, however it was (Escape, a pick, Ctrl+K again): the next opening starts empty.
  if (!open && input !== "") setInput("");
  const close = () => onOpenChange(false);

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      className="sm:max-w-xl"
    >
      {/* The lists below are already narrowed (pages) or come from the catalogs as typed. */}
      <Command inputValue={input} onInputChange={setInput} filter={() => true}>
        <CommandInput placeholder={m.search_placeholder()} />
        <CommandList
          aria-label={m.command_title()}
          renderEmptyState={() => <CommandEmpty>{m.command_empty()}</CommandEmpty>}
        >
          {query.length >= 2 ? (
            <CommandItem
              id="search"
              textValue={m.command_search_for({ query })}
              onAction={() => {
                close();
                void navigate({ to: "/search", search: { q: query } });
              }}
            >
              <SearchIcon />
              {m.command_search_for({ query })}
            </CommandItem>
          ) : null}
          {/* Pages first: they match at once, and titles arriving later must not push them away. */}
          {pages.length > 0 ? (
            <CommandGroup heading={m.sidebar_title()}>
              {pages.map((page) => (
                <CommandItem
                  key={page.href}
                  id={`page:${page.href}`}
                  textValue={page.label()}
                  onAction={() => {
                    close();
                    void navigate({ to: page.href });
                  }}
                >
                  <page.icon />
                  {page.label()}
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {SEARCHABLE_TYPES.map((type) => (
            <TitleGroup
              key={type}
              type={type}
              query={open ? query : ""}
              onPick={(id) => {
                close();
                void navigate({ to: "/media/$type/$id", params: { type, id } });
              }}
            />
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

/** One catalog's first matches for what was typed, once typing pauses. */
function TitleGroup({
  type,
  query,
  onPick,
}: {
  type: SearchableType;
  query: string;
  onPick: (externalId: string) => void;
}) {
  const debounced = useDebouncedValue(query, 300);
  // From 3 letters on: two match half a catalog, and each lookup counts against
  // Hardcover's per-minute limit, shared by everyone on the install.
  const search = useQuery(
    mediaSearchQuery(type, debounced.length >= PREVIEW_MIN_LENGTH ? debounced : ""),
  );
  // Nothing typed, or the catalog didn't answer: the first line still opens the results page, which says why.
  if (debounced.length < PREVIEW_MIN_LENGTH || !search.data?.ok) return null;
  const titles = search.data.results.slice(0, PREVIEW_SIZE);
  if (titles.length === 0) return null;
  return (
    <CommandGroup heading={groupTitles[type]()}>
      {titles.map((title) => (
        <CommandItem
          key={title.externalId}
          id={`${type}:${title.externalId}`}
          textValue={title.title}
          onAction={() => onPick(title.externalId)}
        >
          <Cover src={title.coverUrl} type={type} className="w-7 shrink-0 rounded-sm" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{title.title}</span>
            {title.authors.length > 0 ? (
              <span className="truncate text-xs text-muted-foreground">
                {formatList(title.authors)}
              </span>
            ) : null}
          </span>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
