# Cardface

Bank cards for React, Vue and plain JavaScript, in one npm package: `@spirket/cardface`. This file is for changing the package. To use it, read `README.md`.

## Layout

| Path | Has |
| --- | --- |
| `src/view.ts` | The card as plain data. React, Vue, the DOM and `renderCard` are all made from it |
| `src/index.ts`, `src/react.ts`, `src/vue.ts` | The entry points. They only turn that data into elements |
| `src/networks.ts` | The networks: first digits, lengths, and look |
| `src/art.ts` | The drawings behind the text, made from a few colors |
| `src/locales.ts`, `src/digits.ts` | The words of each language, and the digits of each script |
| `src/banks/known.ts`, `src/banks/iran.ts` | The banks with a look of their own |
| `src/banks/index.ts` | `loadBank`. The first digits of the Iranian banks are here |
| `src/banks/world/` | Every other bank. Made by `scripts/world.py`, with the names in `scripts/known.json` |
| `src/logos.ts`, `src/banks/logos*.ts` | SVGs from the open sets in `NOTICE` |
| `site/` | The site: a home page in two languages, and the documentation from the two READMEs |
| `tests/` | The core, the browser, the size, and a new project that installs the package |

## Checks

```sh
npm ci
npx playwright install --with-deps chromium
npm test
npm run consumer
```

## Rules

- No runtime dependencies. `tests/size.ts` has the size limits.
- The package is international. Iran is one country among the others in the guide, the site and the names.
- A new bank with its own look goes in `known.ts`, with a line in `known.json` for the names in the table, and then `scripts/world.py`.
- First digits come from a source, never from memory. A logo comes from a set with an open license, named in `NOTICE`. Without one, the name is written in text.
- The card number never leaves the page, and never goes to a log or an error.
- Text from the application is always plain text, never HTML.
- Write each change of the guide in `README.md` and `README.fa.md`, with the same headings in the same order.
- The site is published from `public/cardface/` of [spirket.github.io](https://github.com/spirket/spirket.github.io). After a change, run `npm run site` and copy `site-dist/` there without the `.tgz`.
- Don't publish, tag, or change a version without the maintainer.
