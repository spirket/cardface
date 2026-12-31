import { cleanNumber } from "./digits.js";
import { findNetwork, type Network } from "./networks.js";

export interface Detected {
  network: Network | null;
  /** The number in 0-9, with `*` for each hidden digit. */
  number: string;
  /** The number in the groups of its network: "4111 1111 1111 1111". */
  formatted: string;
  /** How many digits the number can have. */
  lengths: readonly number[];
  /** Whether the number has a full length and passes its check digit. */
  valid: boolean;
}

export function luhn(number: string): boolean {
  let sum = 0;
  for (let i = 0; i < number.length; i++) {
    let digit = +number[number.length - 1 - i]!;
    if (i % 2) digit = digit > 4 ? digit * 2 - 9 : digit * 2;
    sum += digit;
  }
  return sum % 10 === 0;
}

/** Splits a number of any length by the groups of its network. */
export function group(number: string, network: Network | null, total = 0): string[] {
  const length = Math.max(number.length, total);
  // Diners has numbers of 14 digits in groups of 4, 6 and 4, and longer ones in fours.
  const own = network?.groups ?? [];
  const sizes = own.reduce((sum, size) => sum + size, 0) >= length ? own : [];
  const groups: string[] = [];
  for (let at = 0, i = 0; at < number.length; i++) {
    const size = sizes[i] ?? 4;
    groups.push(number.slice(at, at + size));
    at += size;
  }
  return groups;
}

/** Tells the network of a number in any script, also while it is being typed. */
export function detect(value: string | number | null | undefined): Detected {
  const number = cleanNumber(value);
  const network = findNetwork(number);
  const lengths = network?.lengths ?? [16];
  return {
    network,
    number,
    formatted: group(number, network).join(" "),
    lengths,
    valid:
      network !== null &&
      /^\d+$/.test(number) &&
      lengths.includes(number.length) &&
      !/^(\d)\1+$/.test(number) &&
      (network.luhn === false || luhn(number)),
  };
}
