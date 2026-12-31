"""Makes src/banks/world/ from a table of card prefixes.

    python3 scripts/world.py binList.sqlite

The table is the `binList.sqlite` of the npm package `binfo` (MIT). Each file has the cards whose
number starts with the same two digits, so that an application loads only the one that it needs.
"""
import collections
import json
import pathlib
import re
import sqlite3
import sys

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "src/banks/world"

# How the table writes the banks of src/banks/known.ts. Country codes limit a name to one country.
KNOWN = json.loads((HERE / "known.json").read_text())
KNOWN = [(bank, re.compile(name), set(countries)) for bank, name, *countries in KNOWN]

# Rows that name a network, a processor or an airline in place of a bank.
NOT_BANKS = re.compile(
    r"^(MASTERCARD|MASTER CARD|VISA\b|MAESTRO|CIRRUS|DISCOVER|DINERS|DC [A-Z]|INTL HDQTRS|CHINA UNION ?PAY"
    r"|UNIONPAY|JCB|RUPAY|ELO\b|AMERICAN EXPRESS|EUROPAY|UATP|TEST|UNKNOWN|N/?A$)|\([A-Z0-9]{2}\)$"
)
FORMS = re.compile(
    r"[,\s]+\(?(LTD|LIMITED|LLC|INC|INCORPORATED|CORP|CO|PLC|N\.? ?A|NATIONAL ASSOCIATION|S\.? ?A|S\.? ?A\.? ?S"
    r"|S\.? ?A\.? ?B|A\.? ?S|A\.? ?G|A\.? ?D|A\.? ?B|N\.? ?V|B\.? ?V|S\.? ?P\.? ?A|S\.? ?C|S\.? ?R\.? ?L"
    r"|S\.? ?A\.? ?L|S\.? ?A\.? ?E|S\.? ?A\.? ?K|S\.? ?A\.? ?O\.? ?G|P\.? ?J\.? ?S\.? ?C|Q\.? ?P\.? ?S\.? ?C|J\.? ?S\.? ?C|O\.? ?J\.? ?S\.? ?C"
    r"|B\.? ?S\.? ?C|K\.? ?S\.? ?C|GMBH|E\.? ?V|A\.? ?S\.? ?A|OYJ|ABP|T\.? ?A\.? ?S|T\.? ?A\.? ?O|DE C\.? ?V|S\.? DE R\.? ?L"
    r"|PUBLIC COMPANY|PUBLIC CO|PUBLIC|SOCIETE ANONYME|D\.? ?D|Z\.? ?R\.? ?T|N\.? ?Y\.? ?R\.? ?T|C\.? ?A|S\.?A\.?Q|BHD|BERHAD|TBK)\)?\.?$"
)
SMALL = {"of", "and", "the", "for", "de", "do", "da", "del", "di", "du", "des", "la", "le", "et", "e", "y", "und", "ve", "in", "a"}
WORDS = {
    "BANK", "BANCO", "CARD", "CREDIT", "UNION", "FIRST", "NEW", "OLD", "ONE", "SAN", "SUN", "RED", "SEA",
    "BAY", "KEY", "CITY", "THE", "AND", "TRUST", "LOAN", "HOME", "GULF", "ARAB", "EAST", "WEST", "ALL",
    "OAK", "FOX", "LAKE", "LAS", "LOS", "DEL", "PAY", "ACE", "AIR", "ART", "BIG", "BOX", "ELK", "TWO", "TEN",
    "AL", "EL", "EN", "ON", "OF", "TO", "AT", "BY", "ST", "MT", "FT", "DR", "MI", "SU", "IS", "NU",
}


# Longer names that are read letter by letter.
LETTERS = {"BPCE", "ICBA", "BNDES", "KEB", "UOB", "IDFC", "IDBI", "UCO", "USAA", "CIBC", "ABSA", "OTP", "ICCREA", "DZ"}


def title(name):
    def word(match):
        text = match[0]
        if match.start() and text.lower() in SMALL:
            return text.lower()
        plain = re.sub(r"[^A-Z]", "", text)
        short = len(plain) <= 3 or not re.search(r"[AEIOUY]", plain)
        if plain in LETTERS or short and plain not in WORDS and text.lower() not in SMALL:
            return text
        return text[0] + text[1:].lower()

    return re.sub(r"[A-Z][A-Z']*", word, name)


def clean(name):
    name = re.sub(r"\s+", " ", name).strip(" ,.-")
    while True:
        shorter = FORMS.sub("", name).strip(" ,.-(&")
        if shorter == name or len(shorter) < 3:
            break
        name = shorter
    name = re.sub(r"^((PUBLIC |OPEN |CLOSED )?JOINT[- ]STOCK (COMPANY|COMMERCIAL BANK)|LIMITED LIABILITY COMPANY|PJSC|OJSC|JSC|PAO|AO|OOO|CJSC|PT|UAB|THE) ", "", name)
    return title(name.strip(' "'))


def base36(number):
    digits = ""
    while True:
        number, rest = divmod(number, 36)
        digits = "0123456789abcdefghijklmnopqrstuvwxyz"[rest] + digits
        if not number:
            return digits


def main(source):
    table = {}
    rows = sqlite3.connect(source).execute(
        "select bin, upper(bankName), countryCode from binlist where length(bin) = 6 and trim(bankName) <> ''"
    )
    for prefix, name, country in rows:
        # Iran has its own list in src/banks/index.ts.
        if country == "IR" or NOT_BANKS.search(name) or not prefix.isdigit():
            continue
        found = next(
            (bank for bank, pattern, where in KNOWN if pattern.search(name) and (not where or country in where)),
            None,
        )
        if found:
            table[prefix] = ("~" + found, country)
        elif prefix not in table:
            label = clean(name)
            if len(label) > 1:
                table[prefix] = (label, country)

    # Some rows have no country. The other rows of the same bank tell it, when they all agree.
    # Without one it is two spaces, because src/banks/index.ts reads two characters before the name.
    homes = collections.defaultdict(set)
    for name, country in table.values():
        if country:
            homes[name].add(country)
    for prefix, (name, country) in table.items():
        if not country:
            only = homes[name]
            table[prefix] = (name, next(iter(only)) if len(only) == 1 else "  ")

    files = collections.defaultdict(list)
    for prefix in sorted(table):
        number, bank = int(prefix), table[prefix]
        runs = files[prefix[:2]]
        if runs and runs[-1][2] == bank and runs[-1][1] == number - 1:
            runs[-1][1] = number
        else:
            runs.append([number, number, bank])

    OUT.mkdir(exist_ok=True)
    for old in OUT.glob("*.ts"):
        old.unlink()
    for start, runs in files.items():
        # The most common banks get the shortest numbers.
        banks = [bank for bank, _ in collections.Counter(run[2] for run in runs).most_common()]
        places = {bank: base36(i) for i, bank in enumerate(banks)}
        end = int(start) * 10000
        text = []
        for low, high, bank in runs:
            more = "." + base36(high - low) if high > low else ""
            text.append(f"{base36(low - end)}{more},{places[bank]}")
            end = high
        names = "|".join(country + name.replace("|", "/") for name, country in banks)
        (OUT / f"{start}.ts").write_text(
            "// Made by scripts/world.py.\nconst table: readonly [banks: string, ranges: string] = "
            + json.dumps([names, " ".join(text)], ensure_ascii=False)
            + ";\nexport default table;\n"
        )
    starts = sorted(files)
    (OUT / "index.ts").write_text(
        "// Made by scripts/world.py.\ntype Table = readonly [banks: string, ranges: string];\n"
        "export const world: Record<string, () => Promise<{ default: Table }>> = {\n"
        + "".join(f'  "{start}": () => import("./{start}.js"),\n' for start in starts)
        + "};\n"
    )
    banks = set(table.values())
    print(len(table), "prefixes,", len(banks), "banks,", len({c for _, c in banks if c.strip()}), "countries")
    used = {name[1:] for name, _ in banks if name[0] == "~"}
    print("known banks without a card:", [bank for bank, *_ in KNOWN if bank not in used])


main(sys.argv[1])
