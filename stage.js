"use strict";

// Pure rules of the test screen, shared by the page and `node --test`.
// Regras puras da tela de teste, usadas pela página e pelo `node --test`.

// A held key repeats: it would answer the whole checkup or flash the colors.
function heldKey({ repeat, key }) {
  return Boolean(repeat) && key !== "Tab";
}

// Physical size of the canvas. The browser's own measure ("box") wins, because CSS size times
// scale can miss by one pixel on fractional scales, and that blurs the whole test.
function canvasSize(width, height, ratio, box) {
  if (box) return { width: box.inlineSize, height: box.blockSize };
  return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
}

// Sizes in the test follow the screen scale, on whole pixels so the letters stay sharp.
function scaled(size, ratio) {
  return Math.max(1, Math.round(size * ratio));
}

// Browsers that hide the screen report one size in "screen" and another in the media queries.
// One pixel of slack covers zoom and fractional scales; phones may swap the sides when turned.
function trustedScreen(width, height, matches) {
  if (!matches("(min-device-width: 1px)")) return true; // no way to compare
  const fits = (w, h) => matches(`(min-device-width: ${w - 1}px) and (max-device-width: ${w + 1}px) and (min-device-height: ${h - 1}px) and (max-device-height: ${h + 1}px)`);
  return fits(width, height) || fits(height, width);
}

// Best known resolution, or null when the browser hides it. When the browser tells the screen size,
// a fullscreen measure only fixes rounding and zoom, which keep the proportions. A notice bar or a
// phone's camera area changes them, and then the reported size is the right one.
function bestResolution({ width, height, ratio, trusted, measured }) {
  if (!trusted) return measured ?? null;
  const sameShape = measured && Math.abs(measured[1] - (measured[0] * height) / width) <= 2;
  return sameShape ? measured : [Math.round(width * ratio), Math.round(height * ratio)];
}

if (typeof module !== "undefined") module.exports = { heldKey, canvasSize, scaled, trustedScreen, bestResolution };
