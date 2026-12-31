import { test } from "node:test";
import assert from "node:assert/strict";
import {
  arts,
  cleanNumber,
  defineBank,
  detect,
  inDigits,
  locales,
  networks,
  renderCard,
  toLatin,
} from "../dist/index.js";
import { loadBank, loadBankById, loadBankIds } from "../dist/banks/index.js";
import { world } from "../dist/banks/world/index.js";

// The numbers that the networks and payment services publish for tests.
const numbers: [string, string][] = [
  ["4111111111111111", "visa"],
  ["4222222222222", "visa"],
  ["5555555555554444", "mastercard"],
  ["2223003122003222", "mastercard"],
  ["378282246310005", "amex"],
  ["6011111111111117", "discover"],
  ["30569309025904", "diners"],
  ["3530111333300000", "jcb"],
  ["6759649826438453", "maestro"],
  ["6362970000457013", "elo"],
  ["6062826786276634", "hipercard"],
  ["5019717010103742", "dankort"],
  ["6703444444444449", "bancontact"],
];
for (const [number, id] of numbers)
  test(`${number} is ${id}`, () => {
    const found = detect(number);
    assert.equal(found.network?.id, id);
    assert.equal(found.valid, true);
    assert.equal(detect(number.slice(0, -1) + ((+number.at(-1)! + 1) % 10)).valid, false);
    assert.equal(found.formatted.replaceAll(" ", ""), number);
  });

test("reads and writes digits of any script", () => {
  for (const text of ["۴۱۱۱", "٤١١١", "४१११", "৪১১১", "๔๑๑๑", "４１１１"])
    assert.equal(toLatin(text), "4111");
  assert.equal(inDigits("4111", "arabext"), "۴۱۱۱");
  assert.equal(detect("۴۱۱۱ ۱۱۱۱-۱۱۱۱ ۱۱۱۱").valid, true);
});

test("waits until the first digits are enough", () => {
  assert.equal(detect("").network, null);
  assert.equal(detect("6").network, null);
  assert.equal(detect("60").network, null);
  assert.equal(detect("6011").network?.id, "discover");
  assert.equal(detect("34").network?.id, "amex");
  assert.equal(detect("67596498").network?.id, "maestro");
});

test("reads a number however it is written", () => {
  const number = "4111111111111111";
  for (const text of [
    "4111-1111-1111-1111",
    "4111_1111_1111_1111",
    "4111 1111 1111 1111",
    "4111.1111.1111.1111",
    "4111/1111/1111/1111",
    "4111,1111,1111,1111",
    "4111·1111·1111·1111",
    "4111–1111—1111−1111",
    "4111ـ1111ـ1111ـ1111",
    "4111--1111--1111--1111",
    "4111__1111__1111__1111",
    " 41 11-1111_1111  1111\n",
    "4111\u00a01111\u202f1111\u20091111",
    "\u202a4111\u200c1111\u200f1111\u200e1111\u202c",
    "４１１１－１１１１－１１１１－１１１１",
    "۴۱۱۱-۱۱۱۱_۱۱۱۱ ۱۱۱۱",
    "Visa: 4111 1111 1111 1111 exp 12/29",
    "شماره کارت: ۴۱۱۱-۱۱۱۱-۱۱۱۱-۱۱۱۱",
  ]) {
    const card = detect(text);
    assert.equal(card.number, number, text);
    assert.equal(card.formatted, "4111 1111 1111 1111", text);
    assert.equal(card.valid, true, text);
  }
  assert.equal(detect("Amex 3782-822463-10005").formatted, "3782 822463 10005");
});

test("tells hidden digits from separators", () => {
  for (const text of [
    "5355-22**-****-1234",
    "5355_22••_••••_1234",
    "5355 22XX XXXX 1234",
    "5355 22xx-xxxx 1234",
    "5355-22##-####-1234",
    "5355 22.. .... 1234",
    "5355 22__ ____ 1234",
    "5355-22-- ---- 1234",
  ])
    assert.equal(detect(text).formatted, "5355 22** **** 1234", text);
  // Still being typed.
  assert.equal(detect("4111--1111--1").number, "411111111");
  assert.equal(detect("4111 1___ ____ ____").number, "41111");
});

test("every number of every network survives any separator and script", () => {
  // The same "random" numbers each time.
  let seed = 7;
  const random = (limit: number) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % limit;
  const separators = ["", " ", "-", "_", ".", "/", " - ", "\u00a0", "\u200c", "–", "--"];
  const scripts = ["latn", "arab", "arabext", "deva", "thai", "fullwide"] as const;
  for (const network of networks)
    for (const start of network.starts)
      for (const length of network.lengths) {
        let number = String(typeof start === "number" ? start : start[1]);
        while (number.length < length) number += random(10);
        const groups = number.match(new RegExp(`.{1,${1 + random(6)}}`, "g"))!;
        const text = inDigits(
          groups.join(separators[random(separators.length)]),
          scripts[random(scripts.length)]!,
        );
        assert.equal(cleanNumber(text), number, text);
        assert.equal(detect(text).formatted.replaceAll(" ", ""), number, text);
      }
});

test("any text gives digits, and a card with closed elements", () => {
  let seed = 11;
  const random = (limit: number) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % limit;
  const characters = [..."0123456789۰۱xX*•-_./ abVisa\"<>&'\u0000😀\u200fـ"];
  for (let i = 0; i < 3000; i++) {
    const text = Array.from({ length: random(30) }, () => characters[random(characters.length)]).join("");
    const number = cleanNumber(text);
    assert.match(number, /^[0-9*]{0,19}$/);
    assert.equal(cleanNumber(number), number);
    const html = renderCard({ number: text, name: text, expiry: text, cvc: text });
    assert.equal(html.split("<").length, html.split(">").length, text);
  }
});

test("reads hidden digits", () => {
  const found = detect("411111XX XXXX 1111");
  assert.equal(found.number, "411111******1111");
  assert.equal(found.network?.id, "visa");
  assert.equal(found.valid, false);
  assert.equal(detect("************1111").network, null);
});

test("groups the digits as the card does", () => {
  assert.equal(detect("378282246310005").formatted, "3782 822463 10005");
  assert.equal(detect("30569309025904").formatted, "3056 930902 5904");
  assert.equal(detect("6212345678901232123").formatted, "6212 3456 7890 1232 123");
});

test("finds banks around the world", async () => {
  const banks: [string, string, string][] = [
    ["535522", "monzo", "GB"],
    ["414720", "chase", "US"],
    ["603799", "melli", "IR"],
    ["۶۲۱۹۸۶۱۹ ۰۰", "blu", "IR"],
    ["62198600", "saman", "IR"],
  ];
  for (const [number, id, country] of banks) {
    const bank = await loadBank(number);
    assert.equal(bank?.id, id, number);
    assert.equal(bank?.country, country);
  }
  const other = await loadBank("400022");
  assert.equal(other?.names.en, "Navy Federal Credit Union");
  assert.deepEqual(await loadBank("400022"), other);
  for (const number of ["", "53552", "******", "000000", null, undefined])
    assert.equal(await loadBank(number), null);
  assert.equal(await loadBankById("nobody"), null);
});

test("every file of the world can be read, and every bank with a look has one", async () => {
  const ids = await loadBankIds();
  assert.equal(new Set(ids).size, ids.length);
  let banks = 0;
  for (const load of Object.values(world)) {
    const [names, ranges] = (await load()).default;
    const list = names.split("|");
    banks += list.length;
    for (const name of list) if (name[2] === "~") assert.ok(ids.includes(name.slice(3)), name);
    for (const item of ranges.split(" ")) assert.ok(parseInt(item.split(",")[1]!, 36) < list.length);
  }
  for (const [start, load] of Object.entries(world)) {
    const [names, ranges] = (await load()).default;
    const list = names.split("|");
    let end = 0;
    for (const item of ranges.split(" ")) {
      const [range, place] = item.split(",");
      const [step, more = "0"] = range!.split(".");
      const low = end + parseInt(step!, 36);
      end = low + parseInt(more, 36);
      const name = list[parseInt(place!, 36)]!.slice(2);
      for (const prefix of [low, end]) {
        const bank = await loadBank(start + String(prefix).padStart(4, "0"));
        // The banks of Iran come from a list of their own.
        if (bank?.country !== "IR")
          assert.equal(name.startsWith("~") ? "~" + bank?.id : bank?.names.en, name);
      }
    }
  }
  assert.ok(banks > 17000);
  for (const id of ids) {
    const bank = (await loadBankById(id))!;
    assert.ok(!bank.face.art || arts.includes(bank.face.art), id);
    assert.ok(!bank.network || networks.some((network) => network.id === bank.network));
  }
});

test("text from the application is never HTML", () => {
  const html = renderCard({
    name: '<img src=x onerror="a">',
    number: "4111",
    expiry: '"><script>',
    cvc: "<b>",
  });
  assert.ok(!html.includes("<img src=x") && !html.includes("<script") && !html.includes("<b>"));
});

test("a screen reader gets the last four digits only", () => {
  const label = /aria-label="([^"]*)"/.exec(renderCard({ number: "4111111111111111" }))![1];
  assert.equal(label, "Visa, ending in 1111");
  assert.match(renderCard({ number: "4111111" }), /aria-label="Visa"/);
});

test("the card speaks each language, and any other gets English", () => {
  for (const locale of locales) assert.ok(renderCard({ locale }).length > 500);
  assert.match(renderCard({ locale: "fa-IR", expiry: "1408/06" }), /dir="rtl".*۱۴۰۸\/۰۶/);
  assert.match(renderCard({ locale: "zh-TW" }), /有效期限/);
  assert.match(renderCard({ locale: "constructor" }), /Full name/);
  assert.match(renderCard({ locale: "ar", number: "4111", digits: "latn" }), />4</);
});

test("reads the usual ways to write an expiry", () => {
  for (const expiry of ["1229", "12/29", "12 / 2029", "122029", "12-29"])
    assert.match(renderCard({ expiry }), />12\/29</, expiry);
  assert.match(renderCard({ expiry: "1" }), />1</);
  // The year is still being typed, or comes first.
  assert.match(renderCard({ expiry: "12202" }), />12\/202</);
  for (const expiry of ["140806", "1408/06"]) assert.match(renderCard({ expiry }), />1408\/06</);
});

test("the card turns for the code, unless the code is on the front", () => {
  const flipped = (html: string) => html.includes("data-flipped");
  assert.ok(flipped(renderCard({ number: "4111", focused: "cvc" })));
  assert.ok(!flipped(renderCard({ number: "3782", focused: "cvc" })));
  assert.ok(!flipped(renderCard({ number: "4111", focused: "cvc", flipped: false })));
});

test("takes a bank and a look of your own", () => {
  const acme = defineBank({ id: "acme", names: { en: "Acme" }, face: { colors: ["#123456"] } });
  const html = renderCard({ bank: acme, face: { colors: ["#654321"] } });
  assert.match(html, /data-bank="acme"/);
  assert.ok(html.includes("--cardface-base:#654321"));
  assert.ok(!decodeURIComponent(renderCard({ face: { art: "waves", accents: [] } })).includes("undefined"));
});
