#!/bin/sh
# Installs the packed package in a new project, and checks its files and types there.
set -eu
root=$(pwd)
d=$(mktemp -d)
archive=spirket-cardface-$(node -p 'require("./package.json").version').tgz
cp "site-dist/$archive" "$d/"
cd "$d"
echo '{"type":"module","private":true}' >package.json
npm install --ignore-scripts --no-audit --no-fund "./$archive"
node --input-type=module -e '
import { detect, renderCard } from "@spirket/cardface"
import { loadBank } from "@spirket/cardface/banks"
import { existsSync } from "node:fs"
const bank = await loadBank("535522")
if (detect("4111").network.id !== "visa" || bank.id !== "monzo" || !renderCard({ bank }).includes("Monzo")) throw Error()
if (!existsSync(new URL(import.meta.resolve("@spirket/cardface/style.css")))) throw Error()'
npm install --ignore-scripts --no-audit --no-fund react@18 vue@3.5 @types/react@18
cat >check.tsx <<'EOF_TS'
import { createCard, defineBank, type CardOptions } from '@spirket/cardface'
import { loadBank } from '@spirket/cardface/banks'
import { Card, useBank } from '@spirket/cardface/react'
import { Card as VueCard, useBank as useVueBank } from '@spirket/cardface/vue'
import { h } from 'vue'
const acme = defineBank({ id: 'acme', names: { en: 'Acme' }, face: { colors: ['#123'], art: 'waves' } })
const options: CardOptions = { number: '4111', locale: 'fa', digits: 'latn', iban: 'IR85', mask: [6, 4], bank: acme, face: { colors: ['#222'] } }
export function App() {
  const bank = useBank('4111')
  return <Card {...options} bank={bank} mask className="mine" onClick={() => createCard('#card', options)} />
}
export const vue = () => h(VueCard, { ...options, bank: useVueBank('4111').value, class: 'mine' })
export const bank = await loadBank('535522')
EOF_TS
"$root/node_modules/.bin/tsc" --strict --jsx react-jsx --module nodenext --target es2022 --skipLibCheck --noEmit check.tsx
node --input-type=module -e 'import {Card as a} from "@spirket/cardface/react"; import {Card as b} from "@spirket/cardface/vue"; if (!a || !b) throw Error()'
echo "The package works in a new project"
