/**
 * PriceBack 4.0.2 screen renders: the app's REAL components (src/components/spaces/*),
 * laid out exactly as each screen file lays them out, fed with real production data.
 * Open out/index.html?screen=<id>&lang=<en|fr>.
 */
import React from "react";
import { createRoot } from "react-dom/client";
import { View, Text, ScrollView } from "react-native";
import { setLanguage } from "@app/services/i18n";
const qs = new URLSearchParams(location.search);
const lang = qs.get("lang") || "en";
const id = qs.get("screen") || "deals";
import { SCREENS } from "./screens";
import { STORES } from "@app/constants/stores";

// Pre-launch content (Maxim, 2026-12-01: "we always prepare the content before the live"):
// Best Buy is drawn as shoppers will see it once stores.enabled is on.
if (id === "bestbuy" || id.endsWith("_bb") || qs.get("bestbuyLive") === "1") {
  const bb = STORES.find((s) => s.id === "bestbuy");
  if (bb) { bb.enabled = true; bb.adminPreview = false; }
}

/** RN's adjustsFontSizeToFit (min 0.6), which react-native-web lacks: shrink a heading until it fits. */
function fitHeadings() {
  document.querySelectorAll('[role="heading"]').forEach((el) => {
    const base = parseFloat(getComputedStyle(el).fontSize);
    let size = base;
    while (el.scrollWidth > el.clientWidth + 0.5 && size > base * 0.6) { size -= 0.25; el.style.fontSize = size + "px"; }
  });
}


(async () => {
  await setLanguage(lang);
  const Screen = SCREENS[id];
  const root = createRoot(document.getElementById("root"));
  root.render(<Screen lang={lang} />);
  // Let fonts and images settle before the screenshot.
  await document.fonts.ready;
  setTimeout(() => { fitHeadings(); document.body.dataset.ready = "1"; }, 600);
})();
