import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "./csv";

describe("csv", () => {
  it("quotes cells with commas, quotes and line breaks", () => {
    expect(toCsv([["a,b", 'say "hi"', "x\ny"]])).toBe('"a,b","say ""hi""","x\ny"');
  });

  it("neutralises formula-like cells but keeps negative numbers", () => {
    expect(toCsv([["=SUM(A1)", "-12.50", "@cmd"]])).toBe("'=SUM(A1),-12.50,'@cmd");
  });

  it("parses quoted cells and both line endings", () => {
    expect(parseCsv('name,amount\r\n"Chen, Wei",100\n"Say ""hi""",2\n')).toEqual([
      ["name", "amount"],
      ["Chen, Wei", "100"],
      ['Say "hi"', "2"],
    ]);
  });

  it("drops blank lines and a byte-order mark", () => {
    expect(parseCsv("﻿a,b\n\n,\nc,d")).toEqual([["a", "b"], ["c", "d"]]);
  });

  it("round-trips", () => {
    const rows = [["Lumen, Ltd", "12,400.00", 'PO "7"']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});
