import * as v from "valibot";
import { describe, expect, it } from "vitest";

import {
  DEFAULT_DISCOVER_LAYOUT,
  DiscoverLayoutSchema,
  StoredDiscoverLayoutSchema,
  withNewBuiltInRows,
  reorderRows,
  sameLayout,
} from "./discover";

describe("Discover layout", () => {
  it("appends built-in rows a saved layout doesn't know, keeping its order and choices", () => {
    const saved = [
      { id: "trending_ebook", kind: "trending" as const, type: "ebook" as const, enabled: false },
      { id: "recently_added", kind: "recently_added" as const, enabled: true },
    ];
    const rows = withNewBuiltInRows(saved);
    expect(rows.slice(0, 2)).toEqual(saved);
    expect(rows.map((row) => row.id).toSorted()).toEqual(
      DEFAULT_DISCOVER_LAYOUT.map((row) => row.id).toSorted(),
    );
  });

  const manga = {
    id: "manga",
    kind: "filtered",
    enabled: true,
    title: "Manga",
    type: "ebook",
    filters: { sort: "popular", genres: ["manga"], language: "fr", hideOwned: true },
  };

  it("keeps a filtered row with its format's filters", () => {
    expect(v.parse(DiscoverLayoutSchema, [manga])).toEqual([manga]);
  });

  it("refuses a filtered row with a sort of the other format", () => {
    const row = { ...manga, type: "audiobook", filters: { sort: "popular" } };
    expect(v.safeParse(DiscoverLayoutSchema, [row]).success).toBe(false);
  });

  it("drops stored rows that no longer fit, such as old search rows, and keeps the rest", () => {
    const search = { id: "s", kind: "search", enabled: true, type: "ebook", query: "manga" };
    const trending = { id: "trending_ebook", kind: "trending", type: "ebook", enabled: true };
    expect(v.parse(StoredDiscoverLayoutSchema, [search, manga, trending])).toEqual([
      manga,
      trending,
    ]);
  });
});

const ids = (list: { id: string }[]) => list.map((row) => row.id).join("");

describe("reorderRows", () => {
  const rows = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

  it("moves a row before or after the row it was dropped by", () => {
    expect(ids(reorderRows(rows, new Set(["d"]), { key: "a", dropPosition: "before" }))).toBe(
      "dabc",
    );
    expect(ids(reorderRows(rows, new Set(["a"]), { key: "c", dropPosition: "after" }))).toBe(
      "bcad",
    );
    expect(ids(reorderRows(rows, new Set(["b"]), { key: "a", dropPosition: "after" }))).toBe(
      "abcd",
    );
  });

  it("moves nothing when a row is dropped by itself", () => {
    expect(ids(reorderRows(rows, new Set(["b"]), { key: "b", dropPosition: "before" }))).toBe(
      "abcd",
    );
  });
});

describe("sameLayout", () => {
  it("ignores key order and undefined values, as after a trip through the schema", () => {
    const saved = v.parse(DiscoverLayoutSchema, [...DEFAULT_DISCOVER_LAYOUT]);
    expect(sameLayout(DEFAULT_DISCOVER_LAYOUT, saved)).toBe(true);
    expect(
      sameLayout(
        [
          {
            id: "x",
            kind: "filtered",
            enabled: true,
            type: "ebook",
            title: "Mangas",
            filters: { sort: undefined, genres: ["manga"] },
          },
        ],
        [
          {
            filters: { genres: ["manga"] },
            title: "Mangas",
            type: "ebook",
            enabled: true,
            kind: "filtered",
            id: "x",
          },
        ],
      ),
    ).toBe(true);
  });

  it("sees a moved or switched-off row", () => {
    const [first, second, ...rest] = DEFAULT_DISCOVER_LAYOUT;
    if (!first || !second) throw new Error("layout too short");
    expect(sameLayout(DEFAULT_DISCOVER_LAYOUT, [second, first, ...rest])).toBe(false);
    expect(
      sameLayout(DEFAULT_DISCOVER_LAYOUT, [{ ...first, enabled: !first.enabled }, second, ...rest]),
    ).toBe(false);
  });
});
