import { createCard, detect, networks, type CardOptions, type Field } from "../dist/index.js";
import { loadBank, loadBankById, loadBankIds } from "../dist/banks/index.js";
import { words } from "./words.js";

const lang = document.documentElement.lang === "fa" ? "fa" : "en";
const say = words[lang];
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const fields = ["number", "name", "expiry", "cvc"] as const;
const input = (name: Field) => $<HTMLInputElement>(`#${name}`);
const locale = $<HTMLSelectElement>("#locale");

const languages = "en fa ar de es fr hi it ja ko pt ru th tr uk ur vi zh".split(" ");
for (const code of languages) {
  const label = new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;
  locale.add(new Option(label, code, false, code === lang));
}

const card = createCard("#card", { locale: lang });
let options: CardOptions = {};
let lookups = 0;

async function show(change: CardOptions) {
  options = { ...options, ...change };
  card.update(options);
  if (!("number" in change)) return;
  const turn = ++lookups;
  const bank = await loadBank(change.number).catch(() => null);
  if (turn !== lookups) return;
  options = { ...options, bank };
  card.update(options);
}

const typed: Partial<Record<Field, string>> = {};
for (const name of fields) {
  const field = input(name);
  field.addEventListener("input", () => {
    typed[name] = field.value;
    void show({ [name]: field.value, network: null });
  });
  field.addEventListener("focus", () => void show({ focused: name }));
  field.addEventListener("blur", () => void show({ focused: null }));
}
locale.addEventListener("change", () => void show({ locale: locale.value }));

// Numbers for the demo: real first digits, a made-up rest, and a wrong check digit, so that
// none of them can be anyone's card.
const complete = (start: string, length = 16) => {
  const body = (start + "204815162342108").slice(0, length - 1);
  for (let digit = 0; digit < 10; digit++) if (!detect(body + digit).valid) return body + digit;
  return body + "0";
};
const samples: [string, string, string?][] = [
  ["Monzo", "535522"],
  ["Chase", "414720"],
  ["American Express", "378282", "15"],
  ["Nubank", "516220"],
  ["State Bank of India", "607431"],
  ["بانک ملی", "603799"],
  ["ICBC", "622202"],
  ["Al Rajhi", "458456"],
  ["Mir", "220070"],
  ["Commerzbank", "545721"],
  ["GTBank", "539983"],
  ["楽天", "525023"],
];
const list = $("#samples");
for (const [label, start, length] of lang === "fa"
  ? [samples[5]!, ...samples.filter((_, i) => i !== 5)]
  : samples) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.start = start;
  button.onclick = () => fill(complete(start, Number(length ?? 16)));
  list.append(button);
}
for (const text of [
  "4147-2048-1516-2342",
  "4147_2048_1516_2342",
  "4147 2048 1516 2342",
  "4147204815162342",
  "4147.2048.1516.2342",
  "4147/2048/1516/2342",
  "۴۱۴۷-۲۰۴۸-۱۵۱۶-۲۳۴۲",
  "4147-20**-****-2342",
]) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.onclick = () => {
    fill(text);
    input("number").value = text;
  };
  $("#formats").append(button);
}
function fill(number: string, change: CardOptions = {}) {
  const iranian = /^6037/.test(number);
  const values = {
    number: detect(number).formatted,
    name: typed.name || say.sampleName,
    expiry: typed.expiry || (iranian ? "1408/06" : "12/29"),
    cvc: typed.cvc || "123",
  };
  for (const name of fields) input(name).value = values[name];
  void show({ network: null, ...values, ...change });
}
fill(complete(lang === "fa" ? "603799" : "535522"));

// The gallery draws each group when it is first opened.
const grid = $("#grid");
const search = $<HTMLInputElement>("#search");
const tabs = [...document.querySelectorAll<HTMLButtonElement>("#tabs button")];
type Item = { label: string; words: string; options: CardOptions };

function numberFor(network: (typeof networks)[number]) {
  const first = network.starts[0];
  return first === undefined
    ? ""
    : complete(String(typeof first === "number" ? first : first[0]), network.lengths[0]);
}
const groups: (() => Promise<Item[]>)[] = [
  async () =>
    networks.map((network) => ({
      label: network.name,
      words: network.name,
      options: { number: numberFor(network), network: network.id },
    })),
  async () => {
    const banks = await Promise.all((await loadBankIds()).map((id) => loadBankById(id)));
    return banks.flatMap((bank) =>
      bank
        ? [
            {
              label: bank.names[lang] ?? bank.names.en,
              words: Object.values(bank.names).join(" "),
              options: { number: "************4821", bank, network: bank.network ?? null },
            },
          ]
        : [],
    );
  },
];

async function open(index: number) {
  tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", String(i === index)));
  const items = await groups[index]!();
  if (tabs[index]!.getAttribute("aria-pressed") !== "true") return;
  grid.replaceChildren();
  for (const item of items) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.words = item.words.toLowerCase();
    button.setAttribute("aria-label", item.label);
    createCard(button, { locale: lang, name: say.sampleName, expiry: "12/29", ...item.options });
    button.onclick = () => {
      lookups++;
      const { number, bank = null, network = null } = item.options;
      const values = {
        number: String(number),
        name: typed.name || say.sampleName,
        expiry: "12/29",
        cvc: "123",
      };
      for (const name of fields) input(name).value = values[name];
      options = { ...options, ...values, bank, network };
      card.update(options);
      $("#card").scrollIntoView({ block: "center" });
    };
    grid.append(button);
  }
  filter();
}
function filter() {
  const text = search.value.trim().toLowerCase();
  let shown = 0;
  for (const child of grid.children as HTMLCollectionOf<HTMLElement>) {
    child.hidden = !child.dataset.words!.includes(text);
    if (!child.hidden) shown++;
  }
  $("#none").hidden = shown > 0;
}
search.addEventListener("input", filter);
tabs.forEach((tab, i) => (tab.onclick = () => void open(i)));
new IntersectionObserver(
  (entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    void open(1);
  },
  { rootMargin: "500px" },
).observe(grid);

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-code]"))
  button.onclick = () => {
    for (const other of document.querySelectorAll<HTMLButtonElement>("[data-code]"))
      other.setAttribute("aria-pressed", String(other === button));
    for (const code of document.querySelectorAll<HTMLElement>(".code pre"))
      code.hidden = code.id !== button.dataset.code;
  };
$("#copy").onclick = async () => {
  await navigator.clipboard.writeText($(".code pre:not([hidden])").innerText);
  $("#copy").textContent = say.copied;
  setTimeout(() => ($("#copy").textContent = say.copy), 1600);
};
