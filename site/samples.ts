import { detect } from "../dist/index.js";

// Numbers for the demo: real first digits, a made-up rest, and a wrong check digit, so that
// none of them can be anyone's card.
export const complete = (start: string, length = 16) => {
  const body = (start + "204815162342108").slice(0, length - 1);
  for (let digit = 0; digit < 10; digit++) if (!detect(body + digit).valid) return body + digit;
  return body + "0";
};

export const samples: [name: string, start: string, length?: number][] = [
  // First digits without a bank, so that the card is the one of the network.
  ["Visa", "400000"],
  ["Mastercard", "512022"],
  ["American Express", "378282", 15],
  ["Monzo", "535522"],
  ["Chase", "414720"],
  ["Nubank", "516220"],
  ["SBI", "607431"],
  ["بانک ملی", "603799"],
  ["ICBC", "622202"],
  ["GTBank", "539983"],
  ["楽天", "525023"],
];

/** The card that the home page opens with. */
export const createSample = (lang: "en" | "fa") => ({
  number: detect(complete(lang === "fa" ? "603799" : "535522")).formatted,
  expiry: lang === "fa" ? "1408/06" : "12/29",
  cvc: "123",
  iban: lang === "fa" ? "IR00 0170 0000 0000 1234 5678 90" : "",
});
