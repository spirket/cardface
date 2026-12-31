import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { markdown } from "./markdown.ts";
import { words } from "./words.ts";

const base = "https://spirket.github.io/cardface/";
const spirket = "https://spirket.github.io";
rmSync("site-dist", { recursive: true, force: true });
mkdirSync("site-dist", { recursive: true });
execFileSync("npm", ["pack", "--ignore-scripts", "--silent", "--pack-destination", "site-dist"]);
await build({
  entryPoints: ["site/main.ts"],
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
const { version } = JSON.parse(readFileSync("package.json", "utf8"));

const persian = (text: string) => text.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]!).replace(".", "٫");
const attribute = (text: string) => text.replaceAll('"', "&quot;");

for (const lang of ["en", "fa"] as const) {
  const t = words[lang];
  const readme = readFileSync(lang === "en" ? "README.md" : "README.fa.md", "utf8");
  const { html, headings, blocks } = markdown(readme);
  const folder = lang === "en" ? "" : "fa/";

  const page = (path: string, title: string, description: string, body: string, script: boolean) => {
    const here = folder + path;
    const up = "../".repeat(here.split("/").length - 1) || "./";
    const home = up + folder;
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
${script ? `<script type="module" src="${up}main.js"></script>` : ""}
<script src="${spirket}/assets/packages-menu.js" defer></script>
</head>
<body>
<header>
<div class="names"><a class="by" href="${spirket}/${folder}">Spirket</a><a class="brand" href="${home}"><img src="${up}mark.svg" width="34" height="34" alt="">Cardface</a></div>
<nav><a href="${home}#cards">${t.cards}</a><a href="${home}docs/">${t.docs}</a><a href="https://www.npmjs.com/package/@spirket/cardface">npm</a><a href="https://github.com/spirket/cardface">GitHub</a><spirket-packages lang="${lang}" current="cardface"><a href="${spirket}/${folder}packages/">${t.packages}</a></spirket-packages><a href="${other}" lang="${t.other}" hreflang="${t.other}">${t.otherName}</a></nav>
</header>
${body}
<footer><span>${t.foot}</span><span dir="ltr">Cardface ${version}</span></footer>
</body>
</html>
`,
    );
  };

  const input = (id: string, label: string, more: string) =>
    `<label class="${id}">${label}<input id="${id}" autocomplete="off" spellcheck="false" ${more}></label>`;
  const code = blocks.filter((block) => ["tsx", "vue", "js"].includes(block.language)).slice(0, 3);
  const names = ["React", "Vue", "JavaScript"];
  page(
    "",
    t.title,
    t.description,
    `<main>
<section class="hero">
<div class="intro"><h1>${t.h1}</h1><p>${t.lead}</p><pre class="install" dir="ltr">npm install @spirket/cardface</pre><p class="facts">${t.facts.replace("{{size}}", lang === "fa" ? persian(size) : size)}</p></div>
<div class="demo">
<div id="card"></div>
<form onsubmit="return false">
${input("number", t.number, 'inputmode="numeric" maxlength="30" dir="ltr"')}
${input("name", t.name, 'maxlength="40" dir="auto"')}
${input("expiry", t.expiry, 'maxlength="9" dir="ltr"')}
${input("cvc", t.cvc, 'inputmode="numeric" maxlength="4" dir="ltr"')}
<label class="language">${t.language}<select id="locale"></select></label>
</form>
</div>
<div class="try"><b id="try">${t.samples}</b><div id="samples" role="group" aria-labelledby="try"></div></div>
</section>
<section id="cards">
<h2>${t.galleryTitle}</h2><p>${t.galleryText}</p>
<div class="tools"><div id="tabs" role="group" aria-label="${t.cards}">${t.tabs.map((tab, i) => `<button type="button" aria-pressed="${i === 1}">${tab}</button>`).join("")}</div><input id="search" type="search" placeholder="${t.search}" aria-label="${t.search}"></div>
<div id="grid"></div><p id="none" hidden>${t.none}</p>
</section>
<section id="code">
<div><h2>${t.codeTitle}</h2><p>${t.codeText}</p><a class="button" href="docs/">${t.more}</a></div>
<div class="code"><div class="picker" dir="ltr"><div role="group" aria-label="${t.codeTitle}">${names.map((name, i) => `<button type="button" data-code="code-${i}" aria-pressed="${i === 0}">${name}</button>`).join("")}</div><button type="button" id="copy">${t.copy}</button></div>${code.map((block, i) => `<pre id="code-${i}" dir="ltr"${i ? " hidden" : ""}>${block.html}</pre>`).join("")}</div>
</section>
</main>`,
    true,
  );
  page(
    "docs/",
    `${t.docs} · Cardface`,
    t.description,
    `<main class="manual"><nav aria-label="${t.docs}">${headings.map((h) => `<a href="#${h.id}">${h.text}</a>`).join("")}</nav><article>${html}</article></main>`,
    false,
  );
}
writeFileSync(
  "site-dist/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    ["", "docs/", "fa/", "fa/docs/"].map((path) => `<url><loc>${base}${path}</loc></url>`).join("") +
    "</urlset>",
);
console.log("Cardface", version, "·", size, "KB after gzip");
