<div dir="rtl">

# Cardface — کارت بانکی برای React، Vue و جاوااسکریپت

پکیج Cardface از روی شماره‌ی کارت، خود کارت را می‌کشد. هم‌زمان با تایپ کاربر، شبکه و بانک کارت را پیدا می‌کند و کارت رنگ، لوگو و چیدمان همان بانک را می‌گیرد. متن کارت به ۳۷ زبان آماده است، چه راست‌به‌چپ و چه چپ‌به‌راست، و پکیج هیچ وابستگی دیگری ندارد. [English](https://github.com/spirket/cardface/blob/main/README.md)

[سایت و نمونه‌ی زنده](https://spirket.github.io/cardface/fa/) · [npm](https://www.npmjs.com/package/@spirket/cardface) · [مستندات](https://spirket.github.io/cardface/fa/docs/) · [تغییرات](https://github.com/spirket/cardface/blob/main/CHANGELOG.md) · [گزارش مشکل](https://github.com/spirket/cardface/issues)

[![کارت بانک‌ها و شبکه‌های کشورهای مختلف](https://raw.githubusercontent.com/spirket/cardface/main/site/cards.png)](https://spirket.github.io/cardface/fa/)

آن را کنار فرم پرداخت بگذارید تا کاربر ببیند کارت درست را وارد کرده است، یا در فهرست کارت‌های ذخیره‌شده از آن استفاده کنید.

- ۲۵ شبکه، مانند Visa، Mastercard، UnionPay، RuPay، Mir، Troy، mada و شتاب.
- ۱۷٬۳۶۲ بانک در ۲۱۷ کشور. ۱۶۹ بانک، مانند Chase، Monzo، Nubank، ICBC، SBI و بانک ملی، کارتی با رنگ خودشان دارند. بقیه نام خود و یک ظاهر ثابت می‌گیرند.
- عدد به هر خطی، مانند `4111`، `۴۱۱۱`، `٤١١١` و `४१११`، هم در ورودی و هم روی کارت.
- شماره‌ی کارت از صفحه بیرون نمی‌رود. فهرست بانک‌ها داخل پکیج است و فقط بخشی که کارت لازم دارد بارگذاری می‌شود.

## نصب

یکی از این دستورها را اجرا کنید.

```sh
npm install @spirket/cardface
pnpm add @spirket/cardface
yarn add @spirket/cardface
bun add @spirket/cardface
```

فایل استایل را یک بار در برنامه وارد کنید.

```ts
import '@spirket/cardface/style.css'
```

## React

کامپوننت `Card` کارت را می‌کشد و `useBank` بانک شماره را پیدا می‌کند. به React 18 یا جدیدتر نیاز دارد.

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
      <Card {...{ number, name, expiry, cvc, focused, bank }} locale="fa" />
      <input aria-label="شماره‌ی کارت" autoComplete="cc-number" inputMode="numeric"
        value={number} onChange={(e) => setNumber(e.target.value)}
        onFocus={() => setFocused('number')} />
      <input aria-label="نام روی کارت" autoComplete="cc-name"
        value={name} onChange={(e) => setName(e.target.value)}
        onFocus={() => setFocused('name')} />
      <input aria-label="تاریخ انقضا" autoComplete="cc-exp" placeholder="1408/06"
        value={expiry} onChange={(e) => setExpiry(e.target.value)}
        onFocus={() => setFocused('expiry')} />
      <input aria-label="کد CVV2" autoComplete="cc-csc" inputMode="numeric"
        value={cvc} onChange={(e) => setCvc(e.target.value)}
        onFocus={() => setFocused('cvc')} />
    </form>
  )
}
```

وقتی مقدار `focused` برابر `'cvc'` باشد، کارت برمی‌گردد. کارت‌هایی که کد را روی خود کارت دارند، مانند American Express و کارت‌های ایرانی، برنمی‌گردند.

## Vue

تابع `useBank` یک ref یا getter می‌گیرد. به Vue 3.5 یا جدیدتر نیاز دارد.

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
    <Card :number :name :expiry :cvc :focused :bank locale="fa" />
    <input v-model="number" aria-label="شماره‌ی کارت" autocomplete="cc-number"
      inputmode="numeric" @focus="focused = 'number'" />
    <input v-model="name" aria-label="نام روی کارت" autocomplete="cc-name"
      @focus="focused = 'name'" />
    <input v-model="expiry" aria-label="تاریخ انقضا" autocomplete="cc-exp" placeholder="1408/06"
      @focus="focused = 'expiry'" />
    <input v-model="cvc" aria-label="کد CVV2" autocomplete="cc-csc"
      inputmode="numeric" @focus="focused = 'cvc'" />
  </form>
</template>
```

## Next.js

فرم بالا بدون تغییر کار می‌کند، چون یک client component است. Server Component هم می‌تواند کارت را بکشد، مثلاً یک کارت ذخیره‌شده را. در این حالت، کارت از همان اول در HTML صفحه هست.

```tsx
// app/cards/page.tsx
import { Card } from '@spirket/cardface/react'
import { loadBank } from '@spirket/cardface/banks'
import '@spirket/cardface/style.css'

export default async function CardsPage() {
  const number = '603799******1234'
  return <Card number={number} bank={await loadBank(number)} locale="fa" />
}
```

در Server Component، تابع‌هایی مانند `detect`، `cleanNumber` و `renderCard` را از `@spirket/cardface` وارد کنید، نه از `/react`. هوک `useBank` فقط در client component کار می‌کند.

## Nuxt

فایل استایل را به تنظیمات Nuxt اضافه کنید. فرم بالا بدون تغییر کار می‌کند و به `<ClientOnly>` یا پلاگین نیازی ندارد.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  css: ['@spirket/cardface/style.css'],
})
```

اگر شماره از قبل معلوم است، مثلاً برای یک کارت ذخیره‌شده، بانک را با `useAsyncData` بگیرید. در این حالت، کارت از همان اول در HTML صفحه هست.

```vue
<!-- app/pages/cards.vue -->
<script setup lang="ts">
import { Card } from '@spirket/cardface/vue'
import { loadBank } from '@spirket/cardface/banks'

const number = '603799******1234'
const { data: bank } = await useAsyncData('card-bank', () => loadBank(number))
</script>

<template>
  <Card :number="number" :bank="bank" locale="fa" />
</template>
```

## جاوااسکریپت خالص

تابع `createCard` کارت را داخل یک المان می‌گذارد. متد `update` فقط گزینه‌هایی را که می‌دهید عوض می‌کند و بقیه را نگه می‌دارد.

```js
import { createCard } from '@spirket/cardface'
import { loadBank } from '@spirket/cardface/banks'
import '@spirket/cardface/style.css'

const card = createCard('#card', { locale: 'fa' })
const input = document.querySelector('#number')

input.addEventListener('input', async () => {
  const number = input.value
  card.update({ number })
  const bank = await loadBank(number)
  if (input.value === number) card.update({ bank })
})

// متد card.destroy() کارت را از صفحه برمی‌دارد.
```

## بانک کارت

تابع `loadBank` به شش رقم اول کارت نیاز دارد. خروجی آن یک promise از بانک است. اگر رقم‌ها کم باشند یا در فهرست نباشند، نتیجه `null` است.

```ts
import { loadBank, loadBankById, loadBankIds } from '@spirket/cardface/banks'

const bank = await loadBank('۶۰۳۷ ۹۹۱۸ ۹۹۷۳ ۱۲۳۴')
bank?.id // 'melli'
bank?.names.fa // 'بانک ملی ایران'
bank?.country // 'IR'

await loadBankById('mellat') // وقتی بانک را از داده‌ی خودتان می‌دانید
await loadBankIds() // ۱۶۹ بانکی که کارتی با رنگ خودشان دارند
```

فهرست در ۸۱ فایل است، یکی برای هر دو رقم اول، و باندلر شما فقط فایل لازم را بارگذاری می‌کند. بزرگ‌ترین فایل بعد از gzip حدود ۵۰ کیلوبایت است. پکیج از هیچ سرویسی چیزی نمی‌پرسد. صفحه‌ی [همه‌ی بانک‌ها](https://spirket.github.io/cardface/fa/banks/) کارت هر بانک را نشان می‌دهد و می‌توانید با نام بانک، کشور یا رقم‌های اول در آن جست‌وجو کنید.

بازه‌ی شماره‌ی بانک‌ها مدام عوض می‌شود و هیچ فهرست عمومی کاملی وجود ندارد. از بانک برای ظاهر کارت استفاده کنید، نه برای تصمیم درباره‌ی پرداخت.

## کارت‌های ذخیره‌شده

به جای رقم‌های پنهان `*` یا `•` بگذارید، همان شکلی که سرویس‌های پرداخت می‌دهند. رقم‌های اول برای پیدا کردن شبکه و بانک کافی است.

```tsx
<Card number="603799******1234" name="سارا محمدی" expiry="1408/06" bank={bank} locale="fa" />
```

اگر فقط چهار رقم آخر را دارید، بانک را خودتان مشخص کنید.

```ts
import { createCard } from '@spirket/cardface'
import { loadBankById } from '@spirket/cardface/banks'

createCard('#card', {
  number: '************1234',
  locale: 'fa',
  bank: await loadBankById('melli')
})
```

## شبا و رقم‌های پنهان

گزینه‌ی `iban` شماره‌ی شبا را بالای شماره‌ی کارت نشان می‌دهد. می‌توانید آن را با هر شکلی بنویسید، و IBAN کشورهای دیگر را هم می‌پذیرد.

```tsx
<Card number="6037991899731234" iban="IR062960000000100324200001" name="سارا محمدی" locale="fa" bank={bank} />
```

گزینه‌ی `mask` وسط شماره‌ی کارت و شبا را پنهان می‌کند. پس می‌توانید شماره‌ی کامل را به کارت بدهید و فقط بخشی از آن را نشان دهید. با `true` چهار رقم اول و چهار رقم آخر می‌مانند. برای تعداد دیگر، هر دو عدد را بدهید.

```tsx
<Card number={number} iban={iban} bank={bank} locale="fa" mask />
<Card number={number} bank={bank} locale="fa" mask={[6, 4]} />
```

رقم‌های پنهان در HTML کارت هم نیستند. با این حال، داده‌ی برنامه‌ی شما هنوز آن‌ها را در صفحه دارد. برای کارت ذخیره‌شده، از سرور فقط شماره‌ی پنهان‌شده را بفرستید.

## زبان و رقم‌ها

گزینه‌ی `locale` متن‌ها، جهت، رقم‌ها و نام بانک را مشخص می‌کند. زبانی که متن آماده ندارد، متن انگلیسی می‌گیرد.

```tsx
<Card number="6037991899731234" name="سارا محمدی" expiry="1408/06" locale="fa" bank={bank} />
<Card number="4111111111111111" name="Marie Dupont" expiry="12/29" locale="fr-CA" />
```

کارت‌های فارسی، پشتو، عربی، کردی مرکزی و بنگالی رقم‌های خودشان را دارند. با `digits` می‌توانید رقم‌ها را در هر زبانی عوض کنید. مقدار آن نام یک سیستم عددی یونیکد است.

```tsx
<Card number="6037991899731234" locale="fa" digits="latn" />
<Card number="6070000000000009" locale="hi" digits="deva" />
```

زبان‌های آماده عربی، آذربایجانی، بنگالی، کردی مرکزی، چینی (ساده و سنتی)، چکی، دانمارکی، هلندی، انگلیسی، فنلاندی، فرانسوی، آلمانی، یونانی، عبری، هندی، مجاری، اندونزیایی، ایتالیایی، ژاپنی، کره‌ای، مالایی، نروژی، پشتو، فارسی، لهستانی، پرتغالی، رومانیایی، روسی، اسپانیایی، سوئدی، تایلندی، ترکی، اوکراینی، اردو، ازبکی و ویتنامی هستند. با `text` می‌توانید هر کدام از متن‌ها را عوض کنید.

```tsx
<Card locale="fa" text={{ name: 'نام شما', valid: 'تاریخ انقضا' }} />
```

## کارت اختصاصی شما

کارت شرکت خود را با همان ساختار بانک‌های پکیج تعریف کنید.

```ts
import { createCard, defineBank } from '@spirket/cardface'

const acme = defineBank({
  id: 'acme',
  names: { en: 'Acme Pay', fa: 'آکمی پی' },
  face: {
    colors: ['#10233f', '#06101f'],
    art: 'waves',
    accents: ['#ff7a45', '#3f7bff']
  }
})

createCard('#card', { number: '4111111111111111', bank: acme, locale: 'fa' })
```

گزینه‌ی `logo` یک SVG به صورت متن می‌گیرد و `currentColor` در آن به رنگ متن کارت تبدیل می‌شود. با `face` روی خود کارت می‌توانید فقط بخشی از ظاهر را عوض کنید، مانند `face={{ colors: ['#222', '#000'] }}`.

| بخش `face` | توضیح |
|---|---|
| `colors` | یک رنگ، یا رنگ‌های یک گرادیان از بالا چپ تا پایین راست. |
| `ink` | رنگ متن. پیش‌فرض سفید است. |
| `art` | طرح زمینه: `arcs`، `bands`، `chevrons`، `discs`، `dots`، `facets`، `globe`، `glow`، `guilloche`، `hexagons`، `leaves`، `lines`، `peaks`، `rays`، `rosette`، `sails`، `skyline`، `stars`، `waves`، `stripes`، `curves`، `ribbons`، `patches`، `bars` یا `forward`. |
| `accents` | رنگ‌های طرح زمینه. |
| `band`، `bandInk` | نوار پشت نام بانک و رنگ متن روی آن. |

## شکل‌های نوشتن شماره

کاربر می‌تواند شماره را به هر کدام از این شکل‌ها تایپ یا پیست کند و کارت، شبکه و بانک یکی است. فاصله، خط تیره، زیرخط، نقطه، اسلش و نویسه‌های نامرئی بین رقم‌ها اثری ندارند.

| شکل نوشتن | روی کارت |
|---|---|
| `4111-1111-1111-1111` | `4111 1111 1111 1111` |
| `4111_1111_1111_1111` | `4111 1111 1111 1111` |
| `4111.1111.1111.1111` یا `4111/1111/1111/1111` | `4111 1111 1111 1111` |
| `4111111111111111` یا `41 11 1111-1111_1111` | `4111 1111 1111 1111` |
| `۴۱۱۱-۱۱۱۱-۱۱۱۱-۱۱۱۱` | `4111 1111 1111 1111` |
| `Visa: 4111 1111 1111 1111 exp 12/29` | `4111 1111 1111 1111` |
| `3782-822463-10005` | `3782 822463 10005` |
| `5355-22**-****-1234`، `5355 22XX XXXX 1234` یا `5355 22__ ____ 1234` | `5355 22•• •••• 1234` |

تابع `cleanNumber` فقط رقم‌ها را می‌دهد و برای هر رقم پنهان `*` می‌گذارد. می‌توانید از آن در فرم خود هم استفاده کنید.

```ts
import { cleanNumber } from '@spirket/cardface'

cleanNumber('4111-1111_1111 1111') // '4111111111111111'
cleanNumber('5355-22**-****-1234') // '535522******1234'
```

## بررسی شماره

تابع `detect` بدون کشیدن کارت، شبکه‌ی شماره را می‌گوید و عدد را به هر خطی می‌خواند.

```ts
import { detect } from '@spirket/cardface'

const card = detect('۴۱۱۱ ۱۱۱۱ ۱۱۱۱ ۱۱۱۱')
card.network?.id // 'visa'
card.number // '4111111111111111'
card.formatted // '4111 1111 1111 1111'
card.lengths // [16, 13, 18, 19]
card.valid // true
```

مقدار `valid` یعنی طول شماره کامل و رقم کنترل آن درست است، نه این که چنین کارتی وجود دارد. مقدار `network` برای شماره‌ی کارت ایرانی `null` یا شبکه‌ای دیگر است، چون کارت شتاب از روی بانکش شناخته می‌شود: مقدار `(await loadBank(number))?.network` برابر `'shetab'` است.

## گزینه‌ها

| گزینه | توضیح |
|---|---|
| `number` | شماره به هر خطی. `*`، `•` و `x` رقم پنهان هستند. |
| `name` | نام روی کارت. |
| `expiry` | مقدار `12/29`، `1229` یا `12/2029`. متن‌های دیگر، مانند `1408/06`، همان‌طور که هستند نمایش داده می‌شوند. |
| `cvc` | کد امنیتی کارت. |
| `iban` | شماره‌ی شبا، بالای شماره‌ی کارت. |
| `mask` | با `true` فقط چهار رقم اول و چهار رقم آخر شماره و شبا دیده می‌شوند، و با `[6, 4]` شش رقم اول و چهار رقم آخر. |
| `focused` | یکی از `number`، `name`، `expiry` و `cvc`. آن بخش را مشخص می‌کند و برای `cvc` کارت را برمی‌گرداند. |
| `flipped` | با `true` پشت کارت و با `false` روی کارت دیده می‌شود، بدون توجه به `focused`. |
| `bank` | بانکی از `useBank`، `loadBank` یا `defineBank`. |
| `network` | شناسه‌ی شبکه، وقتی از روی شماره معلوم نیست. |
| `locale` | زبان، مانند `de` یا `fa-IR`. پیش‌فرض انگلیسی است. |
| `digits` | سیستم عددی، مانند `latn`، `arab`، `arabext` یا `deva`. |
| `text` | متن‌های `name`، `valid`، `ending` و `card` به انتخاب شما. |
| `face` | رنگ و طرح دلخواه برای همین کارت. |

در React و Vue، کلاس، استایل و listenerها به المان خود کارت می‌رسند. در جاوااسکریپت خالص، آن‌ها را روی `card.element` بگذارید. با تغییر کارت سر جای خود می‌مانند.

## استایل

کارت تا ۴۰۰ پیکسل، عرض جای خود را پر می‌کند و نسبت ابعاد کارت واقعی را نگه می‌دارد. اندازه‌ی همه‌ی اجزای کارت از عرض آن پیروی می‌کند.

```css
.cardface {
  --cardface-width: 340px;
  --cardface-radius: 16px;
  --cardface-shadow: none;
  --cardface-font: 'Vazirmatn', system-ui, sans-serif;
}
```

برای کسانی که در سیستم خود حرکت کمتر را انتخاب کرده‌اند، کارت نمی‌چرخد و حرکت دیگری هم ندارد.

## رندر در سرور

کامپوننت `Card` در سرور و مرورگر یک کارت یکسان می‌کشد. هوک `useBank` در مرورگر اجرا می‌شود. اگر سرور رقم‌های اول را می‌داند، بانک را همان‌جا بگیرید و به کارت بدهید. در سرورهای دیگر، `renderCard` کد HTML کارت را به صورت متن برمی‌گرداند.

```ts
import { renderCard } from '@spirket/cardface'
import { loadBank } from '@spirket/cardface/banks'

const number = '603799******1234'
const html = renderCard({ number, locale: 'fa', bank: await loadBank(number) })
```

## امنیت و دسترس‌پذیری

- پکیج Cardface چیزی را ذخیره، ارسال یا لاگ نمی‌کند. با این حال، صفحه‌ای که شماره‌ی کامل کارت را نشان می‌دهد همچنان مشمول PCI DSS است. اگر از فیلدهای آماده‌ی یک سرویس پرداخت، مانند Stripe Elements، استفاده می‌کنید، فقط `network` و آنچه را سرویس می‌دهد به کارت بدهید.
- نام و شماره همیشه متن هستند، نه HTML. لوگویی که در `logo` می‌گذارید باید از خودتان باشد، نه از کاربر.
- طرح‌ها تصویرهای `data:` هستند. اگر content security policy دارید، `img-src data:` را مجاز کنید. برای `renderCard` و رندر در سرور، `style-src-attr 'unsafe-inline'` هم لازم است.
- صفحه‌خوان نام بانک، شبکه و چهار رقم آخر را می‌خواند، نه کل شماره را. فیلدهای فرم شما همچنان به برچسب خودشان نیاز دارند.

## شبکه‌ها

| شبکه | `id` | شبکه | `id` |
|---|---|---|---|
| American Express | `amex` | Mastercard | `mastercard` |
| Bancontact | `bancontact` | Meeza | `meeza` |
| Belkart | `belkart` | Mir | `mir` |
| Dankort | `dankort` | Naranja | `naranja` |
| DinaCard | `dinacard` | RuPay | `rupay` |
| Diners Club | `diners` | شتاب | `shetab` |
| Discover | `discover` | Troy | `troy` |
| Elo | `elo` | UnionPay | `unionpay` |
| Hiper | `hiper` | Uzcard | `uzcard` |
| Hipercard | `hipercard` | Verve | `verve` |
| Humo | `humo` | Visa | `visa` |
| JCB | `jcb` | mada | `mada` |
| Maestro | `maestro` | | |

نام RuPay، Troy، Verve، mada، Meeza، Dankort، Bancontact، Naranja، Uzcard، Humo، Belkart و DinaCard به صورت متن نوشته می‌شود، چون پکیج لوگویی با مجوز آزاد از آن‌ها ندارد.

## منابع

کد با مجوز MIT منتشر شده است. لوگوها و فهرست بانک‌ها از پکیج‌های آزادی آمده‌اند که نامشان در [NOTICE](https://github.com/spirket/cardface/blob/main/NOTICE) است. کارت‌ها طرح‌هایی با رنگ هر بانک هستند، نه کپی کارت آن بانک. نام‌ها و لوگوها متعلق به صاحبانشان است و آن‌ها نقشی در این پکیج ندارند. اگر صاحب یکی از آن‌ها هستید، برای تغییر یا حذف کارت [یک issue باز کنید](https://github.com/spirket/cardface/issues).

</div>
