import { describe, expect, it } from "vitest";
import { normalizeLyPhone, operatorOf } from "../lib/payments/phone";

describe("Libyan phone numbers", () => {
  it.each([
    ["0912345678", "218912345678"],
    ["091 234 5678", "218912345678"],
    ["+218 94 123 4567", "218941234567"],
    ["00218921234567", "218921234567"],
    ["٠٩٥١٢٣٤٥٦٧", "218951234567"],
  ])("normalizes %s", (input, out) => expect(normalizeLyPhone(input)).toBe(out));

  it.each(["0212345678", "09123", "0961234567", "abc", ""])("rejects %s", (input) => expect(normalizeLyPhone(input)).toBeNull());

  it("knows the operator from the prefix", () => {
    expect(operatorOf("218912345678")).toBe("libyana");
    expect(operatorOf("218941234567")).toBe("libyana");
    expect(operatorOf("218921234567")).toBe("almadar");
    expect(operatorOf("218951234567")).toBe("almadar");
  });
});
