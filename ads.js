"use strict";

// Only shipped when ads are switched on in src/ads.mjs.
(() => {
  const source = document.body.dataset.ads;
  const notice = document.getElementById("adblock");
  if (!source || !notice) return;

  let dismissed = false;
  try { dismissed = localStorage.getItem("adNotice") === "closed"; } catch {}

  notice.querySelector("button").addEventListener("click", () => {
    notice.hidden = true;
    try { localStorage.setItem("adNotice", "closed"); } catch {}
  });

  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = source;
  script.onerror = () => { notice.hidden = dismissed; };
  script.onload = () => {
    document.querySelectorAll("ins.adsbygoogle").forEach(() => (window.adsbygoogle = window.adsbygoogle || []).push({}));
  };
  document.head.append(script);
})();
