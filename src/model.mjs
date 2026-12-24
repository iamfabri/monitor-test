// The layout shared by all test pages.
import { TESTS } from "./content.mjs";
import { sample } from "./examples.mjs";
import { THUMBS } from "./thumbs.mjs";

const escape = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

export function modelBody({ ui, code, test, home, up, linkLira, ad = "" }) {
  const t = test[code];
  const index = TESTS.indexOf(test);
  const near = offset => TESTS[(index + offset + TESTS.length) % TESTS.length][code];
  const walker = `<img class="walker" src="${up}assets/lira-thumb.webp" alt="" width="256" height="256">`;
  const preview = test.id === "ghosting"
    ? ["black", "gray", "white"].map(lane => `
        <div class="lane ${lane}">${walker}</div>`).join("") + `
        <button type="button" id="pause" data-pause="${ui.pause}" data-play="${ui.play}">${ui.pause}</button>`
    : THUMBS[test.id];
  const keys = [
    ...(test.pages > 1 ? [["◀ ▶", ui.keyNames.pages]] : []),
    ...(test.animated ? [["▲ ▼", ui.keyNames.speed]] : []),
    ["F", ui.keyNames.fullscreen, "fullscreen"], ["H", ui.keyNames.hide], ["Esc", ui.keyNames.close],
  ];
  return `
    <section class="hero">
      <div>
        <h1>${t.title}</h1>
        <p class="lead">${linkLira(t.summary)}</p>
        <p class="actions">
          <button type="button" class="primary" data-start="full">▶ ${ui.startFull}</button>
          <button type="button" data-start="window">${ui.start}</button>
        </p>${test.animated ? `
        <p class="note">${ui.otherScreen}</p>` : ""}
      </div>
      <figure class="preview" aria-label="${ui.preview}">${preview}
      </figure>
    </section>
    <h2>${ui.how}</h2>
    <ol class="steps">${t.steps.map(step => `
      <li>${step}</li>`).join("")}
    </ol>
    <h2 id="signs">${ui.lookFor}</h2>
    <ul class="examples">${t.lookFor.map(([sign, meaning], i) => `
      <li>
        ${sample(test.id, i, up, escape(`${ui.simulation}: ${sign}`))}
        <small>${ui.simulation}</small>
        <strong>${sign}</strong>
        <span>${meaning}</span>
      </li>`).join("")}
    </ul>${ad}
    <section class="shortcuts">
      <h2>${ui.shortcuts}</h2>
      <ul class="keys">${keys.map(([key, action, group]) => `
        <li${group ? ` data-group="${group}"` : ""}><kbd>${key}</kbd> ${action}</li>`).join("")}
      </ul>
    </section>
    <h2>${ui.faq}</h2>${t.faq.map(([q, a]) => `
    <details>
      <summary>${q}</summary>
      <p>${a}</p>
    </details>`).join("")}
    <nav class="pager">
      <a class="button" href="../${near(-1).slug}/">← ${ui.prevTest}: ${near(-1).name}</a>
      <a class="button" href="${home}">${ui.all}</a>
      <a class="button" href="../${near(1).slug}/">${ui.nextTest}: ${near(1).name} →</a>
    </nav>`;
}
