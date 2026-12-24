// Simulated (exaggerated) samples of each test, in the same order as "lookFor" in content.mjs.
import { TESTS } from "./content.mjs";

const svg = (inner, fit = "xMidYMid slice") => `<svg viewBox="0 0 160 90" preserveAspectRatio="${fit}">${inner}</svg>`;
const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const full = fill => rect(0, 0, 160, 90, fill);
const repeat = (count, item) => Array.from({ length: count }, (_, i) => item(i)).join("");
const gray = v => `rgb(${v},${v},${v})`;

const ramp = (id, to, from = "#000") => `<defs><linearGradient id="${id}"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>${full(`url(#${id})`)}`;
// The same 8 levels and labels as the test; brightness is exaggerated so the thumbnail can be read.
const squares = (background, labels, values) => svg(full(background) + values.map((v, i) =>
  `${rect(3 + i * 19.7, 33, 16, 24, gray(v))}<text x="${11 + i * 19.7}" y="68" font-size="7" font-family="system-ui, sans-serif" text-anchor="middle" fill="#808080">${labels[i]}</text>`).join(""), "xMidYMid meet");
const DARK = [2, 4, 6, 8, 12, 16, 24, 32];
const LIGHT = [253, 251, 249, 247, 243, 239, 231, 223];
// 144 x 80 grid; cells are 16 high, and as wide as asked (16 is square).
const grid = (cell = 16) => `<g stroke="#fff" stroke-width=".7">${repeat(144 / cell + 1, i => `<path d="M${8 + i * cell} 5V85"/>`)}${repeat(6, i => `<path d="M8 ${5 + i * 16}H152"/>`)}</g>`;
const circle = (rx, ry) => `<ellipse cx="80" cy="45" rx="${rx}" ry="${ry}" fill="none" stroke="#fff" stroke-width="2"/>`;
const border = sides => `<path d="${sides}" fill="none" stroke="#3ddc97" stroke-width="3"/>`;
const words = (fill, extra = "") => `<g fill="${fill}" font-family="system-ui, sans-serif" ${extra}><text x="14" y="42" font-size="30" font-weight="700">Aa 0123</text><text x="14" y="68" font-size="15">quick brown fox</text></g>`;

const DRAWINGS = {
  // dead pixel, stuck pixel, dead red subpixel (cyan on white), clean
  pixels: [
    svg(full("#d92d2d") + rect(77, 42, 6, 6, "#000")),
    svg(full("#000") + rect(77, 42, 6, 6, "#35ff5a")),
    svg(full("#fff") + rect(77, 42, 6, 6, "#00ffff")),
    svg(full("#d92d2d")),
  ],
  // smooth, banding, color tint
  gradients: [
    svg(ramp("ex-smooth", "#fff")),
    svg(repeat(6, i => rect(i * 26.7, 0, 27, 90, gray(i * 51)))),
    svg(ramp("ex-tint", "#ffd9b0", "#140a00")),
  ],
  // all distinct, crushed blacks, clipped whites
  levels: [
    squares("#000", DARK, [20, 28, 36, 44, 56, 68, 84, 100]),
    squares("#000", DARK, [0, 0, 0, 0, 30, 46, 68, 90]),
    squares("#fff", LIGHT, [255, 255, 255, 255, 228, 214, 194, 174]),
  ],
  // correct, stretched, cut off
  geometry: [
    svg(full("#000") + grid() + circle(34, 34) + border("M2 2H158V88H2Z"), "xMidYMid meet"),
    svg(full("#000") + grid(24) + circle(51, 34) + border("M2 2H158V88H2Z"), "xMidYMid meet"),
    svg(full("#000") + grid() + circle(40, 40) + border("M2 2H158"), "xMidYMid meet"),
  ],
  // crisp, blurry, colored fringes
  text: [
    svg(full("#fff") + words("#000")),
    svg(full("#fff") + words("#000", 'style="filter: blur(1.1px)"')),
    svg(full("#fff") + words("#e5243b", 'transform="translate(-1.4 0)" opacity=".8"') + words("#1b50e0", 'transform="translate(1.4 0)" opacity=".8"') + words("#000")),
  ],
};

export function sample(id, index, up, label) {
  const image = cls => `<img class="${cls}" src="${up}assets/lira-thumb.webp" alt="" width="256" height="256">`;
  const attributes = `role="img" aria-label="${label}"`;
  if (id !== "ghosting") return `<div class="sample drawing" ${attributes}>${DRAWINGS[id][index]}</div>`;
  const kind = ["clean", "smear", "halo"][index];
  return `<div class="sample ${kind}" ${attributes}>${index ? image("trail far") + image("trail near") : ""}${image("body")}</div>`;
}

export const sampleCount = id => id === "ghosting" ? 3 : DRAWINGS[id].length;
