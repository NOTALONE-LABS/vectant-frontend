import { describe, expect, it } from "vitest";
import { canConvert, formatMoney, money } from ".";

describe("formatMoney", () => {
  it("prefixes fiat with an unambiguous symbol", () => {
    expect(formatMoney(money("284930.42", "USD"), "en-GB")).toBe("US$284,930.42");
    expect(formatMoney(money("1204880", "HKD"), "en-GB")).toBe("HK$1,204,880.00");
    expect(formatMoney(money("0", "SGD"), "en-GB")).toBe("S$0.00");
  });
  it("puts the code after crypto amounts with asset precision", () => {
    expect(formatMoney(money("112.4", "ETH"), "en-GB")).toBe("112.4000 ETH");
    expect(formatMoney(money("1250", "APT"), "zh-CN")).toBe("1,250.00 APT");
  });
  it("uses a true minus sign and an optional plus", () => {
    expect(formatMoney(money("-120000", "USD"), "en-GB")).toBe("−US$120,000.00");
    expect(formatMoney(money("42000", "USD"), "en-GB", "always")).toBe("+US$42,000.00");
    expect(formatMoney(money("0", "USD"), "en-GB", "always")).toBe("US$0.00");
  });
  it("keeps precision beyond floating point", () => {
    expect(formatMoney(money("9007199254740993.10", "USD"), "en-GB")).toBe("US$9,007,199,254,740,993.10");
  });
});

describe("canConvert", () => {
  it("allows cash to cash, cash to stablecoin and crypto to crypto", () => {
    for (const [a, b] of [["USD", "HKD"], ["USD", "USDC"], ["USDC", "EUR"], ["ETH", "APT"], ["USDC", "ETH"], ["ETH", "USDC"]]) {
      expect(canConvert(a, b)).toEqual({ allowed: true });
    }
  });
  it("hides cash to volatile crypto and says to go through a stablecoin", () => {
    expect(canConvert("USD", "ETH")).toEqual({ allowed: false, hint: "viaStablecoin" });
    expect(canConvert("APT", "HKD")).toEqual({ allowed: false, hint: "viaStablecoin" });
  });
  it("never converts an asset to itself", () => {
    expect(canConvert("USD", "USD")).toEqual({ allowed: false });
  });
});
