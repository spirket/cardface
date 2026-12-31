import {
  h,
  shallowRef,
  toValue,
  watchEffect,
  type MaybeRefOrGetter,
  type ShallowRef,
  type FunctionalComponent,
  type VNode,
} from "vue";
import { view, type CardOptions, type Part } from "./view.js";
import type { Bank } from "./bank.js";
import { loadBank } from "./banks/index.js";
export * from "./index.js";

const element = (part: Part, key?: number): VNode =>
  h(
    part.tag,
    { key: part.key ?? key, ...part.attrs },
    part.children.map((child, i) => (typeof child === "string" ? child : element(child, i))),
  );

/** A bank card. Classes, styles and listeners go to its element. */
export const Card: FunctionalComponent<CardOptions> = (props) => element(view(props));
Card.displayName = "Cardface";
Card.props = {
  number: [String, Number],
  name: String,
  expiry: String,
  cvc: [String, Number],
  focused: String,
  // Without a default, Vue turns a missing boolean into false.
  flipped: { type: Boolean, default: undefined },
  locale: String,
  digits: String,
  bank: Object,
  network: String,
  text: Object,
  face: Object,
} as unknown as typeof Card.props;

/** The bank of a number that is being typed, or null until it is known. */
export function useBank(
  number: MaybeRefOrGetter<string | number | null | undefined>,
): Readonly<ShallowRef<Bank | null>> {
  const bank = shallowRef<Bank | null>(null);
  watchEffect((onCleanup) => {
    let current = true;
    onCleanup(() => (current = false));
    loadBank(toValue(number)).then(
      (found) => current && (bank.value = found),
      () => current && (bank.value = null),
    );
  });
  return bank;
}
