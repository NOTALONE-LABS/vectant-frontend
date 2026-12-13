import { describe, expect, it } from "vitest";
import { maskSensitive } from "./mask";

describe("maskSensitive", () => {
  it("masks a grouped card number and keeps the last four digits", () => {
    expect(maskSensitive("my card 4111 1111 1111 7716 was declined")).toEqual({ text: "my card •••• 7716 was declined", masked: true });
  });

  it("masks card numbers written with dashes or no spaces", () => {
    expect(maskSensitive("4111-1111-1111-4821").text).toBe("•••• 4821");
    expect(maskSensitive("4111111111112250").text).toBe("•••• 2250");
  });

  it("masks account numbers and IBANs", () => {
    expect(maskSensitive("account 12345678901").text).toBe("account •••• 8901");
    expect(maskSensitive("IBAN DE89 3704 0044 0532 0130 00").text).toBe("IBAN DE•• •••• 3000");
  });

  it("leaves amounts, references and short numbers alone", () => {
    const text = "I sent €4,200.00 on 12/11, reference NW-4471, card ending 0937";
    expect(maskSensitive(text)).toEqual({ text, masked: false });
    expect(maskSensitive("US$1250000.00").masked).toBe(false);
  });
});
