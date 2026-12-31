"use client";
import { createElement, useEffect, useState, type HTMLAttributes, type ReactElement } from "react";
import { view, type CardOptions, type Part } from "./view.js";
import type { Bank } from "./bank.js";
import { loadBank } from "./banks/index.js";
export * from "./index.js";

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

/** A bank card. Classes, styles and listeners go to its element. */
export function Card(props: CardProps): ReactElement {
  const {
    number,
    name,
    expiry,
    cvc,
    focused,
    flipped,
    locale,
    digits,
    bank,
    network,
    text,
    face,
    className,
    style,
    ...rest
  } = props;
  const root = view({
    number,
    name,
    expiry,
    cvc,
    focused,
    flipped,
    locale,
    digits,
    bank,
    network,
    text,
    face,
  } as CardOptions);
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
  const [bank, setBank] = useState<Bank | null>(null);
  useEffect(() => {
    let current = true;
    loadBank(number).then(
      (found) => current && setBank(found),
      () => current && setBank(null),
    );
    return () => {
      current = false;
    };
  }, [number]);
  return bank;
}
