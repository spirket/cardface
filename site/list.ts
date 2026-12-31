// The list behind the page of all the banks, from the same data as the package.
import { iran } from "../dist/banks/iran.js";
import { loadBank } from "../dist/banks/index.js";
import { known } from "../dist/banks/known.js";
import { world } from "../dist/banks/world/index.js";

/** The country, the first digits, the names for the search, and the id when the bank has its own look. */
export type Row = [country: string, start: string, names: string, id?: string];

const homes: Record<string, string> = {
  hsbc: "GB",
  deutschebank: "DE",
  raiffeisen: "AT",
  standardchartered: "GB",
};

export async function listBanks(): Promise<Row[]> {
  const order = [...known, ...iran];
  const namesOf = (id: string) => {
    const { en, ...others } = order.find((bank) => bank.id === id)!.names;
    return [en, ...Object.values(others)].join("|");
  };
  const rows = new Map<string, Row>();
  const sizes = new Map<Row, number>();
  for (const bank of iran) {
    let start = bank.id === "blu" ? "62198619" : "";
    for (let digits = 500000; digits < 1000000 && !start; digits++)
      if ((await loadBank(digits))?.id === bank.id) start = String(digits);
    rows.set("IR~" + bank.id, ["IR", start, namesOf(bank.id), bank.id]);
  }
  for (const [start, load] of Object.entries(world).sort()) {
    const [names, ranges] = (await load()).default;
    const banks = names.split("|");
    let end = 0;
    for (const item of ranges.split(" ")) {
      const [range, place] = item.split(",");
      const [step, more = "0"] = range!.split(".");
      const low = end + parseInt(step!, 36);
      end = low + parseInt(more, 36);
      const key = banks[parseInt(place!, 36)]!;
      const name = key.slice(2);
      let row = rows.get(key);
      if (!row) {
        const digits = start + String(low).padStart(4, "0");
        const id = name.startsWith("~") ? name.slice(1) : "";
        const country = key.slice(0, 2).trim();
        row = id ? [country, digits, namesOf(id), id] : [country, digits, name];
        rows.set(key, row);
      }
      // A Visa or Mastercard number is a better picture of the bank than an American Express one.
      else if (/^[1-3]/.test(row[1]) && /^[45]/.test(start)) row[1] = start + String(low).padStart(4, "0");
      sizes.set(row, (sizes.get(row) ?? 0) + end - low + 1);
    }
  }
  // The banks with a look of their own come first, once each, in the country where they have the most cards.
  const main = new Map<string, Row>();
  for (const row of rows.values()) {
    const best = row[3] && main.get(row[3]);
    if (row[3] && homes[row[3]] === row[0]) sizes.set(row, Infinity);
    if (row[3] && (!best || sizes.get(row)! > sizes.get(best)!)) main.set(row[3], row);
  }
  const first = order.map(({ id }) => main.get(id) ?? (["", "", namesOf(id), id] as Row));
  const rest = [...rows.values()].filter((row) => !first.includes(row));
  return [...first, ...rest.sort((a, b) => a[2].localeCompare(b[2]))];
}
