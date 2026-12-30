// Generates the static pages (one per test and language) and the sitemap.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE, TESTS, UI } from "./src/content.mjs";
import { THUMBS } from "./src/thumbs.mjs";
import { modelBody } from "./src/model.mjs";
import { ADS, CONTACT, OWNER } from "./src/ads.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
const escape = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

const FAROL = "https://iamfabri.com/farol7/";
// Links the first "Lira" of a text to the game page. A link cannot go inside another link.
const linkLira = text => text.replace("Lira", `<a href="${FAROL}" target="_blank" rel="noopener">Lira</a>`);

function stageHtml(ui, label, { pages, speed, checkup }) {
  return `
  <section id="stage" tabindex="-1" hidden>
    <canvas id="screen" role="img" aria-label="${escape(label)}"></canvas>
    <div id="bar">
      <span id="status" aria-live="polite"></span>${checkup ? `
      <span id="look"></span>
      <strong id="warning" role="alert" hidden></strong>` : ""}
      <span class="buttons">${pages ? `
        <span class="buttons" data-group="pages">
          <button type="button" data-action="previous" aria-label="${ui.previous}">‹</button>
          <button type="button" data-action="next" aria-label="${ui.next}">›</button>
        </span>` : ""}${speed ? `
        <span class="buttons" data-group="speed">
          <span>${ui.speedLabel}</span>
          <button type="button" data-action="faster" aria-label="${ui.faster}">▲</button>
          <button type="button" data-action="slower" aria-label="${ui.slower}">▼</button>
        </span>` : ""}${checkup ? `
        <button type="button" data-action="back" data-group="back">← ${ui.prevTest}</button>
        <button type="button" class="primary" data-action="ok">${ui.checkup.ok}</button>
        <button type="button" data-action="problem">${ui.checkup.problem}</button>` : ""}
        <button type="button" data-action="fullscreen">${ui.fullscreen}</button>
        <button type="button" data-action="close">${ui.close}</button>
      </span>
      <small id="keys">${[
        pages && ["pages", "◀ ▶", ui.keyNames.pages],
        speed && ["speed", "▲ ▼", ui.keyNames.speed],
        checkup && ["back", "Backspace", ui.prevTest.toLowerCase()],
        ["fullscreen", "F", ui.keyNames.fullscreen], ["", "H", ui.keyNames.hide], ["", "Esc", ui.keyNames.close],
      ].filter(Boolean).map(([group, key, action]) => `<span${group ? ` data-group="${group}"` : ""}>${key} ${action}</span>`).join("")}</small>
    </div>
  </section>`;
}

// Reserved space for one ad; empty string while ads are off.
const adSlot = ui => ADS.on ? `
    <div class="ad">
      <span>${ui.adLabel}</span>${ADS.client && ADS.slot ? `
      <ins class="adsbygoogle" data-ad-client="${ADS.client}" data-ad-slot="${ADS.slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>` : ""}
    </div>` : "";

function privacyBody(ui, home) {
  const text = ui.privacy;
  const sections = text.sections.map(([heading, body], i) => [heading, ADS.on && i === 2 ? text.noCookiesWithAds : body])
    .concat(ADS.on ? text.adSections : []);
  return `
    <h1>${text.title}</h1>
    <p class="note">${text.updated}</p>${sections.map(([heading, body]) => `
    <h2>${heading}</h2>
    <p>${body}</p>`).join("")}
    <h2>${text.contact}</h2>
    <p>${text.owner}: ${escape(OWNER)}</p>
    <p><a href="mailto:${CONTACT}">${CONTACT}</a></p>
    <p><a href="${home}">← ${ui.all}</a></p>`;
}

function contactBody(ui, home) {
  const text = ui.contactPage;
  return `
    <h1>${text.title}</h1>
    <p>${text.intro}</p>
    <h2>${text.heading}</h2>
    <p>${text.detail}</p>
    <p>${text.more}</p>
    <p class="actions"><a href="mailto:${CONTACT}">${CONTACT}</a> <button type="button" id="copy-mail" data-mail="${CONTACT}" data-done="${text.copied}" aria-live="polite" hidden>${text.copy}</button></p>
    <p><a href="${home}">← ${ui.all}</a></p>
    <script>
      const button = document.getElementById("copy-mail");
      if (navigator.clipboard) {
        const label = button.textContent;
        button.hidden = false;
        button.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(button.dataset.mail);
            button.textContent = button.dataset.done;
            setTimeout(() => (button.textContent = label), 2000);
          } catch {}
        });
      }
    </script>`;
}

function page({ code, test, checkup, privacy, contact, path }) {
  const ui = UI[code];
  const otherCode = code === "en" ? "pt" : "en";
  const pathOf = c => UI[c].path + (contact ? `${UI[c].contactPage.slug}/` : privacy ? `${UI[c].privacy.slug}/` : checkup ? `${UI[c].checkup.slug}/` : test ? `${test[c].slug}/` : "");
  const up = "../".repeat(path.split("/").length - 1) || "./";
  const home = up + ui.path;
  const title = contact ? `${ui.contactPage.title} | Monitor Test` : privacy ? `${ui.privacy.title} | Monitor Test` : checkup ? `${ui.checkup.title} | Monitor Test` : test ? `${test[code].title} | Monitor Test` : ui.title;
  const description = contact ? `${ui.contactPage.heading} ${ui.contactPage.detail}` : privacy ? ui.privacy.sections[0][1] : checkup ? ui.checkup.intro : test ? `${test[code].summary} ${test[code].how}` : ui.description;
  const data = test
    ? { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: ui.lang, mainEntity: test[code].faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
    : { "@context": "https://schema.org", "@type": "WebApplication", name: ui.heading, url: BASE + path, description, inLanguage: ui.lang, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: 0 } };

  const checkupBody = `
    <h1>${ui.checkup.title}</h1>
    <p>${ui.checkup.intro}</p>
    <p class="actions"><button type="button" class="primary" data-start="full">▶ ${ui.startFull}</button> <button type="button" data-start="window">${ui.start}</button></p>
    <section id="report" hidden>
      <h2 tabindex="-1">${ui.checkup.summary}</h2>
      <pre id="summary"></pre>
      <ul id="next"></ul>
      <button type="button" id="copy" data-done="${ui.checkup.copied}">${ui.checkup.copy}</button>
    </section>
    <dl id="info" hidden>
      <div><dt>${ui.resolution}</dt><dd id="resolution">-</dd></div>
      <div><dt>${ui.refresh} (${ui.byBrowser})</dt><dd id="refresh">-</dd></div>
      <div><dt>${ui.scale}</dt><dd id="scale">-</dd></div>
    </dl>
    <p><a href="${home}">← ${ui.all}</a></p>
    <script type="application/json" id="checkup">${JSON.stringify({ tests: TESTS.map(t => ({ id: t.id, name: t[code].name, look: t[code].summary, url: `../${t[code].slug}/#signs` })), results: ui.checkup.results })}</script>`;

  const ads = ADS.on && !checkup && !privacy && !contact;
  const body = contact ? contactBody(ui, home) : privacy ? privacyBody(ui, home) : checkup ? checkupBody : test ? modelBody({ ui, code, test, home, up, linkLira, ad: adSlot(ui) }) : `
    <h1>${ui.heading}</h1>
    <p>${ui.intro}</p>
    <p class="actions"><a class="button primary" href="${ui.checkup.slug}/">▶ ${ui.checkup.button}</a></p>
    <dl id="info">
      <div><dt>${ui.resolution}</dt><dd id="resolution" aria-live="polite">-</dd><dd><button type="button" id="measure" hidden>${ui.measure}</button> <small id="measure-message" role="status"></small></dd></div>
      <div><dt>${ui.refresh}</dt><dd id="refresh">-</dd></div>
      <div><dt>${ui.scale}</dt><dd id="scale">-</dd></div>
    </dl>
    <p class="note">${ui.reported}<br>${ui.otherScreen}</p>
    <ul id="tests">${TESTS.map(t => `
      <li><a href="${t[code].slug}/">${THUMBS[t.id].replaceAll("__ROOT__", up)}<strong>${t[code].name}</strong><span>${t[code].tag}</span></a></li>`).join("")}
    </ul>${adSlot(ui)}`;

  const stage = checkup ? stageHtml(ui, ui.checkup.title, { pages: true, speed: true, checkup: true })
    : test ? stageHtml(ui, test[code].title, { pages: test.pages > 1, speed: test.animated }) : "";

  return `<!doctype html>
<html lang="${ui.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${BASE}${path}">
  <link rel="alternate" hreflang="en" href="${BASE}${pathOf("en")}">
  <link rel="alternate" hreflang="pt-BR" href="${BASE}${pathOf("pt")}">
  <link rel="alternate" hreflang="x-default" href="${BASE}${pathOf("en")}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${BASE}${path}">
  <meta property="og:image" content="${BASE}assets/${code === "pt" ? "preview-pt" : "preview"}.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${up}assets/icon.svg" type="image/svg+xml">
  <script>try { const t = localStorage.getItem("theme"); if (t) document.documentElement.dataset.theme = t; } catch {}</script>
  <link rel="stylesheet" href="${up}style.css">
  <script type="application/ld+json">${JSON.stringify(data)}</script>
</head>
<body class="${test ? "page model" : checkup || privacy || contact ? "page" : "home"}" data-root="${up}"${ads && ADS.script ? ` data-ads="${escape(ADS.script)}"` : ""}${checkup ? ` data-test="checkup"` : test ? ` data-test="${test.id}" data-name="${escape(test[code].name)}"` : ""}>
  <main id="menu">${ads ? `
    <aside id="adblock" hidden>
      <p>${ui.adblock}</p>
      <button type="button">${ui.dismiss}</button>
    </aside>` : ""}
    <header>
      <a class="brand" href="${home}">Monitor Test</a>
      <nav>
        <a class="button" id="language" data-language="${otherCode}" lang="${UI[otherCode].lang}" hreflang="${UI[otherCode].lang}" href="${up}${pathOf(otherCode)}">${UI[otherCode].lang === "en" ? "English" : "Português"}</a>
        <button type="button" id="theme" aria-label="${ui.theme}" title="${ui.theme}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"></circle><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"></path></svg></button>
      </nav>
    </header>${body}
    <aside class="promo">
      <p>${linkLira(ui.promo)}</p>
      <a class="button" href="${FAROL}" target="_blank" rel="noopener">${ui.promoLink} ↗</a>
    </aside>
    <footer><a href="https://iamfabri.com/${ui.path}">← iamfabri.com</a> · ${linkLira(ui.rights)} · <a href="${up}${ui.path}${ui.privacy.slug}/">${ui.privacy.link}</a> · <a href="${up}${ui.path}${ui.contactPage.slug}/">${ui.contactPage.title}</a></footer>
  </main>${stage}
  <script src="${up}motion.js"></script>
  <script src="${up}stage.js"></script>
  <script src="${up}summary.js"></script>
  <script src="${up}app.js"></script>
  <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "0e0088aa34c24d6bae50ff8787f3a145"}'></script>${ads ? `
  <script src="${up}ads.js"></script>` : ""}
</body>
</html>
`;
}

const paths = [];
for (const code of Object.keys(UI)) {
  for (const test of [null, ...TESTS, "checkup", "privacy", "contact"]) {
    const checkup = test === "checkup";
    const privacy = test === "privacy";
    const contact = test === "contact";
    const path = UI[code].path + (contact ? `${UI[code].contactPage.slug}/` : privacy ? `${UI[code].privacy.slug}/` : checkup ? `${UI[code].checkup.slug}/` : test ? `${test[code].slug}/` : "");
    const folder = join(ROOT, path);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "index.html"), page({ code, test: checkup || privacy || contact ? null : test, checkup, privacy, contact, path }));
    paths.push(path);
  }
}
writeFileSync(join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => `  <url><loc>${BASE}${path}</loc></url>`).join("\n")}
</urlset>
`);
console.log(`${paths.length} pages generated`);
