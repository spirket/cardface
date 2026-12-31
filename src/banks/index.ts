import { arts, type Face } from "../art.js";
import type { Bank } from "../bank.js";
import { cleanNumber } from "../digits.js";
import { world } from "./world/index.js";

// The cards of Iran, by their first digits. The longest match wins.
const iranian: Record<string, string> = {};
for (const row of [
  "melli 603799",
  "sepah 589210",
  "mellat 610433 991975",
  "tejarat 627353 585983",
  "saderat 603769",
  "maskan 628023",
  "keshavarzi 603770 639217",
  "refah 589463",
  "bim 627961",
  "edbi 627648 207177",
  "tosee-taavon 502908",
  "postbank 627760",
  "parsian 622106 639194 627884",
  "pasargad 502229 639347",
  "saman 621986",
  "blu 62198618 62198619",
  "eghtesad-novin 627412",
  "karafarin 627488 502910",
  "sina 639346",
  "shahr 502806 504706",
  "dey 502938",
  "gardeshgari 505416 505426",
  "iran-zamin 505785",
  "khavarmianeh 585947 505809",
  "mehr-iran 606373",
  "resalat 504172",
  "markazi 636795",
  "melal 606256",
  "noor 507677",
  "tosee 628157",
  "ayandeh 636214",
  "ansar 627381",
  "ghavamin 639599",
  "hekmat 636949",
  "mehr-eghtesad 639370",
  "kosar 505801",
  "sarmayeh 639607",
]) {
  const [id, ...starts] = row.split(" ");
  for (const start of starts) iranian[start] = id!;
}

// Quiet pairs of colors for the banks without a face of their own.
const palettes = [
  "#1e3a5f #0d1d33 #6ea8dc",
  "#14532d #082a16 #7fc99a",
  "#7c2d12 #431407 #f0a97f",
  "#4c1d95 #2a0f57 #b79af0",
  "#0f4c5c #06262f #6fc3d3",
  "#831843 #470c25 #ef94bb",
  "#3f3f46 #18181b #a9a9b5",
  "#1e40af #11235f #8fb0ff",
  "#065f46 #033527 #76d1b4",
  "#92400e #512206 #f5c27a",
  "#312e81 #191747 #9f9bf0",
  "#7f1d1d #420d0d #f09a9a",
];
const quiet = arts.filter((art) => !["peaks", "skyline", "bands", "rosette", "discs"].includes(art));

function faceOf(name: string): Face {
  let hash = 7;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  const [from, to, accent] = palettes[hash % palettes.length]!.split(" ");
  return { colors: [from!, to!], art: quiet[(hash >>> 8) % quiet.length]!, accents: [accent!] };
}

const slug = (name: string) =>
  name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

interface Table {
  banks: string[];
  /** Three numbers for each range: the first and last prefix, and the place in `banks`. */
  ranges: number[];
}
const tables = new Map<string, Table>();

function readTable([names, ranges]: readonly [string, string]): Table {
  const list: number[] = [];
  let end = 0;
  for (const item of ranges.split(" ")) {
    const [range, bank] = item.split(",");
    const [step, more = "0"] = range!.split(".");
    const low = end + parseInt(step!, 36);
    end = low + parseInt(more, 36);
    list.push(low, end, parseInt(bank!, 36));
  }
  return { banks: names.split("|"), ranges: list };
}

/** The bank with this id, such as "monzo" or "melli", when only the bank is known. */
export async function loadBankById(id: string): Promise<Bank | null> {
  const { known } = await import("./known.js");
  const bank = known.find((item) => item.id === id);
  if (bank) return bank;
  const { iran } = await import("./iran.js");
  return iran.find((item) => item.id === id) ?? null;
}

/** The ids that `loadBankById` takes: the banks with a face of their own. */
export async function loadBankIds(): Promise<string[]> {
  const [{ known }, { iran }] = await Promise.all([import("./known.js"), import("./iran.js")]);
  return [...known, ...iran].map((bank) => bank.id);
}

/**
 * The bank that gave out a card, from the first six digits of its number.
 * It loads the file for those digits from your own application, and asks no service.
 */
export async function loadBank(value: string | number | null | undefined): Promise<Bank | null> {
  const known = /^\d*/.exec(cleanNumber(value))![0];
  if (known.length < 6) return null;
  const local = iranian[known.slice(0, 8)] ?? iranian[known.slice(0, 6)];
  if (local) {
    const { iran } = await import("./iran.js");
    return iran.find((bank) => bank.id === local) ?? null;
  }

  const start = known.slice(0, 2);
  let table = tables.get(start);
  if (!table) {
    const load = world[start];
    if (!load) return null;
    const {
      default: [names, ranges],
    } = await load();
    table = readTable([names, ranges]);
    tables.set(start, table);
  }
  const prefix = +known.slice(2, 6);
  let low = 0;
  let high = table.ranges.length / 3 - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (prefix < table.ranges[middle * 3]!) high = middle - 1;
    else if (prefix > table.ranges[middle * 3 + 1]!) low = middle + 1;
    else {
      const entry = table.banks[table.ranges[middle * 3 + 2]!]!;
      // Two spaces when the table has no country for the bank.
      const country = entry.slice(0, 2).trim() || undefined;
      const name = entry.slice(2);
      if (name.startsWith("~")) {
        const bank = await loadBankById(name.slice(1));
        return bank && { ...bank, ...(country && { country }) };
      }
      return { id: slug(name), names: { en: name }, ...(country && { country }), face: faceOf(name) };
    }
  }
  return null;
}
