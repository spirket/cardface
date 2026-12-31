import { view, type CardOptions, type Part } from "./view.js";

export { arts, type Art, type Face } from "./art.js";
export { defineBank, type Bank } from "./bank.js";
export { detect, type Detected } from "./detect.js";
export { cleanIban, cleanNumber, inDigits, toLatin, type Digits } from "./digits.js";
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

// What each element was drawn from, so that a change touches only what the card itself has set.
const drawn = new WeakMap<Node, Part>();

function build(part: Part | string): Node {
  if (typeof part === "string") return document.createTextNode(part);
  const element = document.createElement(part.tag);
  patch(element, part);
  return element;
}

const fits = (node: Node, part: Part | string) =>
  typeof part === "string"
    ? node.nodeType === 3
    : node.nodeName.toLowerCase() === part.tag && drawn.get(node)?.key === part.key;

function patch(element: HTMLElement, part: Part): void {
  const before = drawn.get(element)?.attrs ?? {};
  drawn.set(element, part);
  for (const name in { ...before, ...part.attrs }) {
    const value = part.attrs[name];
    // Set one by one, because a content security policy can refuse a whole style attribute.
    if (typeof value === "object")
      for (const key in value) {
        if ((before[name] as typeof value | undefined)?.[key] !== value[key])
          element.style.setProperty(key, value[key]!);
      }
    else if (value === before[name]) continue;
    else if (value === undefined) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }
  part.children.forEach((child, i) => {
    const node = element.childNodes[i];
    if (!node) element.append(build(child));
    else if (!fits(node, child)) node.replaceWith(build(child));
    else if (typeof child === "string") {
      if (node.nodeValue !== child) node.nodeValue = child;
    } else patch(node as HTMLElement, child);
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
    const open = Object.entries(part.attrs)
      .map(([name, value]) =>
        value === undefined ? "" : ` ${name}="${escape(typeof value === "string" ? value : css(value))}"`,
      )
      .join("");
    return part.tag === "img"
      ? `<img${open}>`
      : `<${part.tag}${open}>${part.children.map(print).join("")}</${part.tag}>`;
  };
  return print(view(options));
}
