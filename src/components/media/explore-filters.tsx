import { useQuery } from "@tanstack/react-query";
import { ArrowDownWideNarrowIcon } from "#/components/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Key } from "react-aria-components";

import { SwitchField } from "#/components/form/switch-field";
import {
  Combobox,
  ComboboxChip,
  ComboboxChipList,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from "#/components/ui/combobox";
import { Field, FieldGroup, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { Slider } from "#/components/ui/slider";
import { useDebouncedValue } from "#/hooks/use-debounced-value";
import {
  AUDIOBOOK_SORTS,
  BOOK_SORTS,
  EXPLORE_LANGUAGES,
  PAGES_RANGE,
  YEAR_RANGE,
  sortLabels,
  type AudiobookFilters,
  type AudiobookSort,
  type BookFilters,
  type BookSort,
} from "#/lib/explore";
import { formatNumber } from "#/lib/format";
import { languageName } from "#/lib/languages";
import { genreOptionsQuery } from "#/lib/queries/media";
import { m } from "#/paraglide/messages.js";

/** The Books / Audiobooks sort and filters, shared by those pages and Discover's filtered rows. */
export type Explore =
  | { type: "audiobook"; filters: AudiobookFilters; onChange: (f: AudiobookFilters) => void }
  | { type: "ebook"; filters: BookFilters; onChange: (f: BookFilters) => void };

/** The sort menu; `label` shows a visible label above it (Settings), else it's only for screen readers. */
export function SortSelect({ label, ...explore }: Explore & { label?: boolean }) {
  const sorts: readonly (AudiobookSort | BookSort)[] =
    explore.type === "audiobook" ? AUDIOBOOK_SORTS : BOOK_SORTS;
  const value = explore.filters.sort ?? sorts[0];
  return (
    <Select
      aria-label={label ? undefined : m.explore_sort()}
      value={value}
      onChange={(key) => {
        if (explore.type === "audiobook") {
          const sort = AUDIOBOOK_SORTS.find((s) => s === key);
          if (sort) explore.onChange({ ...explore.filters, sort });
        } else {
          const sort = BOOK_SORTS.find((s) => s === key);
          if (sort) explore.onChange({ ...explore.filters, sort });
        }
      }}
      className={label ? "flex flex-col gap-2" : undefined}
    >
      {label ? <Label className="leading-snug">{m.explore_sort()}</Label> : null}
      <SelectTrigger className="min-w-56">
        <ArrowDownWideNarrowIcon />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {sorts.map((sort) => (
            <SelectItem key={sort} id={sort}>
              {sortLabels[sort]()}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** The Filters panel's fields: the catalog's filters, then Storyrr's own switches. */
export function ExploreFilterFields(explore: Explore) {
  return (
    <>
      {explore.type === "audiobook" ? (
        <AudiobookFilterFields filters={explore.filters} onChange={explore.onChange} />
      ) : (
        <BookFilterFields filters={explore.filters} onChange={explore.onChange} />
      )}
      <StatusSwitches {...explore} />
    </>
  );
}

/** How long a switch takes to slide (its transition, plus a frame). */
const SWITCH_SETTLE_MS = 220;

const STATUS_FILTERS = ["hideOwned", "acceptedOnly"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

/**
 * The two status switches. A switch answers at once from its own state and the filter is
 * applied once it has slid: applying it redraws the whole grid, which React does in one
 * blocking pass (140 to 430 ms for 200 cards in development), and the switch used to
 * stand still for that long, then jump.
 */
function StatusSwitches(explore: Explore) {
  const { filters } = explore;
  const [pending, setPending] = useState<Partial<Record<StatusFilter, boolean>>>({});
  // The URL caught up with a switch: that change is done. One it hasn't caught up with
  // stays pending (another filter changed meanwhile) and is applied on top.
  const [applied, setApplied] = useState(filters);
  if (applied !== filters) {
    setApplied(filters);
    setPending(
      Object.fromEntries(
        STATUS_FILTERS.flatMap((name) =>
          pending[name] !== undefined && pending[name] !== (filters[name] ?? false)
            ? [[name, pending[name]]]
            : [],
        ),
      ),
    );
  }
  const latest = useRef({ explore, pending });
  useEffect(() => {
    latest.current = { explore, pending };
  });
  const apply = () => {
    const { explore: now, pending: waiting } = latest.current;
    if (Object.keys(waiting).length === 0) return;
    const next = {
      hideOwned: (waiting.hideOwned ?? now.filters.hideOwned) || undefined,
      acceptedOnly: (waiting.acceptedOnly ?? now.filters.acceptedOnly) || undefined,
    };
    if (now.type === "audiobook") now.onChange({ ...now.filters, ...next });
    else now.onChange({ ...now.filters, ...next });
  };
  const applyRef = useRef(apply);
  useEffect(() => {
    applyRef.current = apply;
  });
  useEffect(() => {
    if (Object.keys(pending).length === 0) return undefined;
    const timer = setTimeout(() => applyRef.current(), SWITCH_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [pending]);
  // The panel closed before a switch had slid: its change still counts.
  useEffect(() => () => applyRef.current(), []);
  const field = (name: StatusFilter, label: string) => (
    <SwitchField
      label={label}
      isSelected={pending[name] ?? filters[name] ?? false}
      onChange={(value) => setPending({ ...pending, [name]: value })}
    />
  );
  return (
    <FieldGroup>
      {field("hideOwned", m.browse_hide_owned())}
      {field("acceptedOnly", m.browse_accepted_only())}
    </FieldGroup>
  );
}

/** A labelled block of the Filters panel. */
function FilterBlock({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-heading font-medium">{label}</span>
      {children}
    </div>
  );
}

/** A text filter applied after typing stops (one catalog call, not one per key). */
function TextFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}) {
  const [input, setInput] = useState(value ?? "");
  // Follow outside changes (Reset, back button), adjusting state while rendering.
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    if (input.trim() !== (value ?? "")) setInput(value ?? "");
  }
  const debounced = useDebouncedValue(input.trim(), 500);
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });
  // Apply what was typed, once typing stops.
  useEffect(() => {
    if (debounced !== (latest.current.value ?? "")) latest.current.onChange(debounced || undefined);
  }, [debounced]);
  return (
    <Field>
      <FieldLabel className="font-heading">{label}</FieldLabel>
      <Input aria-label={label} value={input} onChange={(event) => setInput(event.target.value)} />
    </Field>
  );
}

function AudiobookFilterFields({
  filters,
  onChange,
}: {
  filters: AudiobookFilters;
  onChange: (f: AudiobookFilters) => void;
}) {
  const genres = useQuery(genreOptionsQuery("audiobook"));
  return (
    <>
      {/* Audible lists hundreds of genres: typing narrows them. */}
      <Combobox
        defaultItems={genres.data ?? []}
        value={filters.genre ?? null}
        onChange={(key: Key | null) =>
          onChange({ ...filters, genre: key === null ? undefined : String(key) })
        }
        menuTrigger="focus"
        allowsEmptyCollection
        className="flex w-full flex-col gap-2"
      >
        <Label className="font-heading">{m.explore_genre()}</Label>
        <ComboboxInput placeholder={m.explore_genre_any()} showClear className="w-full" />
        <ComboboxContent>
          <GenreList />
        </ComboboxContent>
      </Combobox>
      <TextFilter
        label={m.explore_author()}
        value={filters.author}
        onChange={(author) => onChange({ ...filters, author })}
      />
      <TextFilter
        label={m.explore_narrator()}
        value={filters.narrator}
        onChange={(narrator) => onChange({ ...filters, narrator })}
      />
      <TextFilter
        label={m.explore_publisher()}
        value={filters.publisher}
        onChange={(publisher) => onChange({ ...filters, publisher })}
      />
    </>
  );
}

type Genre = { id: string; name: string };

/** The genres matching what was typed, in a genre combobox. */
function GenreList() {
  return (
    <ComboboxList<Genre>
      renderEmptyState={() => <ComboboxEmpty>{m.explore_genre_none()}</ComboboxEmpty>}
    >
      {(genre) => <ComboboxItem id={genre.id}>{genre.name}</ComboboxItem>}
    </ComboboxList>
  );
}

/** A range slider whose ends mean "no limit" (stored as undefined). */
function RangeFilter({
  label,
  bounds,
  value,
  step = 1,
  format,
  onChange,
}: {
  label: string;
  bounds: readonly [number, number];
  value: [number | undefined, number | undefined];
  step?: number;
  format: (low: number, high: number) => string;
  onChange: (value: [number | undefined, number | undefined]) => void;
}) {
  const low = value[0] ?? bounds[0];
  const high = value[1] ?? bounds[1];
  const [draft, setDraft] = useState<[number, number]>([low, high]);
  // Follow outside changes (Reset, back button), adjusting state while rendering.
  const [shown, setShown] = useState(`${low}-${high}`);
  if (shown !== `${low}-${high}`) {
    setShown(`${low}-${high}`);
    setDraft([low, high]);
  }
  return (
    <FilterBlock label={label}>
      <Slider
        aria-label={label}
        minValue={bounds[0]}
        maxValue={bounds[1]}
        step={step}
        value={draft}
        onChange={(next) => setDraft([next[0] ?? bounds[0], next[1] ?? bounds[1]])}
        onChangeEnd={(next) => {
          const from = next[0] ?? bounds[0];
          const to = next[1] ?? bounds[1];
          onChange([from > bounds[0] ? from : undefined, to < bounds[1] ? to : undefined]);
        }}
      />
      <p className="text-center text-xs text-muted-foreground">{format(draft[0], draft[1])}</p>
    </FilterBlock>
  );
}

function BookFilterFields({
  filters,
  onChange,
}: {
  filters: BookFilters;
  onChange: (f: BookFilters) => void;
}) {
  const genres = useQuery(genreOptionsQuery("ebook"));
  const genresAnchor = useComboboxAnchor();
  const [rating, setRating] = useState(filters.ratingMin ?? 0);
  const [shownRating, setShownRating] = useState(filters.ratingMin);
  if (shownRating !== filters.ratingMin) {
    setShownRating(filters.ratingMin);
    setRating(filters.ratingMin ?? 0);
  }
  return (
    <>
      <Combobox
        selectionMode="multiple"
        defaultItems={genres.data ?? []}
        value={filters.genres ?? []}
        onChange={(keys: Key[]) =>
          onChange({ ...filters, genres: keys.length > 0 ? keys.map(String) : undefined })
        }
        menuTrigger="focus"
        allowsEmptyCollection
        className="flex w-full flex-col gap-2"
      >
        <Label className="font-heading">{m.explore_genres()}</Label>
        <ComboboxChips ref={genresAnchor}>
          <ComboboxChipList<Genre> aria-label={m.explore_genres()}>
            {(genre) => (
              <ComboboxChip id={genre.id} textValue={genre.name}>
                {genre.name}
              </ComboboxChip>
            )}
          </ComboboxChipList>
          <ComboboxChipsInput
            placeholder={filters.genres?.length ? undefined : m.explore_genres_placeholder()}
          />
        </ComboboxChips>
        <ComboboxContent anchor={genresAnchor}>
          <GenreList />
        </ComboboxContent>
      </Combobox>
      <Select
        value={filters.language ?? "any"}
        onChange={(key: Key | null) => {
          const language = EXPLORE_LANGUAGES.find((code) => code === key);
          onChange({ ...filters, language });
        }}
        className="flex w-full flex-col gap-2"
      >
        <Label className="font-heading">{m.explore_language()}</Label>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem id="any">{m.explore_language_any()}</SelectItem>
            {EXPLORE_LANGUAGES.map((code) => (
              <SelectItem key={code} id={code}>
                {languageName(code)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <RangeFilter
        label={m.explore_release_year()}
        bounds={YEAR_RANGE}
        value={[filters.yearFrom, filters.yearTo]}
        format={(low, high) => m.explore_year_range({ from: String(low), to: String(high) })}
        onChange={([yearFrom, yearTo]) => onChange({ ...filters, yearFrom, yearTo })}
      />
      <RangeFilter
        label={m.explore_pages()}
        bounds={PAGES_RANGE}
        step={50}
        value={[filters.pagesMin, filters.pagesMax]}
        format={(low, high) =>
          m.explore_pages_range({ from: formatNumber(low), to: formatNumber(high) })
        }
        onChange={([pagesMin, pagesMax]) => onChange({ ...filters, pagesMin, pagesMax })}
      />
      <FilterBlock label={m.explore_rating()}>
        <Slider
          aria-label={m.explore_rating()}
          minValue={0}
          maxValue={5}
          step={0.5}
          value={rating}
          onChange={setRating}
          onChangeEnd={(value) =>
            onChange({ ...filters, ratingMin: value > 0 ? value : undefined })
          }
        />
        <p className="text-center text-xs text-muted-foreground">
          {rating > 0
            ? m.explore_rating_min({ rating: formatNumber(rating) })
            : m.explore_rating_any()}
        </p>
      </FilterBlock>
    </>
  );
}
