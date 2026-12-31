// Every background is a small drawing made from a few colors, not a picture,
// so a whole country of cards weighs less than one photo.
const W = 856;
const H = 540;

export interface Face {
  /** One color, or the colors of a gradient from the top left to the bottom right. */
  colors: string[];
  /** The text. White when it is left out. */
  ink?: string;
  /** The drawing over the colors. */
  art?: Art;
  /** The colors of the drawing. */
  accents?: string[];
  /** A strip in this color behind the bank's name. */
  band?: string;
  /** The text on the strip. */
  bandInk?: string;
}

const n = (value: number) => +value.toFixed(1);
const times = (count: number, make: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => make(i)).join("");
// The same "random" number each time, so that a server and a browser draw one card.
const noise = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const shape = (d: string, fill: string, opacity = 1) =>
  `<path d="${d}" fill="${fill}" opacity="${n2(opacity)}"/>`;
const n2 = (value: number) => +value.toFixed(2);
const strokes = (d: string, color: string, width: number, opacity: number) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`;
const ring = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`;
const polygon = (x: number, y: number, r: number, sides: number, turn = 0) =>
  "M" +
  Array.from({ length: sides }, (_, i) => {
    const a = turn + (i * 2 * Math.PI) / sides;
    return `${n(x + r * Math.cos(a))} ${n(y + r * Math.sin(a))}`;
  }).join("L") +
  "Z";

const drawings = {
  /** Soft waves along the bottom. */
  waves: (c: string[]) =>
    times(4, (i) => {
      const y = 250 + i * 62;
      return shape(
        `M0 ${y + 60}C200 ${y - 90} 330 ${y + 130} 540 ${y + 10}S780 ${y - 110} ${W} ${y - 60}V${H}H0Z`,
        c[i % c.length]!,
        0.18 + i * 0.09,
      );
    }),
  /** Thin lines that run side by side. */
  lines: (c: string[]) =>
    times(26, (i) =>
      strokes(
        `M${-60 + i * 7} ${H + 20}C${180 + i * 16} ${380 - i * 12} ${330 + i * 14} ${120 + i * 17} ${W + 20} ${-60 + i * 21}`,
        c[i % c.length]!,
        1.6,
        0.5,
      ),
    ),
  /** Light that opens from one point. */
  rays: (c: string[]) =>
    times(28, (i) => {
      const a = (i * Math.PI) / 14;
      const p = (t: number) => `${n(428 + 900 * Math.cos(t))} ${n(300 + 900 * Math.sin(t))}`;
      return shape(`M428 300L${p(a)}L${p(a + 0.11)}Z`, c[i % c.length]!, 0.32);
    }),
  /** A flower of circles, as on banknotes. */
  rosette: (c: string[]) =>
    strokes(
      times(24, (i) => {
        const a = (i * Math.PI) / 12;
        return ring(428 + 190 * Math.cos(a), 170 + 190 * Math.sin(a), 210);
      }),
      c[0]!,
      5,
      0.55,
    ),
  /** A mountain of cut stone. */
  peaks: (c: string[]) => {
    const at = (row: number, i: number) => {
      const half = row * 74 + (row ? 26 : 0);
      const x = 440 + (row ? (i / row - 0.5) * 2 * half : 0);
      const seed = row * 17 + i * 5 + 3;
      return `${n(x + (noise(seed) - 0.5) * 46)} ${n(100 + row * 76 + (noise(seed + 1) - 0.5) * 40)}`;
    };
    return times(6, (row) =>
      times(2 * row + 1, (i) => {
        const k = i >> 1;
        const d =
          i % 2 === 0
            ? `M${at(row, k)}L${at(row + 1, k)}L${at(row + 1, k + 1)}Z`
            : `M${at(row, k)}L${at(row, k + 1)}L${at(row + 1, k + 1)}Z`;
        const tone = noise(row * 31 + i * 7);
        // Snow on the top, and forest at the foot.
        const snow =
          row < 1 + tone * 1.6
            ? 0
            : 1 + (((row > 3 ? 1 : 0) + Math.floor(tone * (c.length - 1))) % (c.length - 1));
        return shape(d, c[Math.min(snow, c.length - 1)]!, 0.62 + noise(i + row * 3) * 0.38);
      }),
    );
  },
  /** Large round leaves. */
  leaves: (c: string[]) =>
    [
      [150, 420, 270],
      [470, 330, 230],
      [720, 480, 260],
      [610, 130, 190],
      [300, 90, 150],
    ]
      .map(([x, y, r], i) => shape(ring(x!, y!, r!), c[i % c.length]!, 0.26))
      .join(""),
  /** Folded paper. */
  facets: (c: string[]) =>
    [
      "M0 0L380 0L120 540L0 540Z",
      "M380 0L620 0L300 540L120 540Z",
      "M620 0L856 0L856 120L300 540Z",
      "M856 120L856 540L520 540Z",
      "M250 0L856 330L856 420Z",
    ]
      .map((d, i) => shape(d, c[i % c.length]!, 0.16 + (i % 3) * 0.1))
      .join(""),
  /** Eight-pointed stars in a grid. */
  stars: (c: string[]) =>
    strokes(
      times(60, (i) => {
        const x = (i % 10) * 95;
        const y = Math.floor(i / 10) * 95 + 20;
        return polygon(x, y, 47, 4) + polygon(x, y, 47, 4, Math.PI / 4) + polygon(x + 47.5, y + 47.5, 22, 4);
      }),
      c[0]!,
      3,
      0.42,
    ),
  /** The earth and its lines. */
  globe: (c: string[]) =>
    shape(ring(500, 300, 230), c[0]!, 0.28) +
    strokes(
      times(5, (i) => {
        const rx = 230 * Math.sin((i * Math.PI) / 10);
        return `M500 70A${n(rx)} 230 0 0 1 500 530A${n(rx)} 230 0 0 1 500 70`;
      }) +
        times(7, (i) => {
          const y = (i - 3) * 62;
          const half = Math.sqrt(230 * 230 - y * y);
          return `M${n(500 - half)} ${300 + y}H${n(500 + half)}`;
        }) +
        ring(500, 300, 230),
      c[1] ?? c[0]!,
      2.5,
      0.55,
    ),
  /** One hexagon inside another. */
  hexagons: (c: string[]) =>
    times(6, (i) => shape(polygon(560, 300, 330 - i * 54, 6, i * 0.16), c[i % c.length]!, 0.2)),
  /** A city at the bottom. */
  skyline: (c: string[]) =>
    times(30, (i) => {
      const h = 60 + noise(i + 4) * 190 * (1 - i / 44);
      return shape(`M${i * 29} ${H}V${n(H - h)}h26V${H}Z`, c[i % c.length]!, 0.55);
    }),
  /** Spots of colored light. */
  glow: (c: string[]) =>
    [
      [90, 40, 420],
      [780, 500, 460],
      [720, 20, 330],
    ]
      .map(
        ([x, y, r], i) =>
          `<radialGradient id="g${i}"><stop stop-color="${c[i % c.length]}" stop-opacity=".85"/><stop offset="1" stop-color="${c[i % c.length]}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#g${i})"/>`,
      )
      .join(""),
  /** Two circles that cross. */
  discs: (c: string[]) =>
    shape(ring(470, 300, 290), c[0]!, 0.5) + shape(ring(770, 300, 290), c[1] ?? c[0]!, 0.42),
  /** Rings around a corner. */
  arcs: (c: string[]) =>
    times(9, (i) =>
      strokes(ring(800, 560, 120 + i * 74), c[i % c.length]!, 34 - i * 2.6, n2(0.6 - i * 0.055)),
    ),
  /** Dots that fade away. */
  dots: (c: string[]) =>
    times(15, (row) =>
      shape(
        times(23, (i) => {
          const r = 1 + (i / 23) * (1 - row / 18) * 13;
          return ring(20 + i * 37, 20 + row * 37, r);
        }),
        c[row % c.length]!,
        0.34,
      ),
    ),
  /** The curves of a banknote. */
  guilloche: (c: string[]) =>
    times(3, (k) =>
      strokes(
        "M" +
          Array.from({ length: 241 }, (_, i) => {
            const a = (i * Math.PI) / 60;
            const r = 200 + k * 62 + 46 * Math.cos(a * 5.5 + k);
            return `${n(428 + r * 1.55 * Math.cos(a))} ${n(270 + r * Math.sin(a))}`;
          }).join("L"),
        c[k % c.length]!,
        2.4,
        0.5,
      ),
    ),
  /** Bold slanted bands. */
  bands: (c: string[]) =>
    c.map((color, i) => shape(`M${470 + i * 150} 0h150l-130 ${H}h-150Z`, color, 0.8)).join(""),
  /** Arrows that point forward. */
  chevrons: (c: string[]) =>
    times(4, (i) => {
      const x = 380 + i * 130;
      return shape(`M${x} 0h95l130 270l-130 270h-95l130 -270Z`, c[i % c.length]!, 0.3 + i * 0.12);
    }),
  /** Stripes from side to side, in all of the colors. */
  stripes: (c: string[]) =>
    c.map((color, i) => shape(`M0 ${n((i * H) / c.length)}h${W}V${H}H0Z`, color)).join(""),
  /** A few thick curves. */
  curves: (c: string[]) =>
    times(4, (i) =>
      strokes(
        `M${-20 + i * 90} ${H + 20}C${120 + i * 70} ${300 - i * 30} ${380 + i * 60} ${330 - i * 60} ${W + 20} ${170 - i * 70}`,
        c[i % c.length]!,
        5,
        0.8,
      ),
    ),
  /** Wide ribbons along the left side. */
  ribbons: (c: string[]) =>
    c
      .map((color, i) =>
        strokes(
          `M${-60 + i * 62} ${H + 40}C${40 + i * 62} 400 ${-90 + i * 62} 240 ${90 + i * 62} -40`,
          color,
          44,
          0.9,
        ),
      )
      .join(""),
  /** Large round patches of color in the corners. */
  patches: (c: string[]) =>
    [
      [540, 640, 210],
      [800, 560, 260],
      [620, -60, 190],
    ]
      .map(([x, y, r], i) => shape(ring(x!, y!, r!), c[i % c.length]!, i < 2 ? 0.95 : 0.6))
      .join(""),
  /** Standing bars with round ends. */
  bars: (c: string[]) =>
    times(
      6,
      (i) =>
        `<rect x="${430 + i * 66}" y="${n(120 + noise(i + 2) * 190)}" width="48" height="${n(130 + noise(i + 9) * 150)}" rx="24" fill="${c[i % c.length]}" opacity=".55"/>`,
    ),
  /** One large arrow. */
  forward: (c: string[]) =>
    times(2, (i) =>
      shape(`M${330 + i * 190} 0h150l190 270l-190 270h-150l190 -270Z`, c[i % c.length]!, i ? 0.95 : 0.8),
    ),
  /** Sails, one behind the other. */
  sails: (c: string[]) =>
    times(5, (i) =>
      shape(
        `M${W} ${-40 + i * 40}Q${330 + i * 95} ${170 + i * 40} ${230 + i * 130} ${H}H${W}Z`,
        c[i % c.length]!,
        0.24,
      ),
    ),
};

/** The drawings that a face can have. */
export type Art = keyof typeof drawings;
export const arts = Object.keys(drawings) as Art[];

const drawn = new Map<string, string>();
export const dataUri = (svg: string) =>
  "data:image/svg+xml," +
  encodeURIComponent(svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"')).replace(
    /[()']/g,
    (char) => "%" + char.charCodeAt(0).toString(16),
  );

const BAND = 128;

/** Draws a face as an SVG address for `background-image`. */
export function drawFace(face: Face): string {
  const key = JSON.stringify(face);
  let uri = drawn.get(key);
  if (!uri) {
    const { colors, art, accents, band } = face;
    const stops = colors.map((color, i) => {
      const offset = colors.length > 1 ? i / (colors.length - 1) : 0;
      return `<stop offset="${n2(offset)}" stop-color="${color}"/>`;
    });
    const picture = art && drawings[art] ? drawings[art](accents?.length ? accents : ["#fff"]) : "";
    uri = dataUri(
      `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><linearGradient id="b" x2="1" y2="1">${stops.join("")}</linearGradient><path fill="url(#b)" d="M0 0h${W}v${H}H0z"/>${picture}${
        band ? `<path fill="${band}" d="M0 0h${W}v${BAND}H0z"/>` : ""
      }</svg>`,
    );
    // The faces of an application are few. Colors that change all the time aren't kept.
    if (drawn.size > 300) drawn.clear();
    drawn.set(key, uri);
  }
  return uri;
}
