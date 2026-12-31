import type { Face } from "./art.js";
import * as logos from "./logos.js";

export interface Network {
  id: string;
  name: string;
  /** The first digits: 4, or a range such as [51, 55]. The longest match wins. */
  starts: readonly (number | readonly [number, number])[];
  /** How many digits a number can have. */
  lengths: readonly number[];
  /** The size of each group of digits. */
  groups: readonly number[];
  code: { name: string; size: number };
  /** False for the networks with numbers that don't pass the Luhn check. */
  luhn?: boolean;
  face: Face;
  /** An SVG, or nothing when the name is written in text. */
  logo?: string;
}

const fours = [4, 4, 4, 4];
const make = (
  id: string,
  name: string,
  starts: Network["starts"],
  face: Face,
  more: Partial<Network> & { cvc?: string } = {},
): Network => {
  const { cvc = "CVV", ...rest } = more;
  return {
    id,
    name,
    starts,
    face,
    lengths: [16],
    groups: fours,
    code: { name: cvc, size: 3 },
    ...rest,
  };
};

/** Every network that is recognized from the number alone. */
export const networks: readonly Network[] = [
  make(
    "visa",
    "Visa",
    [4],
    {
      colors: ["#1b2a8f", "#1434cb", "#0a1b6b"],
      art: "sails",
      accents: ["#5f7dff", "#1b2a8f", "#f7b600"],
    },
    { lengths: [16, 13, 18, 19], logo: logos.visa },
  ),
  make(
    "mastercard",
    "Mastercard",
    [
      [51, 55],
      [2221, 2720],
    ],
    {
      colors: ["#26221f", "#141414"],
      art: "discs",
      accents: ["#eb001b", "#f79e1b"],
    },
    { cvc: "CVC", logo: logos.mastercard },
  ),
  make(
    "amex",
    "American Express",
    [34, 37],
    {
      colors: ["#2f8f83", "#13655c", "#2c8276"],
      art: "guilloche",
      accents: ["#bfe6dc"],
    },
    { lengths: [15], groups: [4, 6, 5], code: { name: "CID", size: 4 }, logo: logos.amex },
  ),
  make(
    "discover",
    "Discover",
    [6011, [644, 649], 65],
    {
      colors: ["#f7f6f4", "#dcdad6"],
      ink: "#231f20",
      art: "glow",
      accents: ["#ffffff", "#f58220", "#ffd9ae"],
    },
    { cvc: "CID", lengths: [16, 19], logo: logos.discover },
  ),
  make(
    "diners",
    "Diners Club",
    [[300, 305], 3095, 36, 38, 39],
    {
      colors: ["#dfe5ea", "#aebcc9"],
      ink: "#10304f",
      art: "globe",
      accents: ["#0079be", "#ffffff"],
    },
    { lengths: [14, 16, 19], groups: [4, 6, 4], logo: logos.diners },
  ),
  make(
    "jcb",
    "JCB",
    [2131, 1800, [3528, 3589]],
    {
      colors: ["#123a7a", "#0b2450"],
      art: "bands",
      accents: ["#0e4c96", "#b5122f", "#1b8a42"],
    },
    { lengths: [16, 17, 18, 19], logo: logos.jcb },
  ),
  make(
    "unionpay",
    "UnionPay",
    [62, [810, 817]],
    {
      colors: ["#00616a", "#003f6b"],
      art: "bands",
      accents: ["#d10429", "#022e64", "#076f74"],
    },
    { cvc: "CVN", lengths: [16, 17, 18, 19], luhn: false, logo: logos.unionpay },
  ),
  make(
    "maestro",
    "Maestro",
    [50, [56, 59], 6],
    {
      colors: ["#0d2f63", "#081c3d"],
      art: "discs",
      accents: ["#eb001b", "#00a2e5"],
    },
    { cvc: "CVC", lengths: [16, 12, 13, 14, 15, 17, 18, 19], logo: logos.maestro },
  ),
  make(
    "mir",
    "Mir",
    [[2200, 2204]],
    {
      colors: ["#f4faf5", "#cfe9d6"],
      ink: "#14532d",
      art: "waves",
      accents: ["#4db45f", "#0f9fd8"],
    },
    { cvc: "CVP2", lengths: [16, 17, 18, 19], logo: logos.mir },
  ),
  make(
    "elo",
    "Elo",
    [
      401178,
      401179,
      431274,
      438935,
      451416,
      457393,
      457631,
      457632,
      504175,
      [506699, 506778],
      [509000, 509999],
      627780,
      636297,
      636368,
      [650031, 650033],
      [650035, 650051],
      [650057, 650081],
      [650405, 650439],
      [650485, 650538],
      [650541, 650598],
      [650700, 650718],
      [650720, 650727],
      [650901, 650978],
      [651652, 651704],
      [655000, 655019],
      [655021, 655058],
    ],
    {
      colors: ["#1f1f22", "#000000"],
      art: "arcs",
      accents: ["#fff100", "#ef4123", "#00a4e0"],
    },
    { cvc: "CVE", logo: logos.elo },
  ),
  make(
    "hipercard",
    "Hipercard",
    [606282, 384100, 384140, 384160],
    {
      colors: ["#c4161c", "#7d0c12"],
      art: "waves",
      accents: ["#ff5a5f", "#5c070b"],
    },
    { cvc: "CVC", lengths: [16, 19], logo: logos.hipercard },
  ),
  make(
    "hiper",
    "Hiper",
    [637095, 637568, 637599, 637609, 637612],
    {
      colors: ["#ffffff", "#ffe7cf"],
      ink: "#7a3300",
      art: "leaves",
      accents: ["#f37421", "#fec700"],
    },
    { cvc: "CVC", logo: logos.hiper },
  ),
  make(
    "rupay",
    "RuPay",
    [
      [508500, 508999],
      [606485, 606910],
      [606941, 608999],
      [652150, 652223],
      [652225, 652389],
      [652500, 652525],
      [652850, 652951],
      [653006, 653049],
      [817200, 820199],
    ],
    {
      colors: ["#1c3f8c", "#0c2454"],
      art: "chevrons",
      accents: ["#f47920", "#0f9d58"],
    },
  ),
  make("troy", "Troy", [9792, 650052, 650170, 654997, 657366, 657998], {
    colors: ["#00b0ca", "#0a6f8c"],
    art: "facets",
    accents: ["#ffffff", "#003c4f"],
  }),
  make(
    "verve",
    "Verve",
    [
      [506099, 506198],
      [507865, 507964],
      [650002, 650027],
    ],
    {
      colors: ["#0a2540", "#061524"],
      art: "bands",
      accents: ["#ee312a", "#a5161d"],
    },
    { lengths: [16, 18, 19] },
  ),
  make(
    "mada",
    "mada",
    [
      400861,
      401757,
      403024,
      406136,
      406996,
      407197,
      407395,
      409201,
      410621,
      410685,
      412565,
      417633,
      419593,
      420132,
      421141,
      [422817, 422819],
      428331,
      [428671, 428673],
      431361,
      432328,
      434107,
      439954,
      440533,
      440647,
      440795,
      445564,
      446393,
      446404,
      446672,
      455036,
      455708,
      457865,
      457997,
      458456,
      462220,
      [468540, 468543],
      474491,
      [483010, 483012],
      484783,
      [486094, 486096],
      [489317, 489319],
      493428,
      504300,
      506968,
      508160,
      513213,
      520058,
      521076,
      524130,
      524514,
      529415,
      529741,
      530060,
      530906,
      531095,
      531196,
      532013,
      535825,
      535989,
      536023,
      537767,
      539931,
      543085,
      543357,
      549760,
      554180,
      557606,
      558563,
      558848,
      585265,
      [588845, 588851],
      [588982, 588983],
      589005,
      589206,
      604906,
      605141,
      636120,
      [968201, 968211],
    ],
    {
      colors: ["#f6f8f9", "#dfe8ec"],
      ink: "#1f3440",
      art: "waves",
      accents: ["#84b740", "#259bd6"],
    },
  ),
  make("meeza", "Meeza", [507803, [507808, 507810]], {
    colors: ["#5b2d82", "#33124f"],
    art: "arcs",
    accents: ["#f7941d", "#e5386d"],
  }),
  make(
    "dankort",
    "Dankort",
    [5019],
    {
      colors: ["#ffffff", "#e9ecef"],
      ink: "#7a0019",
      art: "discs",
      accents: ["#d9001b", "#a0a8b0"],
    },
    { cvc: "CVC" },
  ),
  make(
    "bancontact",
    "Bancontact",
    [6703],
    {
      colors: ["#1e3764", "#0f2347"],
      art: "sails",
      accents: ["#ffd800", "#3b6bc0"],
    },
    { lengths: [16, 17, 18, 19], cvc: "CVC" },
  ),
  make("naranja", "Naranja", [565333, 569562, 584562, 589262, 589562, 589656, 589662], {
    colors: ["#ff6a13", "#e24a00"],
    art: "leaves",
    accents: ["#ffb27a", "#ffffff"],
  }),
  make("uzcard", "Uzcard", [8600], {
    colors: ["#1a4ba0", "#0c2f6d"],
    art: "stars",
    accents: ["#8fc1ff"],
  }),
  make("humo", "Humo", [9860], {
    colors: ["#d8b27a", "#a57a3e"],
    ink: "#2b1c08",
    art: "sails",
    accents: ["#ffffff", "#6d4a1c"],
  }),
  make("belkart", "Belkart", [9112], {
    colors: ["#0b6e4f", "#07412f"],
    art: "stars",
    accents: ["#b9e2cf"],
  }),
  make("dinacard", "DinaCard", [9891], {
    colors: ["#0c4da2", "#0a2c5c"],
    art: "rosette",
    accents: ["#ee3a43"],
  }),
  // Iranian cards show it by their bank, never by the number alone.
  make(
    "shetab",
    "Shetab",
    [],
    {
      colors: ["#2f7fe0", "#1b56a8"],
      art: "lines",
      accents: ["#d6e8ff"],
    },
    { cvc: "CVV2", logo: logos.shetab },
  ),
];

const lengthOf = (start: number) => String(start).length;

/** The network of a number, or null while its first digits aren't enough. */
export function findNetwork(number: string): Network | null {
  const known = /^\d*/.exec(number)![0];
  let found: Network | null = null;
  let longest = 0;
  for (const network of networks) {
    for (const start of network.starts) {
      const [low, high] = typeof start === "number" ? [start, start] : start;
      const length = lengthOf(low);
      if (length <= longest || known.length < length) continue;
      const first = +known.slice(0, length);
      if (first >= low && first <= high) {
        found = network;
        longest = length;
      }
    }
  }
  // Maestro has what no other network took, so "6" and "60" could still be any of them.
  return found?.id === "maestro" && known.length < 6 && number.length < 7 ? null : found;
}

export const networkById = (id: string | null | undefined): Network | null =>
  networks.find((network) => network.id === id) ?? null;
