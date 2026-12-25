import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth/redirect";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/f/abc")).toBe("/f/abc");
    expect(safeNext("/join/abcd")).toBe("/join/abcd");
  });

  it("rejects off-site redirects", () => {
    expect(safeNext("https://example.com")).toBeNull();
    expect(safeNext("//example.com")).toBeNull();
    expect(safeNext("/\\example")).toBeNull();
  });
});
