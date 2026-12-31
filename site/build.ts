import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { codeBox, markdown } from "./markdown.ts";
import { listBanks } from "./list.ts";
import { words } from "./words.ts";
import { createSample } from "./samples.ts";
import { defineBank, renderCard, type CardOptions } from "../dist/index.js";
import { loadBank, loadBankById } from "../dist/banks/index.js";

const base = "https://spirket.github.io/cardface/";
const spirket = "https://spirket.github.io";
rmSync("site-dist", { recursive: true, force: true });
mkdirSync("site-dist", { recursive: true });
execFileSync("npm", ["pack", "--ignore-scripts", "--silent", "--pack-destination", "site-dist"]);
await build({
  entryPoints: ["site/main.ts", "site/banks.ts", "site/docs.ts"],
  outdir: "site-dist",
  chunkNames: "chunks/[name]-[hash]",
  format: "esm",
  splitting: true,
  bundle: true,
  minify: true,
});
const core = await build({
  stdin: { contents: 'export { createCard } from "./dist/index.js"', resolveDir: "." },
  minify: true,
  bundle: true,
  write: false,
  format: "esm",
});
const size = (gzipSync(core.outputFiles[0]!.contents).length / 1024).toFixed(1);
for (const file of ["page.css", "mark.svg", "cards.png"]) copyFileSync("site/" + file, "site-dist/" + file);
copyFileSync("dist/style.css", "site-dist/style.css");
const banks = await listBanks();
writeFileSync("site-dist/banks.json", JSON.stringify(banks));
const { version } = JSON.parse(readFileSync("package.json", "utf8"));

const persian = (text: string) => text.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]!).replace(".", "٫");
const draw = async (options: CardOptions) =>
  renderCard({ bank: await loadBank(String(options.number)), ...options });
const escape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
// The banks as text, for readers and search engines that don't run the search: every country with
// its number of banks, the banks that have a look of their own, and a few others where those are few.
// Two banks of the data have no country, and the site counts 217 without them.
const countries = new Map<string, typeof banks>();
for (const bank of banks)
  if (/^[A-Z]{2}$/.test(bank[0])) countries.set(bank[0], [...(countries.get(bank[0]) ?? []), bank]);
const directory = (lang: "en" | "fa", more: string) => {
  const place = new Intl.DisplayNames([lang], { type: "region" });
  const number = new Intl.NumberFormat(lang);
  return [...countries]
    .map(([code, rows]) => [place.of(code)!, code, rows] as const)
    .sort((a, b) => a[0].localeCompare(b[0], lang))
    .map(([name, code, rows]) => {
      const own = rows.filter((row) => row[3]);
      const shown = own.length < 5 ? rows.slice(0, 5) : own;
      // The Persian names are only on the banks of Iran, as in the list below.
      const names = shown.map((row) => row[2].split("|").at(lang === "fa" && code === "IR" ? -1 : 0)!);
      const rest = rows.length - shown.length;
      return `<div><dt>${name} <small>${number.format(rows.length)}</small></dt><dd>${names.map((bank) => `<bdi>${escape(bank)}</bdi>`).join(lang === "fa" ? "، " : ", ")}${rest ? ` ${more.replace("{n}", number.format(rest))}` : ""}</dd></div>`;
    })
    .join("");
};
const attribute = (text: string) => text.replaceAll('"', "&quot;");

for (const lang of ["en", "fa"] as const) {
  const t = words[lang];
  const readme = readFileSync(lang === "en" ? "README.md" : "README.fa.md", "utf8");
  const drawn = (...cards: Promise<string>[]) => Promise.all(cards).then((all) => all.join(""));
  // The cards of the examples in the guide, with the same options.
  const { html, headings, blocks } = markdown(readme, t.copy, {
    "saved-cards": await drawn(
      draw({ number: "535522******1234", name: "Alex Morgan", expiry: "08/29" }),
      draw({ number: "************1234", network: "visa", bank: await loadBankById("chase") }),
    ),
    "iban-and-mask": await drawn(
      ...[false, true].map((mask) =>
        draw({
          number: "6037991899731234",
          iban: "IR062960000000100324200001",
          name: lang === "fa" ? "سارا محمدی" : "Sara Mohammadi",
          locale: lang,
          mask,
        }),
      ),
    ),
    languages: await drawn(
      draw({ number: "6037991899731234", name: "سارا محمدی", expiry: "1408/06", locale: "fa" }),
      draw({
        number: "4111111111111111",
        name: "Marie Dupont",
        expiry: "12/29",
        locale: "fr-CA",
        bank: null,
      }),
    ),
    "your-own-card": await drawn(
      draw({
        number: "4111111111111111",
        bank: defineBank({
          id: "acme",
          names: { en: "Acme Pay", de: "Acme Pay Deutschland" },
          face: { colors: ["#10233f", "#06101f"], art: "waves", accents: ["#ff7a45", "#3f7bff"] },
        }),
      }),
    ),
    "server-rendering": await drawn(draw({ number: "603799******1234", locale: "fa" })),
  });
  const folder = lang === "en" ? "" : "fa/";

  const page = (path: string, title: string, description: string, body: string, script = "") => {
    const here = folder + path;
    const up = "../".repeat(here.split("/").length - 1) || "./";
    const home = up + folder;
    const link = (to: string, text: string) =>
      `<a href="${home}${to}"${to === path ? ' aria-current="page"' : ""}>${text}</a>`;
    const other = `${up}${lang === "en" ? "fa/" : ""}${path}`;
    mkdirSync("site-dist/" + here, { recursive: true });
    writeFileSync(
      `site-dist/${here}index.html`,
      `<!doctype html>
<html lang="${lang}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${attribute(description)}">
<link rel="canonical" href="${base}${here}">
<link rel="alternate" hreflang="en" href="${base}${path}">
<link rel="alternate" hreflang="fa" href="${base}fa/${path}">
<link rel="alternate" hreflang="x-default" href="${base}${path}">
<meta property="og:type" content="website">
<meta property="og:url" content="${base}${here}">
<meta property="og:title" content="${attribute(title)}">
<meta property="og:description" content="${attribute(description)}">
<meta property="og:image" content="${base}cards.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareSourceCode",
        name: "Cardface",
        url: base,
        codeRepository: "https://github.com/spirket/cardface",
        programmingLanguage: "TypeScript",
        runtimePlatform: ["React", "Vue", "JavaScript"],
      })}</script>
<link rel="icon" href="${up}mark.svg">
<link rel="stylesheet" href="${up}style.css">
<link rel="stylesheet" href="${up}page.css">
${script ? `<script type="module" src="${up}${script}.js"></script>` : ""}
<script src="${spirket}/assets/packages-menu.js" defer></script>
</head>
<body>
<header>
<div class="names"><a class="by" href="${spirket}/${folder}">Spirket</a><a class="brand" href="${home}"><img src="${up}mark.svg" width="34" height="34" alt="">Cardface</a></div>
<nav>${link("banks/", t.banks)}${link("docs/", t.docs)}<a href="https://github.com/spirket/cardface">GitHub</a><spirket-packages lang="${lang}" current="cardface"><a href="${spirket}/${folder}packages/">${t.packages}</a></spirket-packages></nav>
<a class="other" href="${other}" lang="${t.other}" hreflang="${t.other}">${t.otherName}</a>
</header>
${body}
<footer><span>${t.foot}</span><span dir="ltr"><a href="https://www.npmjs.com/package/@spirket/cardface">npm</a> · <a href="https://github.com/spirket/cardface">GitHub</a> · Cardface ${version}</span></footer>
</body>
</html>
`,
    );
  };

  const input = (id: string, label: string, more: string) =>
    `<label class="${id}">${label}<input id="${id}" autocomplete="off" spellcheck="false" ${more}></label>`;
  const code = blocks.filter((block) => ["tsx", "vue", "js"].includes(block.language)).slice(0, 3);
  const names = ["React", "Vue", "JavaScript"];
  const dialog = `<dialog id="bank" aria-labelledby="bank-name"><button type="button" id="close" aria-label="${t.close}">×</button><div id="large"></div><div class="named"><div><h2 id="bank-name"></h2><p id="bank-about"></p></div><button type="button" id="turn">${t.back}</button></div>${codeBox([""], [], t.copy)}</dialog>`;
  const first = createSample(lang);
  page(
    "",
    t.title,
    t.description,
    `<main>
<section class="hero">
<div class="intro"><h1>${t.h1}<span class="what">${t.what}</span></h1><p>${t.lead}</p></div>
<div class="demo">
<div id="card">${await draw({ ...first, name: t.sampleName, locale: lang, network: null })}</div>
<b id="try">${t.samples}</b><div id="samples" class="chips" role="group" aria-labelledby="try"></div>
<form onsubmit="return false">
${input("number", t.number, 'inputmode="numeric" maxlength="40" dir="ltr"')}
<dl id="found"><div><dt>${t.bank}</dt><dd></dd></div><div><dt>${t.network}</dt><dd></dd></div><div><dt>${t.country}</dt><dd></dd></div><div><dt>${t.check}</dt><dd></dd></div></dl><p id="note">${t.checkNote}</p>
${input("name", t.name, 'maxlength="40" dir="auto"')}
${input("expiry", t.expiry, 'maxlength="9" dir="ltr"')}
${input("cvc", t.cvc, 'inputmode="numeric" maxlength="4" dir="ltr"')}
${input("iban", t.iban, 'maxlength="50" dir="ltr"')}
<label class="mask"><input id="mask" type="checkbox"> ${t.mask}</label>
<label class="language">${t.language}<select id="locale"></select></label>
</form>
</div>
<div class="start">${codeBox(["npm install @spirket/cardface"], [], t.copy)}<p class="buttons"><a class="button main" href="docs/">${t.read}</a><a class="button" href="banks/">${t.seeBanks}</a></p><p class="facts">${t.facts.replace("{{size}}", lang === "fa" ? persian(size) : size)}</p></div>
</section>
<section id="cards">
<h2>${t.galleryTitle}</h2><p>${t.galleryText}</p>
<form class="search" role="search" action="banks/"><input name="q" type="search" placeholder="${t.banksSearch}" aria-label="${t.banksSearch}" autocomplete="off" spellcheck="false" dir="auto"><button class="main">${t.searchButton}</button></form>
<div id="tabs" class="chips" role="group" aria-label="${t.galleryTitle}">${[t.tabs[1], t.tabs[0]].map((tab, i) => `<button type="button" aria-pressed="${i === 0}">${tab}</button>`).join("")}</div>
<div id="grid"></div>
</section>
<section id="writing">
<div><h2>${t.ways}</h2><p>${t.waysText}</p><div id="formats" class="chips" role="group" aria-label="${t.ways}" dir="ltr"></div></div>
<div class="written"><div id="written"></div><label>${t.waysInput}<input id="any" dir="ltr" autocomplete="off" spellcheck="false" maxlength="60"></label><pre id="cleaned" dir="ltr"></pre></div>
</section>
<section id="code">
<div><h2>${t.codeTitle}</h2><p>${t.codeText}</p><a class="button" href="docs/">${t.more}</a></div>
${codeBox(
  code.map((block) => block.html),
  names,
  t.copy,
  t.codeTitle,
)}
</section>
</main>${dialog}`,
    "main",
  );
  page(
    "banks/",
    t.banksTitle,
    t.banksDescription,
    `<main class="banks">
<h1>${t.banks}</h1><p>${t.banksText}</p>
<form class="tools" role="search" onsubmit="return false"><input id="search" type="search" placeholder="${t.banksSearch}" aria-label="${t.banksSearch}" autocomplete="off" spellcheck="false" dir="auto"><select id="country" aria-label="${t.country}"><option value="">${t.allCountries}</option></select><label class="own"><input id="own" type="checkbox"> ${t.own}</label></form>
<div class="counted"><p id="count" role="status"></p><button type="button" id="reset" hidden>${t.reset}</button></div>
<details class="list"><summary>${t.byCountry}</summary><dl>${directory(lang, t.andMore)}</dl></details>
<div id="grid"></div><div id="more"></div>
</main>${dialog}`,
    "banks",
  );
  const links = headings.map((h) => `<a href="#${h.id}">${h.text}</a>`).join("");
  page(
    "docs/",
    `${t.docs} · Cardface`,
    t.description,
    `<main class="manual"><details class="contents"><summary>${t.contents}</summary>${links}</details><nav aria-label="${t.contents}">${links}</nav><article>${html}</article></main>`,
    "docs",
  );
}
writeFileSync(
  "site-dist/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    ["", "banks/", "docs/", "fa/", "fa/banks/", "fa/docs/"]
      .map((path) => `<url><loc>${base}${path}</loc></url>`)
      .join("") +
    "</urlset>",
);
// llms.txt lists the pages for language models, as https://llmstxt.org describes.
writeFileSync(
  "site-dist/llms.txt",
  `# Cardface

> Bank cards for React, Vue and plain JavaScript. It finds the network and the bank of a card number while the user types, and draws the card in the colors of the bank: 25 networks, ${banks.length.toLocaleString("en")} banks in ${countries.size} countries and 37 languages. The number never leaves the page. MIT license.

Install it with \`npm install @spirket/cardface\`. React uses \`@spirket/cardface/react\`, Vue uses \`@spirket/cardface/vue\`, and all need \`@spirket/cardface/style.css\`.

## The guide

- [The whole guide in one Markdown file](https://raw.githubusercontent.com/spirket/cardface/main/README.md)
- [Documentation](${base}docs/): installation, React, Vue, JavaScript, every option, languages and your own bank cards
- [All the banks](${base}banks/): the banks of each country, with a search by name, country or first digits

## The guide in Persian

- [The whole guide in one Markdown file](https://raw.githubusercontent.com/spirket/cardface/main/README.fa.md)
- [مستندات](${base}fa/docs/)
- [همه‌ی بانک‌ها](${base}fa/banks/)

## Source

- [Repository](https://github.com/spirket/cardface)
- [npm](https://www.npmjs.com/package/@spirket/cardface)
`,
);
console.log("Cardface", version, "·", size, "KB after gzip");
