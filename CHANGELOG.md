# Changelog

## Next

- Numbers with dashes, underscores, dots, slashes, invisible characters or words around them are read, such as `4111-1111_1111 1111` and `Amex 3782 822463 10005`. `cleanNumber` gives the plain digits.
- Dots, underscores and dashes in place of hidden digits are read, such as `5355 22.. .... 1234`.
- 131 cards have new colors and drawings, after the current cards of their banks.
- New drawings: `stripes`, `curves`, `ribbons`, `patches`, `bars` and `forward`.
- The website has a page of all the banks, with a search, and is easier to use on phones and in the dark.

## 0.1.0

- First release: the bank card behind a card number, for React 18 and 19, Vue 3.5 and plain JavaScript.
- 25 networks and 17,363 banks in 217 countries. 169 banks have a card in their own colors.
- 37 languages, right-to-left cards, and numbers in any script.
