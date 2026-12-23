import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  GripVerticalIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "#/components/icons";
import { useState } from "react";
import {
  DropIndicator,
  GridList,
  GridListItem,
  useDragAndDrop,
  type DropTarget,
} from "react-aria-components";
import { toast } from "sonner";
import * as v from "valibot";

import { FormError } from "#/components/form/form-error";
import { ExploreFilterFields, SortSelect, type Explore } from "#/components/media/explore-filters";
import { SelectField } from "#/components/form/select-field";
import { TextField } from "#/components/form/text-field";
import { Button } from "#/components/ui/button";
import { FieldGroup } from "#/components/ui/field";
import { Spinner } from "#/components/ui/spinner";
import { Switch } from "#/components/ui/switch";
import { saveDiscoverLayout } from "#/functions/media.functions";
import {
  NewFilteredRowSchema,
  RowTitleSchema,
  reorderRows,
  sameLayout,
  type DiscoverRow,
  type FilteredDiscoverRow,
} from "#/lib/discover";
import {
  AUDIOBOOK_SORTS,
  BOOK_SORTS,
  audiobookFilterCount,
  bookFilterCount,
  sortLabels,
  type AudiobookFilters,
  type BookFilters,
} from "#/lib/explore";
import { SEARCHABLE_TYPES, type SearchableType } from "#/lib/media-types";
import { discoverLayoutQuery } from "#/lib/queries/media";
import { m } from "#/paraglide/messages.js";

import { SettingsSection } from "./settings-section";

const typeLabels: Record<SearchableType, () => string> = {
  audiobook: m.settings_chaptarr_audiobooks,
  ebook: m.settings_chaptarr_ebooks,
};

function rowLabel(row: DiscoverRow): string {
  switch (row.kind) {
    case "recently_added":
      return m.discover_recently_added();
    case "recent_requests":
      return m.discover_recent_requests();
    case "trending":
      return row.type === "ebook" ? m.discover_trending_books() : m.discover_trending_audiobooks();
    case "genres":
      return row.type === "ebook" ? m.discover_genres_books() : m.discover_genres_audiobooks();
    case "upcoming":
      return m.discover_upcoming_books();
    case "filtered":
      return row.title;
    default:
      return "";
  }
}

/** "eBooks · Most read · Filters (2)", under a filtered row's title. */
function filteredSummary(row: FilteredDiscoverRow): string {
  const sort =
    row.type === "audiobook"
      ? (row.filters.sort ?? AUDIOBOOK_SORTS[0])
      : (row.filters.sort ?? BOOK_SORTS[0]);
  const count =
    row.type === "audiobook" ? audiobookFilterCount(row.filters) : bookFilterCount(row.filters);
  return m.discover_row_filtered({
    format: typeLabels[row.type](),
    sort: sortLabels[sort](),
    filters: m.explore_filters_active({ count }),
  });
}

const NO_AUDIOBOOK_FILTERS: AudiobookFilters = {};
const NO_BOOK_FILTERS: BookFilters = {};

/** Settings → General → Discover: which rows show, in which order, and filtered rows. */
export function DiscoverEditor() {
  const { data } = useSuspenseQuery(discoverLayoutQuery());
  const [rows, setRows] = useState<DiscoverRow[]>(data);
  const queryClient = useQueryClient();
  const saveFn = useServerFn(saveDiscoverLayout);
  const save = useMutation({
    mutationFn: (next: DiscoverRow[] | null) => saveFn({ data: { rows: next } }),
    onSuccess: async () => {
      toast.success(m.action_saved());
      await queryClient.invalidateQueries({ queryKey: discoverLayoutQuery().queryKey });
      // What the server kept is the new starting point (its copy went through the schema:
      // other key order, defaults filled in), or "unsaved changes" would never clear.
      setRows((await queryClient.fetchQuery(discoverLayoutQuery())) ?? []);
    },
  });
  // One mutation for both buttons: the spinner goes on the one that was pressed.
  const resetting = save.isPending && save.variables === null;
  const saving = save.isPending && !resetting;
  const dirty = !sameLayout(rows, data);
  const move = (index: number, by: -1 | 1) => {
    const next = [...rows];
    const [row] = next.splice(index, 1);
    if (row) next.splice(index + by, 0, row);
    setRows(next);
  };
  // Dragging by the handle (pointer, touch, or the keyboard: Enter on the handle, arrows,
  // Enter); the arrow buttons stay for a one-step move.
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) =>
      rows.filter((row) => keys.has(row.id)).map((row) => ({ "text/plain": rowLabel(row) })),
    onReorder: (event) => setRows(reorderRows(rows, event.keys, event.target)),
    renderDropIndicator: (target: DropTarget) => (
      <DropIndicator
        target={target}
        className="h-0.5 rounded-full bg-primary opacity-0 data-drop-target:opacity-100"
      />
    ),
  });
  const form = useForm({
    defaultValues: {
      type: "ebook",
      title: "",
      // One set per format, so switching the format back keeps what was chosen.
      audiobookFilters: NO_AUDIOBOOK_FILTERS,
      bookFilters: NO_BOOK_FILTERS,
    },
    onSubmit: ({ value, formApi }) => {
      const parsed = v.safeParse(NewFilteredRowSchema, {
        type: value.type,
        title: value.title,
        filters: value.type === "audiobook" ? value.audiobookFilters : value.bookFilters,
      });
      if (!parsed.success) return;
      setRows([
        ...rows,
        { id: crypto.randomUUID(), kind: "filtered", enabled: true, ...parsed.output },
      ]);
      formApi.reset();
    },
  });

  return (
    <SettingsSection
      title={m.discover_editor_title()}
      description={m.discover_editor_description()}
    >
      <FormError message={save.error ? save.error.message || m.error_generic() : null} />
      <GridList
        aria-label={m.discover_editor_title()}
        dragAndDropHooks={dragAndDropHooks}
        className="flex max-w-2xl flex-col rounded-xl border bg-card"
      >
        {rows.map((row, index) => (
          <GridListItem
            key={row.id}
            id={row.id}
            textValue={rowLabel(row)}
            className="flex items-center gap-3 border-b py-2 pr-4 pl-2 outline-none last:border-b-0 data-dragging:opacity-50 data-focus-visible:bg-muted/60"
          >
            <Button
              slot="drag"
              variant="ghost"
              size="icon-sm"
              className="cursor-grab touch-none text-muted-foreground"
            >
              <GripVerticalIcon />
            </Button>
            <Switch
              aria-label={rowLabel(row)}
              isSelected={row.enabled}
              onChange={(enabled) =>
                setRows(rows.map((r) => (r.id === row.id ? { ...r, enabled } : r)))
              }
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{rowLabel(row)}</span>
              {row.kind === "filtered" ? (
                <span className="truncate text-xs text-muted-foreground">
                  {filteredSummary(row)}
                </span>
              ) : null}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={m.discover_row_up()}
              isDisabled={index === 0}
              onPress={() => move(index, -1)}
            >
              <ArrowUpIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={m.discover_row_down()}
              isDisabled={index === rows.length - 1}
              onPress={() => move(index, 1)}
            >
              <ArrowDownIcon />
            </Button>
            {row.kind === "filtered" ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={m.action_delete()}
                onPress={() => setRows(rows.filter((r) => r.id !== row.id))}
              >
                <Trash2Icon />
              </Button>
            ) : (
              <span className="size-8" aria-hidden />
            )}
          </GridListItem>
        ))}
      </GridList>
      {/* Right under the list: below the "add a row" form, Save was out of sight and
          a moved row looked like it had no effect. */}
      <div className="flex flex-wrap items-center gap-2">
        <Button isDisabled={save.isPending || !dirty} onPress={() => save.mutate(rows)}>
          {saving ? <Spinner data-icon="inline-start" /> : null}
          {m.action_save()}
        </Button>
        <Button variant="ghost" isDisabled={save.isPending} onPress={() => save.mutate(null)}>
          {resetting ? (
            <Spinner data-icon="inline-start" idle={<RotateCcwIcon data-icon="inline-start" />} />
          ) : (
            <RotateCcwIcon data-icon="inline-start" />
          )}
          {m.discover_reset()}
        </Button>
        {dirty ? (
          <output className="text-sm text-muted-foreground">{m.settings_unsaved()}</output>
        ) : null}
      </div>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
        className="flex max-w-2xl flex-col gap-4 rounded-xl border border-dashed p-4"
      >
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">{m.discover_add_row()}</h3>
          <p className="text-sm text-muted-foreground">{m.discover_add_row_description()}</p>
        </div>
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <form.Field name="type">
            {(field) => (
              <SelectField
                label={m.requests_format_label()}
                options={SEARCHABLE_TYPES.map((t) => ({ id: t, label: typeLabels[t]() }))}
                value={field.state.value}
                onChange={(value) => {
                  const type = SEARCHABLE_TYPES.find((t) => t === value);
                  if (type) field.handleChange(type);
                }}
              />
            )}
          </form.Field>
          <form.Field name="title" validators={{ onSubmit: RowTitleSchema }}>
            {(field) => (
              <TextField
                label={m.discover_row_title()}
                placeholder={m.discover_row_title_placeholder()}
                name={field.name}
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
        </FieldGroup>
        <form.Subscribe selector={(state) => state.values.type}>
          {(type) =>
            type === "audiobook" ? (
              <form.Field name="audiobookFilters">
                {(field) => (
                  <RowFilters
                    type="audiobook"
                    filters={field.state.value}
                    onChange={field.handleChange}
                  />
                )}
              </form.Field>
            ) : (
              <form.Field name="bookFilters">
                {(field) => (
                  <RowFilters
                    type="ebook"
                    filters={field.state.value}
                    onChange={field.handleChange}
                  />
                )}
              </form.Field>
            )
          }
        </form.Subscribe>
        <Button type="submit" variant="outline" className="self-start">
          <PlusIcon data-icon="inline-start" />
          {m.discover_add_row()}
        </Button>
      </form>
    </SettingsSection>
  );
}

/** The Books / Audiobooks sort and filters, as on those pages. */
function RowFilters(explore: Explore) {
  return (
    <div className="flex max-w-md flex-col gap-6">
      <SortSelect {...explore} label />
      <ExploreFilterFields {...explore} />
    </div>
  );
}
