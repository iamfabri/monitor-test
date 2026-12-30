import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import motion from "../motion.js";
import { ADS } from "../src/ads.mjs";
import { TESTS, UI } from "../src/content.mjs";
import stageRules from "../stage.js";
import { sampleCount } from "../src/examples.mjs";

const { frameStep, framesElapsed, motionStep, refreshRate, createRateMeter, drawnRate, gridSpan } = motion;
const { heldKey, canvasSize, scaled, trustedScreen, bestResolution } = stageRules;

test("the step is a whole number of pixels, at least one", () => {
  assert.equal(frameStep(960, 179), 5);
  assert.equal(frameStep(960, 60), 16);
  assert.equal(frameStep(240, 1000), 1);
});

test("dropped frames are made up for", () => {
  assert.equal(framesElapsed(1000 / 180, 180), 1);
  assert.equal(framesElapsed(3000 / 180, 180), 3);
  assert.equal(framesElapsed(0, 180), 1);
});

test("the grid uses whole cells with a margin", () => {
  for (const size of [375, 812, 1440, 3440]) {
    const { cells, start } = gridSpan(size, 80, 20);
    assert.ok(start >= 20 && start + cells * 80 <= size - 20, String(size));
  }
});

test("every test has steps and one sample per sign", () => {
  for (const item of TESTS) {
    assert.equal(item.en.steps.length, item.pt.steps.length, item.id);
    assert.equal(item.en.lookFor.length, sampleCount(item.id), item.id);
    assert.equal(item.pt.lookFor.length, sampleCount(item.id), item.id);
  }
});

test("English and Portuguese have the same texts", () => {
  assert.deepEqual(Object.keys(UI.pt), Object.keys(UI.en));
  for (const item of TESTS) {
    assert.deepEqual(Object.keys(item.pt), Object.keys(item.en), item.id);
    assert.equal(item.pt.lookFor.length, item.en.lookFor.length, item.id);
    assert.equal(item.pt.faq.length, item.en.faq.length, item.id);
  }
});

const read = path => readFileSync(new URL(`../${path}index.html`, import.meta.url), "utf8");

test("checkup and privacy pages never carry ads", () => {
  for (const path of ["full-checkup/", "privacy/", "pt-br/checkup-completo/", "pt-br/privacidade/"]) {
    assert.doesNotMatch(read(path), /ads\.js|class="ad"|id="adblock"|data-ads/, path);
  }
});

test("with ads switched off no page carries ad code", { skip: ADS.on }, () => {
  for (const path of ["", "ghosting-test/", "pt-br/", "pt-br/teste-ghosting/"]) {
    assert.doesNotMatch(read(path), /ads\.js|class="ad"|id="adblock"|data-ads|googlesyndication/, path);
  }
});

test("no step is calculated before the rate is known", () => {
  assert.equal(motionStep(960, 0), null);
  assert.equal(motionStep(960, 179), 5);
});

test("the rate meter reports only its latest run", () => {
  const queue = new Map();
  let next = 0;
  const rates = [];
  const meter = createRateMeter(step => (queue.set(++next, step), next), handle => queue.delete(handle), rate => rates.push(rate));
  const refresh = (hertz, frames) => {
    for (let i = 1; i <= frames; i++) {
      const pending = [...queue.values()];
      queue.clear();
      pending.forEach(step => step((i * 1000) / hertz));
    }
  };

  meter.start();
  refresh(90, 30); // interrupted before it has enough frames
  assert.equal(meter.busy, true);
  meter.start();
  refresh(179, 61);
  assert.deepEqual(rates, [179]);
  assert.equal(meter.busy, false);
});

test("the drawn rate shows dropped frames", () => {
  assert.equal(drawnRate(180, 1000), 180);
  assert.equal(drawnRate(91, 1011), 90);
});

test("the rate survives rounded frame times and dropped frames", () => {
  for (const rate of [60, 75, 90, 120, 144, 165, 180, 240, 360]) {
    const times = Array.from({ length: 61 }, (_, i) => Math.round((i * 10000) / rate) / 10);
    const gaps = times.slice(1).map((time, i) => time - times[i]);
    assert.equal(refreshRate(gaps), rate, `${rate} Hz`);
    assert.equal(refreshRate([...gaps.slice(0, 50), ...gaps.slice(50).map(gap => gap * 2)]), rate, `${rate} Hz, dropped frames`);
  }
});

test("a held key answers nothing, except Tab moving the focus", () => {
  assert.equal(heldKey({ repeat: true, key: "o" }), true);
  assert.equal(heldKey({ repeat: true, key: "Enter" }), true);
  assert.equal(heldKey({ repeat: false, key: "o" }), false);
  assert.equal(heldKey({ repeat: true, key: "Tab" }), false);
});

test("the canvas matches the physical pixels on a fractional scale", () => {
  // 2560 px at 150%: the page is 1706.67 px wide, but may be reported as 1707.
  assert.equal(canvasSize(2560 / 1.5, 1440 / 1.5, 1.5, null).width, 2560);
  assert.deepEqual(canvasSize(1707, 960, 1.5, { inlineSize: 2560, blockSize: 1440 }), { width: 2560, height: 1440 });
});

test("letters follow the scale on whole pixels", () => {
  assert.equal(scaled(8, 1), 8);
  assert.equal(scaled(8, 1.5), 12);
  assert.equal(scaled(8, 3), 24);
  assert.equal(scaled(9, 1.25), 11);
});

// Answers "device-width" queries like a browser whose real screen is width x height.
const device = (width, height) => query => [...query.matchAll(/(min|max)-device-(width|height): (\d+)px/g)]
  .every(([, limit, side, value]) => limit === "min" ? (side === "width" ? width : height) >= value : (side === "width" ? width : height) <= value);

test("a hidden screen size is noticed, zoom and scale are not mistaken for it", () => {
  assert.equal(trustedScreen(2560, 1440, device(1745, 1302)), false); // Brave
  assert.equal(trustedScreen(3440, 1440, device(3440, 1440)), true);
  assert.equal(trustedScreen(1707, 960, device(1706.67, 960)), true); // 2560 px at 150%
  assert.equal(trustedScreen(3127, 1309, device(3127.27, 1309.09)), true); // Firefox at 110% zoom
  assert.equal(trustedScreen(390, 844, device(844, 390)), true); // phone on its side
  assert.equal(trustedScreen(1920, 1080, () => false), true); // no such media query
});

test("the resolution is measured, reported or hidden, never guessed", () => {
  const brave = { width: 2560, height: 1440, ratio: 1, trusted: false };
  assert.equal(bestResolution({ ...brave, measured: null }), null);
  assert.deepEqual(bestResolution({ ...brave, measured: [3440, 1440] }), [3440, 1440]);
  const honest = { width: 1920, height: 1080, ratio: 1, trusted: true };
  assert.deepEqual(bestResolution({ ...honest, measured: null }), [1920, 1080]);
  assert.deepEqual(bestResolution({ ...honest, measured: [1920, 1024] }), [1920, 1080]); // a notice bar in fullscreen
  assert.deepEqual(bestResolution({ width: 1707, height: 960, ratio: 1.5, trusted: true, measured: [2560, 1440] }), [2560, 1440]); // rounding
  assert.deepEqual(bestResolution({ width: 3440, height: 1440, ratio: 1.1, trusted: true, measured: [3440, 1440] }), [3440, 1440]); // zoom
  assert.deepEqual(bestResolution({ width: 360, height: 800, ratio: 3, trusted: true, measured: [1080, 2316] }), [1080, 2400]); // phone camera area
});

test("the home can measure the resolution, and the rate warns about other screens", () => {
  for (const [code, home, ghosting, pixels] of [["en", "", "ghosting-test/", "dead-pixel-test/"], ["pt", "pt-br/", "pt-br/teste-ghosting/", "pt-br/teste-pixel-morto/"]]) {
    assert.match(read(home), new RegExp(`id="measure" hidden>${UI[code].measure}<`));
    assert.ok(read(home).includes(UI[code].otherScreen), home);
    assert.match(read(home), /id="measure-message" role="status"/);
    assert.ok(read(code === "en" ? "full-checkup/" : "pt-br/checkup-completo/").includes(`${UI[code].refresh} (${UI[code].byBrowser})`));
    assert.ok(read(ghosting).includes(UI[code].otherScreen), ghosting);
    assert.ok(!read(pixels).includes(UI[code].otherScreen), pixels);
  }
});
