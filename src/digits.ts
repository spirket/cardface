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

/** Only the digits and the hidden places of a card number: "4111 11** ****" is "411111******". */
export function cleanNumber(value: string | number | null | undefined): string {
  return toLatin(String(value ?? ""))
    .replace(/[*•●∗×xX#]/g, "*")
    .replace(/[^0-9*]/g, "")
    .slice(0, 19);
}
