import { cleanNumber, createCard, detect, networks, type CardOptions, type Field } from "../dist/index.js";
import { loadBank, loadBankById } from "../dist/banks/index.js";
import { $, enlarge, lang, place, say } from "./page.js";
import { complete, createSample, samples } from "./samples.js";

const fields = ["number", "name", "expiry", "cvc", "iban"] as const;
const input = (name: Field) => $<HTMLInputElement>(`#${name}`);
const list = $("#samples");
const locale = $<HTMLSelectElement>("#locale");

const languages = "en fa ar de es fr hi it ja ko pt ru th tr uk ur vi zh".split(" ");
for (const code of languages) {
  const label = new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;
  locale.add(new Option(label, code, false, code === lang));
}

// The page comes with its first card drawn. This one takes its place when it knows its bank.
const holder = $("#card");
const card = createCard(document.createElement("div"), { locale: lang });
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
  if (!holder.contains(card.element)) holder.replaceChildren(card.element);
  const { number, network, lengths, valid } = detect(change.number);
  const whole = lengths.includes(number.length) && !number.includes("*");
  const facts = [
    bank && (bank.names[lang] ?? bank.names.en),
    (networks.find(({ id }) => id === bank?.network) ?? network)?.name,
    bank?.country && place(bank.country),
    whole && (valid ? say.right : say.wrong),
  ];
  document.querySelectorAll("#found dd").forEach((cell, i) => (cell.textContent = facts[i] || "–"));
  $("#note").hidden = !list.querySelector('[aria-pressed="true"]');
}

const typed: Partial<Record<Field, string>> = {};
for (const name of fields) {
  const field = input(name);
  field.addEventListener("input", () => {
    typed[name] = field.value;
    if (name === "number") press(null);
    void show({ [name]: field.value });
  });
  field.addEventListener("focus", () => {
    // Whoever comes here to type their own doesn't have to clear the sample first.
    if (typed[name] === undefined || name === "number") field.select();
    void show({ focused: name });
  });
  field.addEventListener("blur", () => void show({ focused: null }));
}
const mask = $<HTMLInputElement>("#mask");
mask.addEventListener("change", () => void show({ mask: mask.checked }));
locale.addEventListener("change", () => void show({ locale: locale.value }));

const chip = (text: string) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  return button;
};
const press = (button: Element | null, group = list) => {
  for (const other of group.children) other.setAttribute("aria-pressed", String(other === button));
};
for (const [label, start, length] of samples) {
  const button = chip(label);
  button.onclick = () => {
    press(button);
    fill(complete(start, length));
  };
  list.append(button);
  if (createSample(lang).number.replaceAll(" ", "") === complete(start, length)) press(button);
}

function fill(number: string) {
  const values = {
    number: detect(number).formatted,
    name: typed.name || say.sampleName,
    expiry: typed.expiry || (/^6037/.test(number) ? "1408/06" : "12/29"),
    cvc: typed.cvc || "123",
    // Not a real account: the check digits are wrong.
    iban: typed.iban ?? (/^6037/.test(number) ? "IR00 0170 0000 0000 1234 5678 90" : ""),
  };
  for (const name of fields) input(name).value = values[name];
  void show(values);
}
fill(createSample(lang).number);

// One number in many forms, with a card of its own next to them.
const any = $<HTMLInputElement>("#any");
const formats = $("#formats");
const written = createCard("#written", { locale: lang, name: say.sampleName, expiry: "12/29" });
let reads = 0;
async function read(text: string) {
  const turn = ++reads;
  written.update({ number: text });
  $("#cleaned").textContent = `cleanNumber(${JSON.stringify(text)})\n// ${JSON.stringify(cleanNumber(text))}`;
  const bank = await loadBank(text).catch(() => null);
  if (turn === reads) written.update({ bank });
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
  const button = chip(text);
  button.onclick = () => {
    press(button, formats);
    any.value = text;
    void read(text);
  };
  formats.append(button);
}
any.addEventListener("input", () => {
  press(null, formats);
  void read(any.value);
});

// A few cards from around the world. The page of the banks has the others.
const grid = $("#grid");
const featured =
  "chase:414720 nubank:516220 revolut:404443 hsbc:401039 sbi:607431 melli:603799 icbc:622202 wise:410558 gtbank:539983 alrajhi:458456 commbank:402280 bunq:511580 rakuten:525023 garanti:401738 monzo:535522"
    .split(" ")
    .map((item) => item.split(":") as [id: string, start: string]);
type Item = { name: string; about: string; code: string; options: CardOptions };
const groups: (() => Promise<Item[]>)[] = [
  async () =>
    (await Promise.all(featured.map(([id]) => loadBankById(id)))).flatMap((bank, i) =>
      bank
        ? [
            {
              name: bank.names[lang] ?? bank.names.en,
              about: bank.country ? place(bank.country) : "",
              code: `await loadBankById('${bank.id}')`,
              options: { number: featured[i]![1] + "******4821", bank },
            },
          ]
        : [],
    ),
  async () =>
    networks.map((network) => {
      const first = network.starts[0];
      const start = String((typeof first === "object" ? first[0] : first) ?? "");
      return {
        name: network.name,
        about: "",
        code: `createCard('#card', { network: '${network.id}' })`,
        options: { number: start && complete(start, network.lengths[0]), network: network.id },
      };
    }),
];
const tabs = [...document.querySelectorAll<HTMLButtonElement>("#tabs button")];
async function open(index: number) {
  press(tabs[index]!, $("#tabs"));
  const items = await groups[index]!();
  if (tabs[index]!.getAttribute("aria-pressed") !== "true") return;
  grid.replaceChildren(
    ...items.map(({ name, about, code, options }) => {
      const button = chip("");
      button.setAttribute("aria-label", name);
      const all = { locale: lang, name: say.sampleName, expiry: "12/29", ...options };
      createCard(button, all);
      button.onclick = () => enlarge(all, name, [about], code);
      return button;
    }),
  );
}
tabs.forEach((tab, i) => (tab.onclick = () => void open(i)));

// The search opens another page, and its address gets the first digits of a number at most.
$(".search").addEventListener("submit", () => {
  const field = $<HTMLInputElement>(".search input");
  const digits = cleanNumber(field.value);
  if (/\d{7}/.test(digits)) field.value = digits.slice(0, 6);
});

// The rest of the page is drawn when the reader comes near it.
const near = (element: Element, start: () => void) =>
  new IntersectionObserver(
    (entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      start();
    },
    { rootMargin: "600px" },
  ).observe(element);
near(grid, () => void open(0));
near(formats, () => (formats.firstElementChild as HTMLElement).click());
