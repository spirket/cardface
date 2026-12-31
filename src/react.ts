"use client";
import { createElement, useEffect, useState, type HTMLAttributes, type ReactElement } from "react";
import { view, type CardOptions, type Part } from "./view.js";
import type { Bank } from "./bank.js";
import { loadBank } from "./banks/index.js";
import { cleanNumber } from "./digits.js";
// By name, because Next.js refuses "export *" in a client module.
export {
  arts,
  cleanIban,
  cleanNumber,
  createCard,
  defineBank,
  detect,
  inDigits,
  locales,
  networks,
  renderCard,
  toLatin,
} from "./index.js";
export type * from "./index.js";

export type CardProps = CardOptions & Omit<HTMLAttributes<HTMLDivElement>, keyof CardOptions | "children">;

const names: Record<string, string> = { class: "className", "background-image": "backgroundImage" };
const rename = (attrs: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(attrs).map(([name, value]) => [
      names[name] ?? name,
      name === "style" ? rename(value as Record<string, unknown>) : value,
    ]),
  );

const element = (part: Part, key?: number): ReactElement =>
  createElement(
    part.tag,
    { key: part.key ?? key, ...rename(part.attrs) },
    ...part.children.map((child, i) => (typeof child === "string" ? child : element(child, i))),
  );

// The options are for the card, and every other prop is for its element.
const fields = Object.keys({
  number: 1,
  name: 1,
  expiry: 1,
  cvc: 1,
  iban: 1,
  mask: 1,
  focused: 1,
  flipped: 1,
  locale: 1,
  digits: 1,
  bank: 1,
  network: 1,
  text: 1,
  face: 1,
} satisfies Record<keyof CardOptions, 1>) as (keyof CardOptions)[];

/** A bank card. Classes, styles and listeners go to its element. */
export function Card(props: CardProps): ReactElement {
  const { className, style, ...rest } = props;
  const options: Record<string, unknown> = {};
  for (const name of fields) {
    options[name] = props[name];
    delete rest[name];
  }
  const root = view(options as CardOptions);
  const own = rename(root.attrs) as { className: string; style: object };
  return createElement(
    "div",
    {
      ...own,
      ...rest,
      className: className ? `${own.className} ${className}` : own.className,
      style: { ...own.style, ...style },
    },
    ...root.children.map((child, i) => element(child as Part, i)),
  );
}

/** The bank of a number that is being typed, or null until it is known. */
export function useBank(number: string | number | null | undefined): Bank | null {
  const [found, setFound] = useState<{ start: string; bank: Bank | null }>();
  // The bank follows the first eight digits at most, and most of them the first six.
  const start = cleanNumber(number).slice(0, 8);
  useEffect(() => {
    let current = true;
    const set = (bank: Bank | null) => current && setFound({ start, bank });
    loadBank(start).then(set, () => set(null));
    return () => {
      current = false;
    };
  }, [start]);
  // While another bank is loading, the card must not keep the last one.
  return found?.start.slice(0, 6) === start.slice(0, 6) ? found.bank : null;
}
