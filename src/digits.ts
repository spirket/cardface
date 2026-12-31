// The first digit of every numbering system that a card can be written in.
const zeros = {
  latn: 0x30,
  arab: 0x660,
  arabext: 0x6f0,
  deva: 0x966,
  beng: 0x9e6,
  guru: 0xa66,
  gujr: 0xae6,
  orya: 0xb66,
  tamldec: 0xbe6,
  telu: 0xc66,
  knda: 0xce6,
  mlym: 0xd66,
  thai: 0xe50,
  laoo: 0xed0,
  tibt: 0xf20,
  mymr: 0x1040,
  khmr: 0x17e0,
  fullwide: 0xff10,
} as const;

/** A Unicode numbering system, by the name that `Intl` uses for it. */
export type Digits = keyof typeof zeros;

const starts = Object.values(zeros);

/** Turns the digits of any script into 0-9 and leaves the rest as it is. */
export function toLatin(text: string): string {
  return text.replace(/\p{Nd}/gu, (char) => {
    const code = char.codePointAt(0)!;
    const zero = starts.find((start) => code >= start && code < start + 10);
    return zero === undefined ? char : String(code - zero);
  });
}

/** Writes 0-9 in another script: `inDigits("4111", "arabext")` is "۴۱۱۱". */
export function inDigits(text: string, digits: Digits): string {
  const zero = zeros[digits] ?? zeros.latn;
  return zero === zeros.latn ? text : text.replace(/[0-9]/g, (d) => String.fromCharCode(zero + +d));
}

/** The letters and digits of an IBAN: "ir06 2960-0000 …" is "IR0629600000…". `*` is a hidden place. */
export function cleanIban(value: string | null | undefined): string {
  return toLatin(value ?? "")
    .toUpperCase()
    .replace(/[•●∗#]/g, "*")
    .replace(/[^0-9A-Z*]/g, "")
    .replace(/^(IBAN|SHEBA)/, "")
    .slice(0, 34);
}

/**
 * Only the digits and the hidden places of a card number: "4111-11**_**** 1234" is "411111******1234".
 * Spaces, dashes, underscores, dots, slashes and invisible characters between the digits don't matter.
 */
export function cleanNumber(value: string | number | null | undefined): string {
  // An "x" hides a digit, but not in a word such as "Amex".
  const text = toLatin(String(value ?? ""))
    .replace(/\u0640/g, "")
    .replace(/(?<!\p{L})[xX×]+(?!\p{L})/gu, (run) => "*".repeat(run.length));
  // In "Visa 4111 1111 1111 1111 exp 12/29", the number is the part with the most digits.
  const parts = text.split(/[\p{L}]+/u).map((part) => {
    // Runs such as "5355 22.. .... 1234" hide digits only when they fill the number up to its last four.
    const digits = part.replace(/\D/g, "").length;
    const runs =
      part
        .replace(/[*•●∗#]/g, "")
        .match(/[._-]{2,}/g)
        ?.join("").length ?? 0;
    const hidden = digits < 12 && digits + runs > 12 && digits + runs < 20 && /(?<!\d)\d{4}\D*$/.test(part);
    return part
      .replace(/[._-]{2,}/g, (run) => (hidden ? "*".repeat(run.length) : ""))
      .replace(/[•●∗#]/g, "*")
      .replace(/[^0-9*]/g, "");
  });
  return parts.reduce((best, part) => (part.length > best.length ? part : best), "").slice(0, 19);
}
