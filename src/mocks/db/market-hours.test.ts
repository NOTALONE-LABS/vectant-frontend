import { describe, expect, it } from "vitest";
import { isOpen, lastOpen, nextOpen } from "./market-hours";

const ny = (iso: string) => Date.parse(iso);

describe("market hours", () => {
  it("opens US stocks 9:30 to 16:00 New York time on weekdays", () => {
    // Monday 14 Dec 2026, winter time (UTC−5).
    expect(isOpen("stocks", ny("2026-12-14T14:29:00Z"))).toBe(false);
    expect(isOpen("stocks", ny("2026-12-14T14:31:00Z"))).toBe(true);
    expect(isOpen("stocks", ny("2026-12-14T21:01:00Z"))).toBe(false);
    // Saturday.
    expect(isOpen("stocks", ny("2026-12-12T16:00:00Z"))).toBe(false);
  });

  it("follows daylight saving time", () => {
    // Monday 13 Jul 2026, summer time (UTC−4): 9:30 is 13:30 UTC.
    expect(isOpen("stocks", ny("2026-07-13T13:31:00Z"))).toBe(true);
    expect(isOpen("stocks", ny("2026-07-13T13:29:00Z"))).toBe(false);
  });

  it("keeps commodities open overnight except the daily break and weekend", () => {
    expect(isOpen("commodities", ny("2026-12-15T03:00:00Z"))).toBe(true);
    expect(isOpen("commodities", ny("2026-12-14T22:30:00Z"))).toBe(false);
    expect(isOpen("commodities", ny("2026-12-12T12:00:00Z"))).toBe(false);
    expect(isOpen("always", ny("2026-12-12T12:00:00Z"))).toBe(true);
  });
});

describe("open and close times", () => {
  it("finds the next open and the last open moment", () => {
    // Saturday 12 Dec 2026, 12:00 New York: stocks reopen Monday 9:30 (14:30 UTC).
    const sat = Date.parse("2026-12-12T17:00:00Z");
    expect(new Date(nextOpen("stocks", sat)).toISOString()).toBe("2026-12-14T14:30:00.000Z");
    // The last open moment is just before Friday's 16:00 close (21:00 UTC).
    const last = lastOpen("stocks", sat);
    expect(isOpen("stocks", last)).toBe(true);
    expect(last).toBeLessThan(Date.parse("2026-12-11T21:00:00Z"));
    expect(last).toBeGreaterThan(Date.parse("2026-12-11T20:54:00Z"));
  });
});
