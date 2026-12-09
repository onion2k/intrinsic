import { describe, expect, it } from "vitest";
import { formatAddress, parseAddress } from "../../src/timeline/address";

const ids = ["arrival", "lattice", "turn"];

describe("address", () => {
  it("finds a chapter by hash, with or without the #", () => {
    expect(parseAddress("#turn", ids)).toBe(2);
    expect(parseAddress("lattice", ids)).toBe(1);
    expect(parseAddress("#arrival", ids)).toBe(0);
  });

  it("refuses empty, unknown and odd input", () => {
    for (const h of ["", "#", "#nope", "turn ", "#turn/extra", "#__proto__", "#constructor", "##turn", "%", "#%E0%A4%A"]) {
      expect(parseAddress(h, ids)).toBeNull();
    }
  });

  it("decodes percent escapes once, and no further", () => {
    expect(parseAddress("#tur%6E", ids)).toBe(2);
    expect(parseAddress("#tur%256E", ids)).toBeNull();
  });

  it("formats an id as a hash", () => {
    expect(formatAddress("turn")).toBe("#turn");
  });
});
