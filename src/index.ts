import { view, type CardOptions, type Part } from "./view.js";

export { arts, type Art, type Face } from "./art.js";
export { defineBank, type Bank } from "./bank.js";
export { detect, type Detected } from "./detect.js";
export { cleanNumber, inDigits, toLatin, type Digits } from "./digits.js";
export { locales, type Text } from "./locales.js";
export { networks, type Network } from "./networks.js";
export type { CardOptions, Field } from "./view.js";

export interface Card {
  /** The element of the card. */
  readonly element: HTMLElement;
  /** Changes the given options and keeps the rest. */
  update(options: CardOptions): void;
  /** Takes the card off the page. */
  destroy(): void;
}

const css = (style: Record<string, string>) =>
  Object.entries(style)
    .map(([name, value]) => `${name}:${value}`)
    .join(";");

const attributes = (part: Part): [string, string][] =>
  Object.entries(part.attrs).flatMap(([name, value]) =>
    value === undefined ? [] : [[name, typeof value === "string" ? value : css(value)]],
  );

const keys = new WeakMap<Node, string | undefined>();

function build(part: Part | string): Node {
  if (typeof part === "string") return document.createTextNode(part);
  const element = document.createElement(part.tag);
  keys.set(element, part.key);
  patch(element, part);
  return element;
}

const fits = (node: Node, part: Part | string) =>
  typeof part === "string"
    ? node.nodeType === 3
    : node.nodeName.toLowerCase() === part.tag && keys.get(node) === part.key;

function patch(element: Element, part: Part): void {
  const next = attributes(part);
  for (const [name, value] of next)
    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  for (const { name } of [...element.attributes])
    if (!next.some(([kept]) => kept === name)) element.removeAttribute(name);
  part.children.forEach((child, i) => {
    const node = element.childNodes[i];
    if (!node) element.append(build(child));
    else if (!fits(node, child)) node.replaceWith(build(child));
    else if (typeof child === "string") {
      if (node.nodeValue !== child) node.nodeValue = child;
    } else patch(node as Element, child);
  });
  while (element.childNodes.length > part.children.length) element.lastChild!.remove();
}

/** Puts a card in an element of the page, after what is already there. */
export function createCard(target: Element | string, options: CardOptions = {}): Card {
  const parent = typeof target === "string" ? document.querySelector(target) : target;
  if (!parent) throw new Error(`Cardface found no element for ${JSON.stringify(target)}.`);
  let current = { ...options };
  const element = build(view(current)) as HTMLElement;
  parent.append(element);
  return {
    element,
    update(changes) {
      current = { ...current, ...changes };
      patch(element, view(current));
    },
    destroy: () => element.remove(),
  };
}

const escape = (text: string) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);

/** The card as HTML, for a server or an email of your own. */
export function renderCard(options: CardOptions = {}): string {
  const print = (part: Part | string): string => {
    if (typeof part === "string") return escape(part);
    const open = attributes(part)
      .map(([name, value]) => ` ${name}="${escape(value)}"`)
      .join("");
    return part.tag === "img"
      ? `<img${open}>`
      : `<${part.tag}${open}>${part.children.map(print).join("")}</${part.tag}>`;
  };
  return print(view(options));
}
