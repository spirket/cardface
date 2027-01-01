import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium, expect, firefox, webkit, type Browser, type Page } from "@playwright/test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createSSRApp, h } from "vue";
import { renderToString as renderVue } from "vue/server-renderer";
import { loadBankById } from "../dist/banks/index.js";
import { Card as ReactCard } from "../dist/react.js";
import { Card as VueCard } from "../dist/vue.js";
import { serve } from "../site/serve.ts";

const server = serve();
let browser: Browser;
let url: string;
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("The server has no port.");
  url = `http://127.0.0.1:${address.port}/`;
  const engine = { chromium, firefox, webkit }[process.env.BROWSER ?? "chromium"];
  if (!engine) throw new Error("BROWSER is chromium, firefox or webkit.");
  browser = await engine.launch({ executablePath: process.env.CHROMIUM_PATH });
});
after(async () => {
  await browser?.close();
  server.close();
});

async function open(path: string | null = "", width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("ERR_")) errors.push(message.text());
  });
  // Nothing but the site itself, so that a request with a number in it would show.
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url() + (request.postData() ?? "")));
  if (path !== null) await page.goto(url + path);
  return { page, errors, requests };
}

const apps: Record<string, string> = {
  React: `
    import { createElement as h, useState } from "react";
    import { createRoot } from "react-dom/client";
    import { Card, useBank } from "./dist/react.js";
    function App() {
      const [number, setNumber] = useState("");
      const [focused, setFocused] = useState(null);
      const bank = useBank(number);
      return h("form", null,
        h(Card, { number, focused, bank, id: "it", className: "mine", style: { opacity: 0.9 } }),
        h("input", { id: "number", value: number, onChange: (e) => setNumber(e.target.value) }),
        h("input", { id: "cvc", onFocus: () => setFocused("cvc"), onBlur: () => setFocused(null) }));
    }
    createRoot(document.body.appendChild(document.createElement("div"))).render(h(App));`,
  Vue: `
    import { createApp, h, ref } from "vue";
    import { Card, useBank } from "./dist/vue.js";
    createApp({ setup() {
      const number = ref(""), focused = ref(null), bank = useBank(number);
      return () => h("form", [
        h(Card, { number: number.value, focused: focused.value, bank: bank.value, id: "it", class: "mine", style: { opacity: 0.9 } }),
        h("input", { id: "number", value: number.value, onInput: (e) => (number.value = e.target.value) }),
        h("input", { id: "cvc", onFocus: () => (focused.value = "cvc"), onBlur: () => (focused.value = null) })]);
    } }).mount(document.body.appendChild(document.createElement("div")));`,
  JavaScript: `
    import { createCard } from "./dist/index.js";
    import { loadBank } from "./dist/banks/index.js";
    document.body.innerHTML = '<form><input id="number"><input id="cvc"></form>';
    const card = createCard("form"), input = document.querySelector("#number"), cvc = document.querySelector("#cvc");
    card.element.id = "it"; card.element.classList.add("mine"); card.element.style.opacity = 0.9;
    input.oninput = async () => { const number = input.value; card.update({ number }); const bank = await loadBank(number); if (number === input.value) card.update({ bank }); };
    cvc.onfocus = () => card.update({ focused: "cvc" }); cvc.onblur = () => card.update({ focused: null });`,
};

const define = {
  "process.env.NODE_ENV": '"development"',
  __VUE_OPTIONS_API__: "false",
  __VUE_PROD_DEVTOOLS__: "false",
  __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
};

/** Opens an application from files of its own, as a real one is, with a hold on the ones it loads later. */
async function deploy(contents: string, policy = "", body = "") {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: "." },
    bundle: true,
    splitting: true,
    format: "esm",
    outdir: "/",
    write: false,
    define,
  });
  const files = new Map(outputFiles.map((file) => [file.path.replaceAll("\\", "/"), file.text]));
  const { page, errors } = await open(null);
  let held: Promise<void> | undefined;
  await page.route("http://shop.test/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/")
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        headers: policy ? { "content-security-policy": policy } : {},
        body: `<!doctype html><link rel="stylesheet" href="/style.css"><body>${body}<script type="module" src="/stdin.js"></script>`,
      });
    if (pathname === "/style.css") return route.fulfill({ path: "dist/style.css" });
    await held;
    return route.fulfill({ contentType: "text/javascript", body: files.get(pathname) ?? "" });
  });
  await page.goto("http://shop.test/");
  const hold = () => {
    let release!: () => void;
    held = new Promise((resolve) => (release = resolve));
    return release;
  };
  return { page, errors, hold };
}

async function run(page: Page, contents: string) {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: "." },
    bundle: true,
    format: "iife",
    write: false,
    logLevel: "silent",
    define,
  });
  await page.setContent("<!doctype html><body></body>");
  await page.addStyleTag({ path: "dist/style.css" });
  await page.addScriptTag({ content: outputFiles[0]!.text });
}

for (const [name, source] of Object.entries(apps))
  test(`${name} draws the card while the user types`, async () => {
    const { page, errors } = await open(null);
    await run(page, source);
    const card = page.locator(".cardface");
    await expect(card).toHaveAttribute("aria-label", "Bank card");
    await page.locator("#number").pressSequentially("5355220000000000");
    await expect(card).toHaveAttribute("data-bank", "monzo");
    await expect(card).toHaveAttribute("aria-label", "Monzo Mastercard, ending in 0000");
    await expect(page.locator(".cardface-digit")).toHaveCount(16);
    // The last bank must win, whatever order the files arrive in.
    await page.locator("#number").fill("6037990000000000");
    await expect(card).toHaveAttribute("data-bank", "melli");
    await expect(card).toHaveAttribute("data-network", "shetab");
    await page.locator("#number").fill("4111");
    await expect(card).not.toHaveAttribute("data-bank");
    await expect(card).toHaveAttribute("data-network", "visa");
    await page.locator("#cvc").focus();
    await expect(card).toHaveAttribute("data-flipped", "");
    await expect(page.locator(".cardface-front")).toBeHidden();
    await expect(page.locator(".cardface-back")).toBeVisible();
    await expect(page.locator("#it.cardface.mine")).toHaveCSS("opacity", "0.9");
    const box = (await card.boundingBox())!;
    assert.ok(Math.abs(box.width / box.height - 1.5852) < 0.02);
    assert.deepEqual(errors, []);
    await page.close();
  });

for (const name of ["React", "Vue"])
  test(`${name} drops the last bank while the next one loads`, async () => {
    const { page, errors, hold } = await deploy(apps[name]!);
    const card = page.locator(".cardface");
    await page.locator("#number").fill("603799");
    await expect(card).toHaveAttribute("data-bank", "melli");
    const release = hold();
    await page.locator("#number").fill("535522");
    await expect(card).toHaveAttribute("data-network", "mastercard");
    await expect(card).not.toHaveAttribute("data-bank");
    release();
    await expect(card).toHaveAttribute("data-bank", "monzo");
    assert.deepEqual(errors, []);
    await page.close();
  });

test("the card is whole under a strict content security policy", async () => {
  const policy = "default-src 'self'; img-src 'self' data:";
  const { page, errors } = await deploy(
    `import { createCard } from "./dist/index.js";
    createCard("#place", { number: "4111" }).update({ number: "3782", face: { ink: "#123456" } });`,
    policy,
    '<div id="place"></div>',
  );
  await expect(page.locator(".cardface")).toHaveCSS("color", "rgb(18, 52, 86)");
  await expect(page.locator(".cardface-art")).toHaveCSS("background-image", /^url\("data:image/);
  assert.deepEqual(errors, []);
  await page.close();
});

test("React and Vue take over the card of the server", async () => {
  const bank = await loadBankById("melli");
  const options = { number: "603799******1234", name: "سارا", expiry: "1408/06", locale: "fa", bank };
  const react = renderToString(createElement(ReactCard, options));
  const vue = await renderVue(createSSRApp({ render: () => h(VueCard, options) }));
  const { page, errors } = await deploy(
    `import { createElement } from "react";
    import { hydrateRoot } from "react-dom/client";
    import { createSSRApp, h } from "vue";
    import { Card as ReactCard } from "./dist/react.js";
    import { Card as VueCard } from "./dist/vue.js";
    const options = ${JSON.stringify(options)};
    hydrateRoot(document.querySelector("#react"), createElement(ReactCard, { ...options }));
    createSSRApp({ render: () => h(VueCard, options) }).mount("#vue");
    setTimeout(() => (document.title = "ready"), 200);`,
    "",
    `<div id="react">${react}</div><div id="vue">${vue}</div>`,
  );
  await expect(page).toHaveTitle("ready");
  await expect(page.locator(".cardface")).toHaveCount(2);
  assert.deepEqual(errors, []);
  await page.close();
});

for (const width of [320, 1280])
  for (const path of ["", "fa/", "docs/", "fa/docs/", "banks/", "fa/banks/"])
    test(`the page /${path} fits ${width} pixels`, async () => {
      const { page, errors } = await open(path, width);
      assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= width);
      assert.deepEqual(errors, []);
      await page.close();
    });

test("the demo shows cards, languages and the gallery, and sends no number", async () => {
  const { page, errors, requests } = await open();
  const card = page.locator("#card .cardface");
  await expect(card).toHaveAttribute("data-bank", "monzo");
  await page.getByRole("button", { name: "بانک ملی" }).first().click();
  await expect(card).toHaveAttribute("data-bank", "melli");
  await expect(card.locator(".cardface-iban")).toContainText("IR00");
  await page.locator("#mask").check();
  await expect(card.locator(".cardface-digit")).toHaveCount(8);
  await expect(card.locator(".cardface-iban")).not.toContainText("0170");
  await page.locator("#mask").uncheck();
  await page.selectOption("#locale", "fa");
  await expect(card).toHaveAttribute("dir", "rtl");
  await expect(card).toContainText("بانک ملی ایران");
  await page.locator("#number").fill("4147 2048 1516 2342");
  await expect(card).toHaveAttribute("data-bank", "chase");
  await expect(page.locator("#found")).toContainText("Chase");
  await expect(page.locator("#found")).toContainText("Visa");
  const written = page.locator("#written .cardface");
  for (const format of await page.locator("#formats button").all()) {
    await format.click();
    await expect(written).toHaveAttribute("data-bank", "chase");
    await expect(page.locator("#any")).toHaveValue((await format.textContent())!);
  }
  await expect(page.locator("#cleaned")).toContainText('// "414720******2342"');
  await page.locator("#grid").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Nubank" }).last().click();
  const large = page.locator("#large .cardface");
  await expect(large).toHaveAttribute("data-bank", "nubank");
  await page.locator("#turn").click();
  await expect(large).toHaveAttribute("data-flipped", "");
  await page.locator("#close").click();
  await page.getByRole("button", { name: "Networks" }).click();
  await expect(page.locator("#grid > button")).toHaveCount(25);
  await page.getByRole("button", { name: "Vue", exact: true }).click();
  await expect(page.locator("#code pre").nth(1)).toBeVisible();
  assert.ok(!requests.some((request) => /4147|1516/.test(request.replaceAll("%20", ""))));
  assert.deepEqual(errors, []);
  await page.close();
});

test("every bank can be found by name, country and first digits", async () => {
  const { page, errors } = await open("banks/");
  const count = page.locator("#count");
  const cards = page.locator("#grid > button");
  await expect(count).toHaveText("17,362 banks");
  await expect(cards.first().locator(".cardface")).toBeVisible();
  await page.locator("#search").fill("itau");
  await expect(cards.first()).toContainText("Itaú");
  for (const digits of ["4147-20", "۴۱۴۷۲۰", "4147_2099"]) {
    await page.locator("#search").fill(digits);
    await expect(count).toHaveText("1 bank");
    await expect(cards.first()).toContainText("Chase");
  }
  // The data has no country for this one.
  await page.locator("#search").fill("639233");
  await expect(count).toHaveText("1 bank");
  await expect(cards.first()).toContainText("Banco Espirito Santo");
  await page.locator("#search").fill("414720");
  await expect(cards.first()).toContainText("Chase");
  await cards.first().click();
  await expect(page.locator("#large .cardface")).toBeVisible();
  await expect(page.locator("#bank pre")).toHaveText("await loadBankById('chase')");
  await page.locator("#close").click();
  await page.locator("#search").fill("zzzz");
  await expect(cards).toHaveCount(0);
  await expect(page).toHaveURL(/\?q=zzzz$/);
  // A whole number stays out of the address.
  await page.locator("#search").fill("4147 2048 1516 2342");
  await expect(count).toHaveText("1 bank");
  await expect(page).toHaveURL(/\/banks\/$/);
  await page.locator("#reset").click();
  await expect(count).toHaveText("17,362 banks");
  assert.deepEqual(errors, []);
  await page.close();
});

test("the search of the home page opens the banks, and the guide shows its section", async () => {
  const { page, errors } = await open();
  // Firefox reports a list that is still loading when the reader leaves, here and below. The home page
  // loads its list when the reader comes near it.
  const loaded = async () => {
    await page.locator("#tabs").scrollIntoViewIfNeeded();
    await expect(page.locator("#grid > button").first()).toBeVisible();
  };
  await loaded();
  await page.locator("main .search input").fill("4147-2048-1516-2342");
  await page.locator("main .search input").press("Enter");
  await expect(page).toHaveURL(/\?q=414720$/);
  await expect(page.locator("#grid > button").first()).toContainText("Chase");
  await page.goBack();
  await loaded();
  await page.locator("main .search input").fill("nubank");
  await page.locator("main .search input").press("Enter");
  await expect(page.locator("#search")).toHaveValue("nubank");
  await expect(page.locator("#grid > button").first()).toContainText("Nubank");
  await page.getByRole("link", { name: "Docs" }).click();
  await page.locator(".manual nav").getByText("Styling").click();
  await expect(page.locator(".manual nav [aria-current]")).toHaveText("Styling");
  await expect(page.locator("#installation ~ .code pre:visible").first()).toHaveText(
    "npm install @spirket/cardface",
  );
  assert.deepEqual(errors, []);
  await page.close();
});
