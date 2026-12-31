# Changelog

## 0.1.1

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
