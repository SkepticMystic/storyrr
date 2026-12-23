import { describe, expect, it } from "vitest";

import { authorNameKey, sameAuthorName } from "./authors";

describe("author names across catalogs", () => {
  it("ignores case, dots, spaces and accents", () => {
    expect(sameAuthorName("J. K. Rowling", "J.K. Rowling")).toBe(true);
    expect(sameAuthorName("Amélie Nothomb", "amelie nothomb")).toBe(true);
    expect(authorNameKey("Jean-Paul  Sartre")).toBe("jeanpaulsartre");
  });

  it("keeps different people apart", () => {
    expect(sameAuthorName("Stephen King", "Stephen R. King")).toBe(false);
    expect(sameAuthorName("", "")).toBe(false);
  });
});
