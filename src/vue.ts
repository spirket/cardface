import {
  computed,
  h,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
  type FunctionalComponent,
  type VNode,
} from "vue";
import { view, type CardOptions, type Part } from "./view.js";
import type { Bank } from "./bank.js";
import { loadBank } from "./banks/index.js";
import { cleanNumber } from "./digits.js";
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
  iban: String,
  mask: [Boolean, Array],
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
  // The bank follows the first eight digits at most, and most of them the first six.
  const start = computed(() => cleanNumber(toValue(number)).slice(0, 8));
  watch(
    start,
    (next, last, onCleanup) => {
      let current = true;
      onCleanup(() => (current = false));
      const set = (found: Bank | null) => current && (bank.value = found);
      loadBank(next).then(set, () => set(null));
      // While another bank is loading, the card must not keep the last one.
      if (next.slice(0, 6) !== last?.slice(0, 6)) bank.value = null;
    },
    { immediate: true },
  );
  return bank;
}
