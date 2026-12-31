# Changelog

## 0.2.2

- Two banks had lost the first two letters of their name, because the data has no country for their cards: Banco Espirito Santo and Banka Ekonomike. Banka Ekonomike has its country now, Kosovo, from its other cards. Banco Espirito Santo has no `country`.
- The two rows of Banka Ekonomike are one, so there are 17,362 banks.

## 0.2.1

- A Next.js Server Component can draw `Card` with webpack too, which every version before 16 uses by default. The build failed there with `export *` in a client boundary.
- The guide has a section for Next.js and one for Nuxt.

## 0.2.0

- `iban` shows the account above the card number, for any country. In Iran it is the Sheba. `cleanIban` gives it without spaces and other separators.
- `mask` hides the middle of the number and of the IBAN: `true` leaves the first four and the last four, and `[6, 4]` the first six and the last four. The hidden digits aren't in the HTML either.
- `createCard` keeps the classes, styles and other attributes that you set on `card.element`. An update took them off before.
- `createCard` works under a content security policy without `'unsafe-inline'`, as the guide says. The card had no colors there before.
- `useBank` gives `null` while the bank of another number is loading. On a slow connection, the card kept the last bank before.
- An expiry of six digits that starts with the year, such as `140806`, is shown as `1408/06`, and a year of four digits isn't cut while it is being typed.
- Cards keep their colors in the high contrast mode of Windows. A face without accents, a `null` locale, and a light `ink` such as `#eee` work too.
- The package is half the size, because its types no longer repeat the list of the banks: 0.75 MB to download, and 2 MB on the disk.

## 0.1.0

- First release: the bank card behind a card number, for React 18 and 19, Vue 3.5 and plain JavaScript.
- 25 networks and 17,363 banks in 217 countries. 169 banks have a card in their own colors.
- 37 languages, right-to-left cards, and numbers in any script.
- Numbers with dashes, underscores, dots, slashes, invisible characters or words around them, such as `4111-1111_1111 1111` and `Amex 3782 822463 10005`. `cleanNumber` gives the plain digits.
- Hidden digits as `*`, `•`, `X`, dots, underscores or dashes, such as `5355 22.. .... 1234`.
