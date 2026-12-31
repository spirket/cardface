# Cardface — bank cards for React, Vue and JavaScript

Cardface draws the bank card behind a card number. It finds the network and the bank while the user types, and the card takes their colors, logo and layout. It works in 37 languages, from left to right and from right to left, and has no runtime dependencies. [راهنمای فارسی](https://github.com/spirket/cardface/blob/main/README.fa.md)

[Website and demo](https://spirket.github.io/cardface/) · [npm](https://www.npmjs.com/package/@spirket/cardface) · [Documentation](https://spirket.github.io/cardface/docs/) · [Changelog](https://github.com/spirket/cardface/blob/main/CHANGELOG.md) · [Issues](https://github.com/spirket/cardface/issues)

[![Tests](https://github.com/spirket/cardface/actions/workflows/ci.yml/badge.svg)](https://github.com/spirket/cardface/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-14694b)](https://github.com/spirket/cardface/blob/main/LICENSE)
[![npm version](https://img.shields.io/npm/v/@spirket/cardface)](https://www.npmjs.com/package/@spirket/cardface)

[![Cards of banks and networks from many countries](https://raw.githubusercontent.com/spirket/cardface/main/site/cards.png)](https://spirket.github.io/cardface/)

Use it next to a payment form, so that people see that they typed the right card, or in a list of saved cards.

- 25 networks, such as Visa, Mastercard, UnionPay, RuPay, Mir, Troy, mada and Shetab.
- 17,363 banks in 217 countries. 169 of them, such as Chase, Monzo, Nubank, ICBC, SBI and Bank Melli, have a card in their own colors. The others get their name and a steady look.
- Numbers in any script, such as `4111`, `۴۱۱۱`, `٤١١١` and `४१११`, both typed and shown.
- The number never leaves the page. The list of banks is in the package, and only the part that a card needs is loaded.

## Installation

Choose one package manager.

```sh
npm install @spirket/cardface
pnpm add @spirket/cardface
yarn add @spirket/cardface
bun add @spirket/cardface
```

Import the stylesheet once in the application.

```ts
import '@spirket/cardface/style.css'
```

## React

`Card` draws the card, and `useBank` finds the bank of the number. It needs React 18 or newer.

```tsx
'use client'
import { useState } from 'react'
import { Card, useBank, type Field } from '@spirket/cardface/react'
import '@spirket/cardface/style.css'

export function CardForm() {
  const [number, setNumber] = useState('')
  const [name, setName] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const [focused, setFocused] = useState<Field | null>(null)
  const bank = useBank(number)

  return (
    <form onBlur={() => setFocused(null)}>
      <Card {...{ number, name, expiry, cvc, focused, bank }} />
      <input aria-label="Card number" autoComplete="cc-number" inputMode="numeric"
        value={number} onChange={(e) => setNumber(e.target.value)}
        onFocus={() => setFocused('number')} />
      <input aria-label="Name on card" autoComplete="cc-name"
        value={name} onChange={(e) => setName(e.target.value)}
        onFocus={() => setFocused('name')} />
      <input aria-label="Expiry" autoComplete="cc-exp" placeholder="MM/YY"
        value={expiry} onChange={(e) => setExpiry(e.target.value)}
        onFocus={() => setFocused('expiry')} />
      <input aria-label="Security code" autoComplete="cc-csc" inputMode="numeric"
        value={cvc} onChange={(e) => setCvc(e.target.value)}
        onFocus={() => setFocused('cvc')} />
    </form>
  )
}
```

The card turns over when `focused` is `'cvc'`. Cards with the code on the front, such as American Express and the Iranian ones, stay as they are.

## Vue

`useBank` takes a ref or a getter. It needs Vue 3.5 or newer.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Card, useBank, type Field } from '@spirket/cardface/vue'
import '@spirket/cardface/style.css'

const number = ref('')
const name = ref('')
const expiry = ref('')
const cvc = ref('')
const focused = ref<Field | null>(null)
const bank = useBank(number)
</script>

<template>
  <form @focusout="focused = null">
    <Card :number :name :expiry :cvc :focused :bank />
    <input v-model="number" aria-label="Card number" autocomplete="cc-number"
      inputmode="numeric" @focus="focused = 'number'" />
    <input v-model="name" aria-label="Name on card" autocomplete="cc-name"
      @focus="focused = 'name'" />
    <input v-model="expiry" aria-label="Expiry" autocomplete="cc-exp" placeholder="MM/YY"
      @focus="focused = 'expiry'" />
    <input v-model="cvc" aria-label="Security code" autocomplete="cc-csc"
      inputmode="numeric" @focus="focused = 'cvc'" />
  </form>
</template>
```

## Next.js

The form above works as it is, because it is a client component. A Server Component can also draw a card, such as a saved one. The card is then in the HTML of the page.

```tsx
// app/cards/page.tsx
import { Card } from '@spirket/cardface/react'
import { loadBank } from '@spirket/cardface/banks'
import '@spirket/cardface/style.css'

export default async function CardsPage() {
  const number = '603799******1234'
  return <Card number={number} bank={await loadBank(number)} />
}
```

In a Server Component, import functions such as `detect`, `cleanNumber` and `renderCard` from `@spirket/cardface`, and not from `/react`. `useBank` works only in a client component.

## Nuxt

Add the stylesheet to the Nuxt config. The form above works as it is, without `<ClientOnly>` or a plugin.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  css: ['@spirket/cardface/style.css'],
})
```

When the number is already known, such as for a saved card, load the bank with `useAsyncData`. The card is then in the HTML of the page.

```vue
<!-- app/pages/cards.vue -->
<script setup lang="ts">
import { Card } from '@spirket/cardface/vue'
import { loadBank } from '@spirket/cardface/banks'

const number = '603799******1234'
const { data: bank } = await useAsyncData('card-bank', () => loadBank(number))
</script>

<template>
  <Card :number="number" :bank="bank" />
</template>
```

## Plain JavaScript

`createCard` puts a card in an element. `update` changes the options that you give it and keeps the rest.

```js
import { createCard } from '@spirket/cardface'
import { loadBank } from '@spirket/cardface/banks'
import '@spirket/cardface/style.css'

const card = createCard('#card')
const input = document.querySelector('#number')

input.addEventListener('input', async () => {
  const number = input.value
  card.update({ number })
  const bank = await loadBank(number)
  if (input.value === number) card.update({ bank })
})

// card.destroy() takes it off the page.
```

## The bank of a card

`loadBank` needs the first six digits. It returns a promise of the bank, or of `null` when the digits are too few or not in the list.

```ts
import { loadBank, loadBankById, loadBankIds } from '@spirket/cardface/banks'

const bank = await loadBank('5355 2200 0000 0000')
bank?.id // 'monzo'
bank?.names.en // 'Monzo'
bank?.country // 'GB'

await loadBankById('nubank') // when your own data has the bank
await loadBankIds() // the 169 banks with a card in their own colors
```

The list is in 81 files, one for each first two digits, and your bundler loads the one that the card needs. The largest is about 50 KB after gzip. No service is asked. [All the banks](https://spirket.github.io/cardface/banks/) shows the card of each one, with a search by name, country and first digits.

Banks get and trade number ranges all the time, and no public list has every one of them. Use the bank for the look of the card, not for a decision about a payment.

## Saved cards

Put `*` or `•` in place of the hidden digits, as payment services give them. The first digits are enough for the network and the bank.

```tsx
<Card number="535522******1234" name="Alex Morgan" expiry="08/29" bank={bank} />
```

With only the last four digits, name the network and the bank yourself.

```ts
import { createCard } from '@spirket/cardface'
import { loadBankById } from '@spirket/cardface/banks'

createCard('#card', {
  number: '************1234',
  network: 'visa',
  bank: await loadBankById('chase')
})
```

## IBAN and hidden digits

`iban` shows the account above the card number. It can be the IBAN of any country, written in any way. In Iran it is the Sheba.

```tsx
<Card number="6037991899731234" iban="IR062960000000100324200001" name="Sara Mohammadi" bank={bank} />
```

`mask` hides the middle of the number and of the IBAN, so you can give the card the whole number and show a part of it. `true` leaves the first four and the last four. To choose, give the two counts.

```tsx
<Card number={number} iban={iban} bank={bank} mask />
<Card number={number} bank={bank} mask={[6, 4]} />
```

The hidden digits aren't in the HTML of the card either. The page still has them in your own data, so for a saved card, send only the masked number from the server.

## Languages and digits

`locale` sets the words, the direction, the digits and the name of the bank. A language without its own words gets English.

```tsx
<Card number="6037991899731234" name="سارا محمدی" expiry="1408/06" locale="fa" bank={bank} />
<Card number="4111111111111111" name="Marie Dupont" expiry="12/29" locale="fr-CA" />
```

Persian, Pashto, Arabic, Central Kurdish and Bengali cards have their own digits. `digits` changes that for any language, by the name of a Unicode numbering system.

```tsx
<Card number="4111111111111111" locale="ar" digits="latn" />
<Card number="6070000000000009" locale="hi" digits="deva" />
```

The languages are Arabic, Azerbaijani, Bengali, Central Kurdish, Chinese (simplified and traditional), Czech, Danish, Dutch, English, Finnish, French, German, Greek, Hebrew, Hindi, Hungarian, Indonesian, Italian, Japanese, Korean, Malay, Norwegian, Pashto, Persian, Polish, Portuguese, Romanian, Russian, Spanish, Swedish, Thai, Turkish, Ukrainian, Urdu, Uzbek and Vietnamese. `text` replaces any of the words.

```tsx
<Card locale="en" text={{ name: 'YOUR NAME', valid: 'Expires' }} />
```

## Your own card

Give a card of your own company the same type as the banks in the package.

```ts
import { createCard, defineBank } from '@spirket/cardface'

const acme = defineBank({
  id: 'acme',
  names: { en: 'Acme Pay', de: 'Acme Pay Deutschland' },
  face: {
    colors: ['#10233f', '#06101f'],
    art: 'waves',
    accents: ['#ff7a45', '#3f7bff']
  }
})

createCard('#card', { number: '4111111111111111', bank: acme })
```

`logo` takes an SVG as text. `currentColor` in it becomes the color of the text on the card. `face` on a card changes only a part of the look, such as `face={{ colors: ['#222', '#000'] }}`.

| Part of `face` | What it is |
|---|---|
| `colors` | One color, or a gradient from the top left to the bottom right. |
| `ink` | The color of the text. White by default. |
| `art` | The drawing: `arcs`, `bands`, `chevrons`, `discs`, `dots`, `facets`, `globe`, `glow`, `guilloche`, `hexagons`, `leaves`, `lines`, `peaks`, `rays`, `rosette`, `sails`, `skyline`, `stars`, `waves`, `stripes`, `curves`, `ribbons`, `patches`, `bars` or `forward`. |
| `accents` | The colors of the drawing. |
| `band`, `bandInk` | A strip behind the name of the bank, and the color of the text on it. |

## How a number can be written

The user can type or paste a number in any of these ways, and the card, the network and the bank are the same. Spaces, dashes, underscores, dots, slashes and invisible characters between the digits don't matter.

| Written as | On the card |
|---|---|
| `4111-1111-1111-1111` | `4111 1111 1111 1111` |
| `4111_1111_1111_1111` | `4111 1111 1111 1111` |
| `4111.1111.1111.1111` or `4111/1111/1111/1111` | `4111 1111 1111 1111` |
| `4111111111111111` or `41 11 1111-1111_1111` | `4111 1111 1111 1111` |
| `۴۱۱۱-۱۱۱۱-۱۱۱۱-۱۱۱۱` | `4111 1111 1111 1111` |
| `Visa: 4111 1111 1111 1111 exp 12/29` | `4111 1111 1111 1111` |
| `3782-822463-10005` | `3782 822463 10005` |
| `5355-22**-****-1234`, `5355 22XX XXXX 1234` or `5355 22__ ____ 1234` | `5355 22•• •••• 1234` |

`cleanNumber` gives only the digits, with `*` for each hidden one, such as for your own form.

```ts
import { cleanNumber } from '@spirket/cardface'

cleanNumber('4111-1111_1111 1111') // '4111111111111111'
cleanNumber('5355-22**-****-1234') // '535522******1234'
```

## Checking a number

`detect` tells the network without drawing a card, also in any script.

```ts
import { detect } from '@spirket/cardface'

const card = detect('۴۱۱۱ ۱۱۱۱ ۱۱۱۱ ۱۱۱۱')
card.network?.id // 'visa'
card.number // '4111111111111111'
card.formatted // '4111 1111 1111 1111'
card.lengths // [16, 13, 18, 19]
card.valid // true
```

`valid` means that the number has a full length and the right check digit. It doesn't mean that the card exists. For an Iranian number, `network` is `null` or another network, because Shetab cards are known by their bank: `(await loadBank(number))?.network` is `'shetab'`.

## Options

| Option | What it does |
|---|---|
| `number` | The number in any script. `*`, `•` and `x` are hidden digits. |
| `name` | The name on the card. |
| `expiry` | `12/29`, `1229` or `12/2029`. Other text, such as `1408/06`, is shown as it is. |
| `cvc` | The security code. |
| `iban` | The IBAN of the account, above the number. |
| `mask` | `true` shows only the first four and the last four of the number and the IBAN. `[6, 4]` shows the first six and the last four. |
| `focused` | `number`, `name`, `expiry` or `cvc`. Marks the field, and turns the card for `cvc`. |
| `flipped` | `true` shows the back and `false` the front, whatever the focus is. |
| `bank` | A bank from `useBank`, `loadBank` or `defineBank`. |
| `network` | The id of a network, when the number doesn't tell it. |
| `locale` | The language, such as `de` or `fa-IR`. English by default. |
| `digits` | A numbering system, such as `latn`, `arab`, `arabext` or `deva`. |
| `text` | Your own `name`, `valid`, `ending` and `card`. |
| `face` | Your own colors and drawing for this card. |

In React and Vue, a class, a style and listeners go to the element of the card. In plain JavaScript, set them on `card.element`. They stay when the card changes.

## Styling

The card fills its container up to 400 pixels and keeps the shape of a real card. Everything on it follows its width.

```css
.cardface {
  --cardface-width: 340px;
  --cardface-radius: 16px;
  --cardface-shadow: none;
  --cardface-font: 'Vazirmatn', system-ui, sans-serif;
}
```

The card has no turning or other movement for people who ask for reduced motion.

## Server rendering

`Card` draws the same card on the server and in the browser. `useBank` runs in the browser. When the server already knows the first digits, load the bank there and pass it on. `renderCard` returns the HTML as text for other servers.

```ts
import { renderCard } from '@spirket/cardface'
import { loadBank } from '@spirket/cardface/banks'

const number = '603799******1234'
const html = renderCard({ number, locale: 'fa', bank: await loadBank(number) })
```

## Security and accessibility

- Cardface keeps, sends and logs nothing. A page that shows a whole card number is still in the scope of PCI DSS. With the fields of a payment service, such as Stripe Elements, pass only the `network` and what the service gives you.
- Names and numbers are always text, never HTML. A `logo` of your own must come from you, not from a user.
- The drawings are `data:` images. With a content security policy, allow `img-src data:`, and `style-src-attr 'unsafe-inline'` for `renderCard` and server rendering.
- A screen reader hears the bank, the network and the last four digits, never the whole number. The inputs of your form still need their own labels.

## Networks

| Network | `id` | Network | `id` |
|---|---|---|---|
| American Express | `amex` | Mastercard | `mastercard` |
| Bancontact | `bancontact` | Meeza | `meeza` |
| Belkart | `belkart` | Mir | `mir` |
| Dankort | `dankort` | Naranja | `naranja` |
| DinaCard | `dinacard` | RuPay | `rupay` |
| Diners Club | `diners` | Shetab | `shetab` |
| Discover | `discover` | Troy | `troy` |
| Elo | `elo` | UnionPay | `unionpay` |
| Hiper | `hiper` | Uzcard | `uzcard` |
| Hipercard | `hipercard` | Verve | `verve` |
| Humo | `humo` | Visa | `visa` |
| JCB | `jcb` | mada | `mada` |
| Maestro | `maestro` | | |

RuPay, Troy, Verve, mada, Meeza, Dankort, Bancontact, Naranja, Uzcard, Humo, Belkart and DinaCard show their name in text, because the package has no openly licensed logo for them.

## Sources

The code is MIT. The logos and the list of banks come from open packages, which [NOTICE](https://github.com/spirket/cardface/blob/main/NOTICE) names. The cards are drawings in the colors of each bank, not copies of its card. Names and logos belong to their owners, who have no part in this package. An owner can [open an issue](https://github.com/spirket/cardface/issues) to change or remove a card.
