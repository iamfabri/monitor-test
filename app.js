"use strict";

// Runtime texts only; page texts live in src/content.mjs.
const TEXT = {
  en: { speed: "px per second", perFrame: "px per frame", black: "Black", white: "White", measuring: "measuring…", test: "Test {a} of {b}", color: "color {a} of {b}", screen: "screen {a} of {b}", unseen: "You saw {a} of {b} screens. See the others, or press OK again to confirm.", adjust: "what it means and what to adjust", hidden: "Hidden by the browser", measured: "measured in fullscreen", failed: "Could not measure: fullscreen did not open or was closed too soon.", slow: "only {n} frames per second: close other programs or use a smaller window" },
  pt: { speed: "px por segundo", perFrame: "px por quadro", black: "Preto", white: "Branco", measuring: "medindo…", test: "Teste {a} de {b}", color: "cor {a} de {b}", screen: "tela {a} de {b}", unseen: "Você viu {a} de {b} telas. Veja as outras ou aperte OK de novo para confirmar.", adjust: "o que significa e o que ajustar", hidden: "Protegida pelo navegador", measured: "medida em tela cheia", failed: "Não deu para medir: a tela cheia não abriu ou fechou antes da hora.", slow: "só {n} quadros por segundo: feche outros programas ou use uma janela menor" },
};
const language = document.documentElement.lang.startsWith("pt") ? "pt" : "en";

const fill = (text, a, b) => text.replace("{a}", a).replace("{b}", b);

const COLORS = [
  { color: "#000000", en: "Black", pt: "Preto" },
  { color: "#ffffff", en: "White", pt: "Branco" },
  { color: "#ff0000", en: "Red", pt: "Vermelho" },
  { color: "#00ff00", en: "Green", pt: "Verde" },
  { color: "#0000ff", en: "Blue", pt: "Azul" },
  { color: "#808080", en: "Gray", pt: "Cinza" },
];

const SPEEDS = [240, 480, 960, 1440, 1920];

const lira = new Image();
lira.onload = () => { if (stage && !stage.hidden) draw(); };

// Colored text and 1px stripes: with 4:2:2 or 4:2:0 they smear or merge into one color.
function drawChroma(ctx, w, h) {
  const pairs = [["#ff0000", "#000000"], ["#0000ff", "#ff0000"], ["#ff00ff", "#00ff00"], ["#ff0000", "#0000ff"]];
  const band = Math.ceil(h / pairs.length);
  const px = size => scaled(size, window.devicePixelRatio);
  ctx.textAlign = "left";
  pairs.forEach(([ink, back], i) => {
    const top = i * band;
    ctx.fillStyle = back;
    ctx.fillRect(0, top, w, band);
    ctx.fillStyle = ink;
    let y = top + px(24);
    for (let size = 10; size <= 18 && y < top + band - px(40); size += 4) {
      ctx.font = `${px(size)}px system-ui`;
      ctx.fillText("The quick brown fox jumps over the lazy dog · 0123456789 · ".repeat(12), px(20), y);
      y += px(size * 1.8);
    }
    // The stripes stay one physical pixel wide on any scale.
    for (let x = px(20); x < w - px(20); x += 2) ctx.fillRect(x, top + band - px(32), 1, px(24));
  });
  return "";
}

const TESTS = [
  {
    id: "pixels",
    pages: COLORS.length,
    draw(ctx, w, h, page) {
      ctx.fillStyle = COLORS[page].color;
      ctx.fillRect(0, 0, w, h);
      return COLORS[page][language];
    },
  },
  {
    id: "ghosting",
    pages: 1,
    animated: true,
    draw(ctx, w, h, page, time) {
      const lane = h / 3;
      const size = lane * 0.85;
      const step = motionStep(SPEEDS[state.speed], state.rate);
      // Until the rate is known the character stands still.
      const x = step ? ((state.tick * step) % Math.round(w + size)) - size : (w - size) / 2;
      // Only the first frame paints the whole lanes; later ones repaint just where she was, which is much cheaper.
      ["#000000", "#808080", "#ffffff"].forEach((back, i) => {
        const top = Math.round(i * lane + (lane - size) / 2);
        ctx.fillStyle = back;
        if (state.drawnX === null) ctx.fillRect(0, i * lane, w, lane);
        else ctx.fillRect(state.drawnX - 1, top - 1, Math.ceil(size) + 2, Math.ceil(size) + 2);
        if (lira.naturalWidth > 0) ctx.drawImage(lira, Math.round(x), top, size, size);
      });
      state.drawnX = Math.round(x);
      const text = TEXT[language];
      if (!step) return text.measuring;
      const speed = `${step * state.rate} ${text.speed} · ${step} ${text.perFrame} · ${state.rate} Hz`;
      return state.slowRate ? `${speed} · ${text.slow.replace("{n}", state.slowRate)}` : speed;
    },
  },
  {
    id: "gradients",
    pages: 1,
    draw(ctx, w, h) {
      ["#ffffff", "#ff0000", "#00ff00", "#0000ff"].forEach((color, i) => {
        const gradient = ctx.createLinearGradient(0, 0, w, 0);
        gradient.addColorStop(0, "#000000");
        gradient.addColorStop(1, color);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, (i * h) / 4, w, h / 4 + 1);
      });
      return "";
    },
  },
  {
    id: "levels",
    pages: 2,
    draw(ctx, w, h, page) {
      const dark = page === 0;
      ctx.fillStyle = dark ? "#000000" : "#ffffff";
      ctx.fillRect(0, 0, w, h);
      const values = dark ? [2, 4, 6, 8, 12, 16, 24, 32] : [253, 251, 249, 247, 243, 239, 231, 223];
      const size = Math.min(w / 10, h / 4);
      // The numbers stay readable on small screens, without growing into their neighbors.
      const font = Math.round(Math.max(size / 6, Math.min(scaled(10, window.devicePixelRatio), size * 0.45)));
      ctx.font = `${font}px system-ui`;
      ctx.textAlign = "center";
      values.forEach((v, i) => {
        const x = (w - size * values.length * 1.15) / 2 + i * size * 1.15;
        ctx.fillStyle = `rgb(${v} ${v} ${v})`;
        ctx.fillRect(x, (h - size) / 2, size, size);
        ctx.fillStyle = "#808080";
        ctx.fillText(v, x + size / 2, (h + size) / 2 + Math.max(size / 4, font * 1.2));
      });
      return TEXT[language][dark ? "black" : "white"];
    },
  },
  {
    id: "geometry",
    pages: 1,
    draw(ctx, w, h) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      // Only whole cells, centered, so every square on screen should look the same.
      const step = 80;
      const across = gridSpan(w, step, 20);
      const down = gridSpan(h, step, 20);
      ctx.beginPath();
      for (let i = 0; i <= across.cells; i++) { const x = across.start + i * step + 0.5; ctx.moveTo(x, down.start); ctx.lineTo(x, down.start + down.cells * step); }
      for (let i = 0; i <= down.cells; i++) { const y = down.start + i * step + 0.5; ctx.moveTo(across.start, y); ctx.lineTo(across.start + across.cells * step, y); }
      ctx.stroke();
      ctx.strokeStyle = "#3ddc97";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(across.cells, down.cells) * step * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      return "";
    },
  },
  {
    id: "text",
    pages: 3,
    draw(ctx, w, h, page) {
      if (page === 2) return drawChroma(ctx, w, h);
      const light = page === 0;
      ctx.fillStyle = light ? "#ffffff" : "#000000";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = light ? "#000000" : "#ffffff";
      ctx.textAlign = "left";
      const px = size => scaled(size, window.devicePixelRatio);
      let y = px(40);
      for (let size = 8; y < h; size = size >= 24 ? 8 : size + 2) {
        ctx.font = `${px(size)}px system-ui`;
        ctx.fillText(`${size}px · The quick brown fox jumps over the lazy dog · 0123456789 · `.repeat(8), px(20), y);
        y += px(size * 1.8);
      }
      return "";
    },
  },
];

// In the full checkup the current test changes; on the other pages it is fixed.
const checkupData = document.getElementById("checkup");
const checkup = checkupData && JSON.parse(checkupData.textContent);
let test = TESTS.find(item => item.id === (checkup ? checkup.tests[0].id : document.body.dataset.test));
let step = 0;
let results = [];
let opener = null;
const menu = document.getElementById("menu");
const stage = document.getElementById("stage");
const canvas = document.getElementById("screen");
const context = canvas?.getContext("2d");
const state = { page: 0, speed: 2, rate: 0, frame: 0, tick: 0, last: 0, idleTimer: 0, keysTimer: 0, screen: "", drawnX: null, slowRate: 0, stayOpen: false, swipeX: null, box: null, seen: new Set(), warned: false, place: "", areaTimer: 0, misses: 0, rechecked: false };

function remember(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

function recall(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

// Where the window is, leaving zoom out: a measured resolution is only good for its own screen.
function screenPlace() {
  return [screen.width, screen.height, screen.availLeft, screen.availTop].join();
}

function recallResolution() {
  try {
    const saved = JSON.parse(sessionStorage.getItem("resolution"));
    return saved?.place === screenPlace() ? saved.size : null;
  } catch { return null; }
}

function saveResolution(place, size) {
  try { sessionStorage.setItem("resolution", JSON.stringify({ place, size })); } catch {}
}

// In fullscreen the stage covers the whole screen. Entering and leaving pass through other sizes,
// so only a size that stays for a moment counts.
function measureResolution() {
  clearTimeout(state.areaTimer);
  if (!document.fullscreenElement) return;
  state.areaTimer = setTimeout(() => {
    if (!document.fullscreenElement || stage.hidden) return;
    saveResolution(state.place, [canvas.width, canvas.height]);
  }, 400);
}

// The Measure button: a cover goes fullscreen just long enough to read its size.
async function measureNow() {
  const place = screenPlace();
  const message = document.getElementById("measure-message");
  message.textContent = "";
  let saved = false;
  const cover = document.createElement("div");
  cover.id = "cover";
  cover.textContent = TEXT[language].measuring;
  document.body.append(cover);
  let box = null;
  let observer;
  try {
    observer = new ResizeObserver(([entry]) => { box = entry.devicePixelContentBoxSize?.[0]; });
    observer.observe(cover, { box: "device-pixel-content-box" });
  } catch {}
  try {
    await cover.requestFullscreen();
    let size = "";
    // Going fullscreen may pass through other sizes: wait until two readings match.
    for (let tries = 0; tries < 8 && document.fullscreenElement === cover; tries++) {
      await new Promise(done => setTimeout(done, 300));
      const area = cover.getBoundingClientRect();
      const { width, height } = canvasSize(area.width, area.height, window.devicePixelRatio, box);
      if (document.fullscreenElement === cover && size === `${width}x${height}`) {
        saveResolution(place, [width, height]);
        saved = true;
        break;
      }
      size = `${width}x${height}`;
    }
    if (document.fullscreenElement) await document.exitFullscreen();
  } catch {} // refused
  observer?.disconnect();
  cover.remove();
  showScreenInfo();
  document.getElementById("measure").focus(); // fullscreen took the focus away
  if (!saved) message.textContent = TEXT[language].failed;
}

function showScreenInfo() {
  if (!document.getElementById("resolution")) return;
  const ratio = window.devicePixelRatio;
  const measured = recallResolution();
  const trusted = trustedScreen(screen.width, screen.height, query => matchMedia(query).matches);
  const size = bestResolution({
    width: screen.width, height: screen.height, ratio, measured, trusted,
  });
  const field = document.getElementById("resolution");
  field.textContent = size ? size.join(" × ") : TEXT[language].hidden;
  field.classList.toggle("words", !size);
  if (size && size === measured) {
    const note = document.createElement("small");
    note.textContent = ` (${TEXT[language].measured})`;
    field.append(note);
  }
  // Stays after measuring: such a browser also hides that the window went to another screen.
  const button = document.getElementById("measure");
  if (button) button.hidden = trusted || !document.fullscreenEnabled;
  document.getElementById("scale").textContent = `${Math.round(ratio * 100)}%`;
}

// Anything that changes when the window goes to another screen.
function screenSignature() {
  return [screen.width, screen.height, screen.availLeft, screen.availTop, window.devicePixelRatio].join();
}

// The browser draws once per screen refresh, so an idle page gives the rate.
const meter = createRateMeter(step => requestAnimationFrame(step), handle => cancelAnimationFrame(handle), rate => {
  state.rate = rate;
  const field = document.getElementById("refresh");
  if (field) field.textContent = `${rate} Hz`;
  if (stage && !stage.hidden && test.animated) animate();
});

function checkScreen() {
  const signature = screenSignature();
  if (signature === state.screen) return;
  state.screen = signature;
  state.rate = 0;
  if (stage && !stage.hidden) render();
  else meter.start();
}

function draw(time = performance.now()) {
  const detail = test.draw(context, canvas.width, canvas.height, state.page, time);
  const words = TEXT[language];
  const pages = test.pages > 1 ? fill(test.id === "pixels" ? words.color : words.screen, state.page + 1, test.pages) : "";
  const place = checkup ? fill(words.test, step + 1, TESTS.length) : "";
  const name = checkup ? checkup.tests[step].name : document.body.dataset.name;
  const text = [place, name, pages, detail].filter(Boolean).join(" · ");
  const status = document.getElementById("status");
  // Writing only on change avoids extra layout work during the motion test.
  if (status.textContent !== text) status.textContent = text;
}

function render() {
  cancelAnimationFrame(state.frame);
  const area = canvas.getBoundingClientRect();
  Object.assign(canvas, canvasSize(area.width, area.height, window.devicePixelRatio, state.box));
  measureResolution();
  state.seen.add(state.page);
  updateWarning();
  state.drawnX = null; // resizing clears the canvas
  state.slowRate = 0;
  draw();
  if (!test.animated) return;
  // Measuring while the test draws would time the drawing, not the screen.
  if (!state.rate || meter.busy) {
    state.rate = 0;
    return meter.start();
  }
  animate();
}

function animate() {
  cancelAnimationFrame(state.frame);
  state.last = 0;
  let frames = 0;
  let total = 0;
  state.frame = requestAnimationFrame(function loop(time) {
    const gap = time - state.last;
    state.tick += state.last ? framesElapsed(gap, state.rate) : 1;
    // Once a second, compare the frames drawn with the measured rate. A long pause (hidden tab) does not count.
    if (state.last && gap < 500) {
      frames++;
      total += gap;
      if (total >= 1000) {
        if (checkRate(drawnRate(frames, total))) return;
        frames = total = 0;
      }
    }
    state.last = time;
    draw(time);
    state.frame = requestAnimationFrame(loop);
  });
}

// Some browsers hide that the window went to another screen. When the frames stop matching the rate
// for two seconds, measure again; only if the rate is confirmed is the drawing to blame.
function checkRate(drawn) {
  if (Math.abs(drawn - state.rate) <= state.rate * 0.1) {
    state.misses = state.slowRate = 0;
    state.rechecked = false;
    return false;
  }
  if (++state.misses < 2) return false;
  if (state.rechecked) {
    state.slowRate = drawn < state.rate ? drawn : 0;
    return false;
  }
  state.misses = 0;
  state.rechecked = true;
  state.rate = 0;
  render();
  return true;
}

function wake() {
  stage.classList.remove("idle");
  clearTimeout(state.idleTimer);
  // Stays while the keyboard is on one of its buttons, or the focus would vanish with it.
  state.idleTimer = setTimeout(() => stage.querySelector("#bar :focus-visible") ? wake() : stage.classList.add("idle"), 3000);
}

// If the browser refuses fullscreen, the test goes on in the window.
function enterFullscreen() {
  stage.requestFullscreen?.()?.catch(() => {});
}

function start(fullscreen) {
  opener = document.activeElement;
  menu.hidden = true;
  stage.hidden = false;
  state.place = screenPlace();
  state.misses = 0;
  state.rechecked = false;
  if (fullscreen) enterFullscreen();
  state.rate = 0; // measured again on every start: the screen or its settings may have changed
  state.screen = screenSignature();
  if (checkup) results = [];
  show(0);
  stage.focus();
}

// The shortcut line is only a reminder: it leaves after a few seconds and the bar stays compact.
function showKeys() {
  const keys = document.getElementById("keys");
  keys.hidden = false;
  clearTimeout(state.keysTimer);
  state.keysTimer = setTimeout(() => { keys.hidden = true; }, 6000);
}

// Puts one test on the stage, keeping fullscreen between the checkup steps.
function show(index) {
  step = index;
  if (checkup) {
    test = TESTS[index];
    stage.querySelectorAll('[data-group="pages"]').forEach(item => { item.hidden = test.pages < 2; });
    stage.querySelectorAll('[data-group="speed"]').forEach(item => { item.hidden = !test.animated; });
    stage.querySelectorAll('[data-group="back"]').forEach(item => { item.hidden = index === 0; });
    document.getElementById("look").textContent = checkup.tests[index].look;
    document.getElementById("warning").hidden = true;
  }
  if (test.id === "ghosting" && !lira.src) lira.src = `${document.body.dataset.root}assets/lira.png`;
  state.page = 0;
  state.seen.clear();
  state.warned = false;
  showKeys();
  wake();
  render();
}

// The "screens not seen" warning follows the count and leaves once all were seen.
function updateWarning() {
  const warning = document.getElementById("warning");
  if (!warning || warning.hidden) return;
  if (state.seen.size < test.pages) warning.textContent = fill(TEXT[language].unseen, state.seen.size, test.pages);
  else warning.hidden = true;
}

function answer(result) {
  // One screen is enough to find a problem, but not to say that all is well.
  if (result === "ok" && state.seen.size < test.pages && !state.warned) {
    state.warned = true;
    const warning = document.getElementById("warning");
    warning.textContent = fill(TEXT[language].unseen, state.seen.size, test.pages);
    warning.hidden = false;
    return wake();
  }
  results[step] = result;
  if (step + 1 < TESTS.length) show(step + 1);
  else close();
}

function back() {
  if (step > 0) show(step - 1);
}

function showReport() {
  const info = ["resolution", "refresh", "scale"].map(id => {
    const field = document.getElementById(id);
    return [field.previousElementSibling.textContent, field.textContent];
  });
  const copy = document.getElementById("copy");
  copy.textContent = copy.dataset.label ??= copy.textContent; // a new summary has not been copied yet
  document.getElementById("summary").textContent = formatSummary(checkup.tests.map(item => item.name), results, info, checkup.results);
  // Each problem leads to the explanation of its test.
  document.getElementById("next").replaceChildren(...checkup.tests.filter((item, i) => results[i] === "problem").map(item => {
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.href = item.url;
    link.textContent = `${item.name}: ${TEXT[language].adjust}`;
    row.append(link);
    return row;
  }));
  const report = document.getElementById("report");
  report.hidden = false;
  openFromDisk(report);
  report.querySelector("h2").focus();
}

function close() {
  cancelAnimationFrame(state.frame);
  stage.hidden = true;
  menu.hidden = false;
  if (document.fullscreenElement) document.exitFullscreen();
  showScreenInfo();
  if (checkup && results.length) showReport();
  else opener?.focus();
  meter.start();
}

function turn(delta) {
  if (test.pages < 2) return;
  state.page = (state.page + delta + test.pages) % test.pages;
  render();
}

function changeSpeed(delta) {
  state.speed = Math.min(SPEEDS.length - 1, Math.max(0, state.speed + delta));
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    state.stayOpen = true;
    document.exitFullscreen();
  } else enterFullscreen();
}

document.getElementById("theme").addEventListener("click", () => {
  const root = document.documentElement;
  const current = root.dataset.theme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  root.dataset.theme = current === "light" ? "dark" : "light";
  remember("theme", root.dataset.theme);
});

const languageLink = document.getElementById("language");
languageLink.addEventListener("click", () => remember("language", languageLink.dataset.language));
// Only the English home follows a saved choice, so shared links and search engines keep their page.
if (!test && language === "en" && document.body.dataset.root === "./" && recall("language") === "pt") location.replace(languageLink.href);

// Opened straight from disk, folder links need the file name.
function openFromDisk(root) {
  if (location.protocol !== "file:") return;
  root.querySelectorAll("a[href]").forEach(link => {
    const href = link.getAttribute("href");
    if (!href.startsWith("http")) link.setAttribute("href", href.replace(/\/(?=#|$)/, "/index.html"));
  });
}
openFromDisk(document);

document.getElementById("pause")?.addEventListener("click", event => {
  const button = event.currentTarget;
  const paused = button.parentElement.classList.toggle("paused");
  button.textContent = paused ? button.dataset.play : button.dataset.pause;
});

// iPhones only put videos in fullscreen: without support, the plain start is the main button.
if (!document.fullscreenEnabled) {
  document.querySelectorAll('[data-start="full"], [data-action="fullscreen"], [data-group="fullscreen"]').forEach(item => { item.hidden = true; });
  document.querySelector('[data-start="window"]')?.classList.add("primary");
}

document.getElementById("measure")?.addEventListener("click", measureNow);

if (test) {
  const actions = { ok: () => answer("ok"), problem: () => answer("problem"), back, previous: () => turn(-1), next: () => turn(1), faster: () => changeSpeed(1), slower: () => changeSpeed(-1), fullscreen: toggleFullscreen, close };
  document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => actions[button.dataset.action]()));
  document.querySelectorAll("[data-start]").forEach(button => button.addEventListener("click", () => start(button.dataset.start === "full")));
  canvas.addEventListener("click", () => { wake(); turn(1); });
  canvas.addEventListener("touchstart", event => { state.swipeX = event.touches[0].clientX; }, { passive: true });
  canvas.addEventListener("touchend", event => {
    const moved = event.changedTouches[0].clientX - state.swipeX;
    if (Math.abs(moved) < 50) return;
    event.preventDefault(); // otherwise the tap would also turn the page
    turn(moved < 0 ? 1 : -1);
  });
  // In fullscreen the browser takes Esc for itself, so leaving fullscreen closes the test.
  document.addEventListener("fullscreenchange", () => {
    measureResolution();
    if (document.fullscreenElement) return;
    if (!state.stayOpen && !stage.hidden) close();
    else if (!stage.hidden) render();
    state.stayOpen = false;
  });
  stage.addEventListener("pointermove", wake);
  document.getElementById("copy")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText(document.getElementById("summary").textContent);
      button.textContent = button.dataset.done;
    } catch {}
  });
  window.addEventListener("resize", () => { if (!stage.hidden) render(); });
  // Exact size in physical pixels, where the browser gives it (Safari does not).
  try {
    new ResizeObserver(([entry]) => {
      const box = entry.devicePixelContentBoxSize?.[0];
      if (!box?.inlineSize || !box.blockSize) return;
      state.box = box;
      if (!stage.hidden && (canvas.width !== box.inlineSize || canvas.height !== box.blockSize)) render();
    }).observe(canvas, { box: "device-pixel-content-box" });
  } catch {}
  window.addEventListener("keydown", event => {
    if (stage.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
    if (heldKey(event)) return event.preventDefault();
    if (event.key === "Tab") return wake(); // brings the bar back so the focus can enter it
    const keys = {
      ArrowRight: () => turn(1),
      ArrowLeft: () => turn(-1),
      ArrowUp: () => changeSpeed(1),
      ArrowDown: () => changeSpeed(-1),
      f: toggleFullscreen,
      h: () => { clearTimeout(state.idleTimer); stage.classList.toggle("idle"); },
      Escape: close,
      ...(checkup && { o: () => answer("ok"), p: () => answer("problem"), Backspace: back }),
    };
    const action = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (action) { event.preventDefault(); action(); }
  });
}

window.addEventListener("resize", () => { showScreenInfo(); checkScreen(); });
window.addEventListener("focus", checkScreen);
screen.addEventListener?.("change", checkScreen); // where the browser reports a change of screen
showScreenInfo();
state.screen = screenSignature();
meter.start();
