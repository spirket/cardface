import { createCard, detect, type CardOptions } from "../dist/index.js";
import { loadBank, loadBankById } from "../dist/banks/index.js";
import type { Row } from "./list.js";
import { words } from "./words.js";

const lang = document.documentElement.lang === "fa" ? "fa" : "en";
const say = words[lang];
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const search = $<HTMLInputElement>("#search");
const country = $<HTMLSelectElement>("#country");
const own = $<HTMLInputElement>("#own");
const grid = $("#grid");
const dialog = $<HTMLDialogElement>("#bank");
const numbers = new Intl.NumberFormat(lang);

const places = {
  [lang]: new Intl.DisplayNames([lang], { type: "region" }),
  en: new Intl.DisplayNames(["en"], { type: "region" }),
};
const place = (code: string, language: string = lang) => {
  try {
    return places[language]!.of(code) ?? code;
  } catch {
    return code;
  }
};
// "Itaú" is found by "itau", and Persian words with either kind of ye and kaf.
const plain = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ı/g, "i")
    .replace(/[\u200c\s]+/g, " ")
    .toLowerCase()
    .trim();

const rows: Row[] = await (await fetch(new URL("banks.json", import.meta.url))).json();
const texts = new Map<Row, string>();
const countries = new Map<string, string>();
for (const row of rows) {
  const [code] = row;
  if (code && !countries.has(code)) countries.set(code, plain(`${place(code)} ${place(code, "en")}`));
  texts.set(row, `${plain(row[2].replaceAll("|", " "))} ${countries.get(code) ?? ""}`);
}
for (const [label, code] of [...countries.keys()]
  .map((code) => [place(code), code] as const)
  .sort((a, b) => a[0].localeCompare(b[0], lang)))
  country.add(new Option(label, code));

const load = (row: Row) => (row[3] ? loadBankById(row[3]) : loadBank(row[1]));
const optionsOf = async (row: Row): Promise<CardOptions> => {
  const bank = await load(row);
  return {
    locale: lang,
    name: say.sampleName,
    expiry: row[0] === "IR" ? "1408/06" : "12/29",
    number: row[1] ? row[1].slice(0, 6) + "******4821" : "************4821",
    bank: bank && { ...bank, country: row[0] || bank.country },
    network: bank?.network ?? null,
  };
};
const label = (row: Row) => row[2].split("|").at(lang === "fa" && row[0] === "IR" ? -1 : 0)!;

// Only the cards near the screen are drawn.
const waiting = new WeakMap<Element, Row>();
const drawer = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      drawer.unobserve(target);
      void optionsOf(waiting.get(target)!).then((options) =>
        createCard(target.firstElementChild as HTMLElement, options),
      );
    }
  },
  { rootMargin: "600px" },
);

let found: Row[] = [];
let shown = 0;
function add() {
  for (const row of found.slice(shown, shown + 48)) {
    const button = document.createElement("button");
    button.type = "button";
    const card = document.createElement("span");
    const name = document.createElement("b");
    name.textContent = label(row);
    const about = document.createElement("small");
    about.textContent = row[0] ? place(row[0]) : "";
    button.append(card, name, about);
    button.onclick = () => void open(row);
    waiting.set(button, row);
    grid.append(button);
    drawer.observe(button);
  }
  shown = Math.min(shown + 48, found.length);
}
new IntersectionObserver(
  (entries) => entries.some((entry) => entry.isIntersecting) && shown < found.length && add(),
  {
    rootMargin: "1200px",
  },
).observe($("#more"));

async function open(row: Row) {
  const large = document.createElement("div");
  $("#large").replaceChildren(large);
  createCard(large, await optionsOf(row));
  $("#bank-name").textContent = label(row);
  const about = $("#bank-about");
  about.textContent = row[0] ? place(row[0]) : "";
  if (row[1]) {
    const digits = document.createElement("bdi");
    digits.textContent = detect(row[1]).formatted;
    about.append(row[0] ? " · " : "", say.starts + " ", digits);
  }
  $("#bank pre").textContent = row[3] ? `await loadBankById('${row[3]}')` : `await loadBank('${row[1]}')`;
  dialog.showModal();
}
$("#close").onclick = () => dialog.close();
dialog.onclick = (event) => event.target === dialog && dialog.close();

let turn = 0;
async function find() {
  const mine = ++turn;
  const digits = detect(search.value).number.replace(/\D.*/, "");
  const asked = /\p{L}/u.test(search.value) || !digits ? plain(search.value).split(" ") : [];
  let list = rows.filter((row) => (!country.value || row[0] === country.value) && (!own.checked || row[3]));
  if (asked.length) list = list.filter((row) => asked.every((word) => texts.get(row)!.includes(word)));
  else {
    // Every bank with a card that starts with these digits, which the list alone doesn't tell.
    const start = digits.slice(0, 6);
    const open = 6 - start.length;
    const banks = new Map<string, string>();
    if (open < 5)
      for (let i = 0; i < 10 ** open; i++) {
        const number = start + (open ? String(i).padStart(open, "0") : "");
        const bank = await loadBank(start.length < 6 ? number : digits);
        if (mine !== turn) return;
        if (bank)
          for (const key of [bank.id, bank.names.en])
            if (!banks.has(`${bank.country}|${key}`)) banks.set(`${bank.country}|${key}`, number);
      }
    list = list.flatMap((row): Row[] => {
      if (open > 4) return row[1].startsWith(start) ? [row] : [];
      const first = banks.get(`${row[0]}|${row[3] ?? row[2]}`);
      return first ? [[row[0], first, row[2], row[3]]] : [];
    });
  }
  found = list;
  shown = 0;
  grid.replaceChildren();
  add();
  $("#count").textContent = !list.length
    ? say.noBank
    : list.length === 1
      ? say.foundOne
      : say.found.replace("{n}", numbers.format(list.length));
}
const address = new URL(location.href);
search.value = address.searchParams.get("q") ?? "";
country.value = address.searchParams.get("country") ?? "";
for (const field of [search, country, own]) field.addEventListener("input", () => void find());
void find();
