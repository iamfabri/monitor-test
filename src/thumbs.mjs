// Small drawings of what each test shows, used on the home cards.
const svg = inner => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const repeat = (count, item) => Array.from({ length: count }, (_, i) => item(i)).join("");

// The original Lira art, reduced, repeated as a trail. "__ROOT__" is filled in by the build.
const lira = (x, opacity) => `<image href="__ROOT__assets/lira-thumb.webp" x="${x}" y="8" width="84" height="84" opacity="${opacity}"/>`;

export const THUMBS = {
  pixels: svg(["#000", "#fff", "#f00", "#0f0", "#00f", "#808080"].map((color, i) => rect(i * 26.7, 0, 27, 100, color)).join("")),
  ghosting: svg(rect(0, 0, 160, 100, "#808080") + lira(-2, 0.18) + lira(22, 0.35) + lira(48, 0.6) + lira(76, 1)),
  gradients: svg(`<defs><linearGradient id="ramp"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>${rect(0, 0, 160, 100, "url(#ramp)")}`),
  levels: svg(rect(0, 0, 160, 100, "#000") + [18, 24, 30, 38, 48, 60, 76, 96].map((v, i) => rect(6 + i * 19, 41, 15, 18, `rgb(${v},${v},${v})`)).join("")),
  geometry: svg(rect(0, 0, 160, 100, "#000") + `<g stroke="#fff" stroke-width=".7">${repeat(9, i => `<path d="M${16 + i * 16} 0V100"/>`)}${repeat(5, i => `<path d="M0 ${18 + i * 16}H160"/>`)}</g><circle cx="80" cy="50" r="40" fill="none" stroke="#3ddc97" stroke-width="2.5"/>`),
  text: svg(rect(0, 0, 160, 100, "#fff") + `<g fill="#000" font-family="system-ui, sans-serif"><text x="10" y="34" font-size="28" font-weight="700">Aa 0123</text><text x="10" y="60" font-size="16">quick brown fox</text><text x="10" y="82" font-size="11">jumps over the lazy dog</text></g>`),
};
