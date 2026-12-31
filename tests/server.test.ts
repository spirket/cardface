import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createSSRApp, h } from "vue";
import { renderToString as renderVue } from "vue/server-renderer";
import { renderCard } from "../dist/index.js";
import { loadBankById } from "../dist/banks/index.js";
import { Card as ReactCard } from "../dist/react.js";
import { Card as VueCard } from "../dist/vue.js";

test("React, Vue and renderCard draw one card on the server", async () => {
  const options = {
    number: "603799******1234",
    name: "سارا",
    locale: "fa",
    iban: "IR062960000000100324200001",
    mask: true,
    bank: await loadBankById("melli"),
  };
  // Each has its own way to write quotes, spaces, and comments between texts.
  const plain = (html: string) =>
    html
      .replace(/<!--.*?-->/g, "")
      .replace(/ style="[^"]*"/g, "")
      .replace(/&#x27;|&#39;/g, "'")
      .replace(/\/>/g, ">")
      .replace(/=""/g, "")
      .replace(/<link[^>]*>/g, "");
  const expected = plain(renderCard(options));
  assert.equal(plain(renderToString(createElement(ReactCard, options))), expected);
  assert.equal(plain(await renderVue(createSSRApp({ render: () => h(VueCard, options) }))), expected);
});
