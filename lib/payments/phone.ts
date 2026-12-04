/** Libyan mobile numbers: Libyana 091/094, Al-Madar 092/095. */
const PREFIX: Record<"libyana" | "almadar", string[]> = { libyana: ["91", "94"], almadar: ["92", "95"] };

/** Normalizes "091 234 5678", "+218912345678", "00218 91..." to "218912345678"; null if not a Libyan mobile. */
export function normalizeLyPhone(input: string): string | null {
  let d = input.replace(/[\s\-()]/g, "").replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("218")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return /^9[1-5]\d{7}$/.test(d) ? "218" + d : null;
}

export function operatorOf(normalized: string): "libyana" | "almadar" | null {
  const p = normalized.slice(3, 5);
  if (PREFIX.libyana.includes(p)) return "libyana";
  if (PREFIX.almadar.includes(p)) return "almadar";
  return null;
}
