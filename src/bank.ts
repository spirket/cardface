import type { Face } from "./art.js";

export interface Bank {
  /** A short name for code, such as "monzo" or "melli". */
  id: string;
  /** The name by language. `en` stands in for the languages that aren't here. */
  names: { en: string; [language: string]: string };
  /** The country where the card was given out: "GB", "IR". A few banks have none in the data. */
  country?: string;
  face: Face;
  /** An SVG. `currentColor` in it becomes the color of the text. */
  logo?: string;
  /** False when the logo already spells the name. */
  showName?: boolean;
  /** Where the security code is printed. The back, when it is left out. */
  code?: "front" | "back";
  /** False for cards without a chip. */
  chip?: boolean;
  /** The id of its network, when the number alone doesn't tell it. */
  network?: string;
}

/** Gives a bank of your own its type. */
export const defineBank = (bank: Bank): Bank => bank;
