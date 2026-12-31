import { dataUri, drawFace, type Face } from "./art.js";
import type { Bank } from "./bank.js";
import { detect, group } from "./detect.js";
import { cleanIban, inDigits, toLatin, type Digits } from "./digits.js";
import { localeOf, type Text } from "./locales.js";
import { networkById } from "./networks.js";

export type Field = "number" | "name" | "expiry" | "cvc" | "iban";

export interface CardOptions {
  /** In any script, with or without spaces. `*` or `•` is a hidden digit: "411111******1111". */
  number?: string | number | null;
  name?: string | null;
  /** "12/28", "1228" or "12/2028". Other text is shown as it is. */
  expiry?: string | null;
  cvc?: string | number | null;
  /** The account behind the card, above its number: "IR06 2960 …". In Iran it is the Sheba. */
  iban?: string | null;
  /**
   * Hides the middle of the number and of the IBAN. `true` leaves the first four and the last four,
   * and `[6, 4]` the first six and the last four.
   */
  mask?: boolean | readonly [first: number, last: number];
  /** The field that the user is in. "cvc" turns the card when its code is on the back. */
  focused?: Field | null;
  /** Shows the back or the front, whatever the focus is. */
  flipped?: boolean;
  /** The language of the card, such as "de" or "fa-IR". */
  locale?: string;
  /** The script of the digits. The usual one of the language, when it is left out. */
  digits?: Digits;
  /** The bank, from `loadBank` or one of your own. */
  bank?: Bank | null;
  /** The id of a network, when the first digits aren't known. */
  network?: string | null;
  /** Your own words in place of the language's. */
  text?: Partial<Text>;
  /** Your own look for this card. */
  face?: Partial<Face>;
}

/** An element of the card. React, Vue, the DOM and a string are all made from it. */
export interface Part {
  tag: string;
  attrs: Record<string, string | Record<string, string> | undefined>;
  children: (Part | string)[];
  /** A part with another key is a new element, so that its entrance plays. */
  key?: string;
}

const part = (
  tag: string,
  attrs: Part["attrs"],
  children: (Part | string | false | null | undefined)[] = [],
  key?: string,
): Part => ({
  tag,
  attrs,
  children: children.filter((child): child is Part | string => !!child),
  ...(key === undefined ? {} : { key }),
});

const picture = (svg: string, ink: string, name: string) =>
  part(
    "img",
    {
      class: `cardface-${name}`,
      src: dataUri(svg.replaceAll("currentColor", ink)),
      alt: "",
      draggable: "false",
    },
    [],
    `${name}${ink}${svg.length}`,
  );

const chip = dataUri(
  '<svg viewBox="0 0 50 38"><linearGradient id="a" x2="1" y2="1"><stop stop-color="#f3dc9c"/><stop offset=".5" stop-color="#d1a954"/><stop offset="1" stop-color="#f0d48a"/></linearGradient><rect width="50" height="38" rx="6.5" fill="url(#a)"/><path d="M0 13h16v12H0M50 13H34v12h16M16 13c0-6 3-6 3-13M34 13c0-6-3-6-3-13M16 25c0 6 3 6 3 13M34 25c0 6-3 6-3 13M16 13h18v12H16Z" fill="none" stroke="#7d5a1c" stroke-width="1.1" opacity=".75"/></svg>',
);

const plain: Face = {
  colors: ["#4b5563", "#1f2937"],
  art: "glow",
  accents: ["#6b7280", "#111827", "#9ca3af"],
};

function expiryText(value: string): string {
  const latin = toLatin(value).trim();
  const digits = latin.replace(/\D/g, "");
  if (/^\d+$/.test(latin)) {
    // "140806" starts with the year. A year of four digits is short only when all of it is there.
    if (digits.length === 6 && +digits.slice(0, 2) > 12) return `${digits.slice(0, 4)}/${digits.slice(4)}`;
    return digits.length < 3
      ? digits
      : `${digits.slice(0, 2)}/${digits.length === 6 ? digits.slice(4) : digits.slice(2)}`;
  }
  // "12 / 2028" and "12-28", as inputs often have them. "1406/06" stays.
  const parts = /^(\d{1,2})\s*[/.-]\s*(\d{2}|\d{4})$/.exec(latin);
  return parts ? `${parts[1]!.padStart(2, "0")}/${parts[2]!.slice(-2)}` : latin;
}

/** Everything the card shows, as plain data. */
export function view(options: CardOptions): Part {
  const { bank, focused } = options;
  const found = detect(options.number);
  const network = networkById(options.network) ?? networkById(bank?.network) ?? found.network;
  const locale = localeOf(options.locale);
  const digits = options.digits ?? locale.digits;
  const text = { ...locale.text, ...options.text };
  const write = (value: string) => inDigits(value, digits);

  const face: Face = { ...(bank?.face ?? network?.face ?? plain), ...options.face };
  const ink = face.ink ?? "#fff";
  const headInk = face.band ? (face.bandInk ?? "#1f2937") : ink;
  const bankName = bank && (bank.names[locale.language] ?? bank.names.en);

  const total = Math.max(network?.lengths[0] ?? 16, found.number.length);
  const [first, end] = options.mask === true ? [4, 4] : options.mask || [Infinity, 0];
  const hide = (value: string, length: number) =>
    [...value].map((char, i) => (char === "*" || (i >= first && i < length - end) ? "•" : char)).join("");
  // A number that is still being typed has its last digits where the full one has them.
  const visible = hide(found.number, found.valid ? found.number.length : total);
  const shown = visible.padEnd(total, "•");
  const iban = cleanIban(options.iban);
  const groups = group(shown, network, total);
  let place = 0;

  const code = network?.code ?? { name: "CVV", size: 3 };
  const front = bank?.code === "front" || network?.id === "amex";
  const flipped = options.flipped ?? (focused === "cvc" && !front);
  const cvc = toLatin(String(options.cvc ?? "")).slice(0, 4);
  const cvcText = write(cvc || "•".repeat(code.size));
  const field = (name: Field, tag: string, children: Part["children"], attrs: Part["attrs"] = {}) =>
    part(
      tag,
      {
        ...attrs,
        class: `cardface-field cardface-${name}`,
        "data-focused": focused === name ? "" : undefined,
      },
      children,
    );
  const label = (value: string) => part("small", {}, [value]);

  const mark = (color: string) =>
    network &&
    (network.logo
      ? picture(network.logo, color, "network")
      : part("b", { class: "cardface-network", dir: "ltr" }, [network.name], network.id));

  const last = visible.length >= 8 ? visible.slice(-4) : "";
  const title = [bankName, network?.name].filter(Boolean).join(" ") || text.card;

  return part(
    "div",
    {
      class: "cardface",
      role: "img",
      dir: locale.dir,
      "aria-label": /^\d{4}$/.test(last) ? `${title}, ${text.ending} ${write(last)}` : title,
      "data-network": network?.id,
      "data-bank": bank?.id,
      "data-flipped": flipped ? "" : undefined,
      "data-ink": /^(#[d-f]|white)/i.test(ink) ? "light" : "dark",
      style: { "--cardface-ink": ink, "--cardface-head": headInk, "--cardface-base": face.colors[0]! },
    },
    [
      part("div", { class: "cardface-body" }, [
        part("div", { class: "cardface-front" }, [
          part(
            "div",
            {
              class: "cardface-art",
              style: { "background-image": `url("${drawFace(face)}")` },
            },
            [],
            JSON.stringify(face),
          ),
          part("div", { class: "cardface-head" }, [
            part(
              "div",
              { class: "cardface-bank" },
              bank
                ? [
                    bank.logo ? picture(bank.logo, headInk, "logo") : false,
                    bank.showName !== false && part("span", {}, [bankName!]),
                  ]
                : [],
            ),
            mark(headInk),
          ]),
          part("div", { class: "cardface-chip" }, [
            bank?.chip !== false && part("img", { src: chip, alt: "", draggable: "false" }),
          ]),
          iban &&
            field(
              "iban",
              "div",
              group(hide(iban, iban.length), null).map((four) => part("span", {}, [four])),
              { dir: "ltr" },
            ),
          field(
            "number",
            "div",
            groups.map((digitsOfGroup) =>
              part(
                "span",
                {},
                [...digitsOfGroup].map((char) => {
                  const at = place++;
                  // A new key for each new digit plays its entrance.
                  return char === "•"
                    ? part("i", {}, ["•"], `${at}`)
                    : part("i", { class: "cardface-digit" }, [write(char)], `${at}${char}`);
                }),
              ),
            ),
            { dir: "ltr", ...(total > 16 ? { "data-long": "" } : {}) },
          ),
          part("div", { class: "cardface-foot" }, [
            field("name", "div", [options.name?.trim() || text.name], {
              dir: "auto",
              "data-empty": options.name?.trim() ? undefined : "",
            }),
            front && field("cvc", "div", [label(code.name), part("span", { dir: "ltr" }, [cvcText])]),
            field("expiry", "div", [
              label(text.valid),
              part("span", { dir: "ltr" }, [write(expiryText(options.expiry ?? "") || "••/••")]),
            ]),
          ]),
        ]),
        part("div", { class: "cardface-back" }, [
          part("div", { class: "cardface-stripe" }),
          part("div", { class: "cardface-sign", dir: "ltr" }, [
            part("div", { class: "cardface-paper" }),
            front ? false : field("cvc", "div", [cvcText]),
          ]),
          part("div", { class: "cardface-note", dir: "ltr" }, [front ? false : code.name, mark(ink)]),
        ]),
      ]),
    ],
  );
}
