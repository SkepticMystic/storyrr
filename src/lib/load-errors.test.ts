import { describe, expect, it } from "vitest";

import { m } from "#/paraglide/messages.js";

import { loadErrorMessage } from "./load-errors";

describe("loadErrorMessage", () => {
  it("blames the network for a request that never left", () => {
    for (const text of [
      "Failed to fetch",
      "Load failed",
      "NetworkError when attempting to fetch resource.",
    ])
      expect(loadErrorMessage(new TypeError(text), true)).toBe(m.error_network());
    expect(loadErrorMessage(new TypeError("x is not a function"), false)).toBe(m.error_network());
  });

  it("does not blame it for a bug", () => {
    expect(loadErrorMessage(new TypeError("x is not a function"), true)).toBe(m.error_generic());
  });

  it("passes a server's message through", () => {
    expect(loadErrorMessage(new Error("Quota reached"), true)).toBe("Quota reached");
    expect(loadErrorMessage("nope", true)).toBe(m.error_generic());
  });
});
