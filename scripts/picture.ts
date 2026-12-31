// Draws site/cards.png: node scripts/picture.ts, after npm run build.
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { renderCard, type CardOptions } from "../dist/index.js";
import { loadBankById } from "../dist/banks/index.js";

const cards: [string | null, CardOptions][] = [
  // The three that everyone knows, then banks from around the world.
  [null, { number: "4111111111111111", name: "Alex Morgan", expiry: "12/29" }],
  [null, { number: "5555555555554444", name: "Marie Dupont", expiry: "08/30" }],
  [null, { number: "378282246310005", name: "Alex Morgan", expiry: "04/30", cvc: "2048" }],
  ["chase", { number: "4147204815162342", name: "Emma Carter", expiry: "10/29" }],
  ["nubank", { number: "5162204815162342", name: "Ana Souza", expiry: "11/29", locale: "pt" }],
  ["melli", { number: "6037994815162342", name: "سارا محمدی", expiry: "1408/06", cvc: "2048", locale: "fa" }],
  ["icbc", { number: "6222024815162343", name: "王小明", expiry: "09/31", locale: "zh" }],
  ["alrajhi", { number: "4584564815162342", name: "ليلى حسن", expiry: "06/30", locale: "ar" }],
  [
    "sbi",
    { number: "6074314815162342", name: "Priya Sharma", expiry: "08/30", locale: "hi", digits: "deva" },
  ],
];
const html: string[] = [];
for (const [id, options] of cards)
  html.push(renderCard({ ...options, bank: id ? await loadBankById(id) : null }));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: 1280, height: 850 }, deviceScaleFactor: 1.5 });
await page.setContent(
  `<!doctype html><style>${readFileSync("dist/style.css", "utf8")}body{margin:0;height:850px;overflow:hidden;background:#f4f3ef}main{display:grid;grid-template-columns:repeat(3,390px);gap:26px;width:1222px;margin:30px 0 0 29px}*{animation:none!important}</style><main>${html.join("")}</main>`,
);
await page.waitForTimeout(400);
await page.screenshot({ path: "site/cards.png" });
await browser.close();
