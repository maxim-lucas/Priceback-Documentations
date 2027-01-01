/**
 * The app's REAL 4.3.0 screens, fed by a stand-in server (src/server.js) and demo receipts on the "phone".
 * out/index.html?screen=<id>&lang=<en|fr>. render.py serves the page, the product drawings and the fixed clock.
 */
import React from "react";
import { createRoot } from "react-dom/client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setLanguage } from "@app/services/i18n";
import { STORES, setAdminStoreAccess, markStoresSynced } from "@app/constants/stores";
import { SCREENS } from "./screens";
import { receipts, prefs } from "./demo";

const qs = new URLSearchParams(location.search);
const lang = qs.get("lang") === "fr" ? "fr" : "en";
const Screen = SCREENS[qs.get("screen") || "toclaim"];

/** RN's adjustsFontSizeToFit (min 0.6), which react-native-web lacks: shrink a heading until it fits. */
function fitHeadings() {
  document.querySelectorAll('[role="heading"]').forEach((el) => {
    const base = parseFloat(getComputedStyle(el).fontSize);
    let size = base;
    while (el.scrollWidth > el.clientWidth + 0.5 && size > base * 0.6) { size -= 0.25; el.style.fontSize = `${size}px`; }
  });
}

(async () => {
  // Best Buy is open to every shopper since build 68 (the server's store list); the bundled list still says "held".
  const bb = STORES.find((s) => s.id === "bestbuy");
  if (bb) { bb.enabled = true; bb.adminPreview = false; }
  setAdminStoreAccess(false);
  markStoresSynced();
  await AsyncStorage.setItem("receipts_v2", JSON.stringify(receipts(lang)));
  await AsyncStorage.setItem("user_prefs_v1", JSON.stringify(prefs(lang)));
  await AsyncStorage.setItem("guarantee_intro_seen_v1", "1"); // the one-time announcement was already closed
  // The demo shopper is on Unlimited, annual: no ads and no "Subscribe" button on their screens.
  await AsyncStorage.setItem("premium_status_v2", JSON.stringify({ active: true, tier: "unlimited", billingCycle: "annual", expiresAt: "2027-11-02T12:00:00.000Z", startedAt: "2026-11-02T12:00:00.000Z" }));
  await setLanguage(lang);
  createRoot(document.getElementById("root")).render(<Screen lang={lang} />);
  await document.fonts.ready;
  setTimeout(() => { fitHeadings(); document.body.dataset.ready = "1"; }, 900);
})();
