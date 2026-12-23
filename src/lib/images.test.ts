import { describe, expect, it } from "vitest";

import { sizedCoverUrl } from "./images";

describe("sizedCoverUrl", () => {
  it("asks Hardcover's image service for the width", () => {
    const src = "https://assets.hardcover.app/editions/1/cover image.jpg";
    expect(sizedCoverUrl(src, 400)).toBe(
      `https://img.hardcover.app/enlarge?url=${encodeURIComponent(src)}&width=400&type=webp`,
    );
  });

  it("rewrites the size in an Amazon file name", () => {
    expect(sizedCoverUrl("https://m.media-amazon.com/images/I/51abc._SL500_.jpg", 400)).toBe(
      "https://m.media-amazon.com/images/I/51abc._SL400_.jpg",
    );
  });

  it("leaves an Amazon cover without a size as it is", () => {
    const src = "https://m.media-amazon.com/images/I/51abc.jpg";
    expect(sizedCoverUrl(src)).toBe(src);
  });

  it("leaves other hosts and non-URLs as they are", () => {
    expect(sizedCoverUrl("https://example.org/cover.jpg")).toBe("https://example.org/cover.jpg");
    expect(sizedCoverUrl("/local/cover.jpg")).toBe("/local/cover.jpg");
  });
});
