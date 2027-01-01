// Where PriceBack stands in the Canadian stores' search, word by word. Reads public pages only, no account.
//
//   node store-rank.js                        every word of the baseline, both stores
//   node store-rank.js apple en               one store, one language
//   node store-rank.js play en "price drop|refund"
//
// Apple: the public iTunes Search service (the App Store app can order a little differently). Google: the public search
// page, which shows about thirty apps. Slow on purpose, so the stores do not refuse it. The results of 2026-12-31 are in
// 08-aso-costco-search.md: measure the same words, then compare.
const WORDS = {
  en: ["priceback", "price drop refund", "best buy price match", "best buy price drop", "price adjustment", "costco price drop",
    "price drop", "costco price adjustment", "costco refund", "costco receipt", "costco deals", "price match", "refund", "costco",
    "best buy", "costco canada", "price tracker", "receipt scanner", "receipt", "grocery deals", "savings", "warehouse deals",
    "shopping list", "hidden savings", "price drop tracker", "costco shopping list"],
  fr: ["remboursement costco", "ajustement de prix costco", "baisse de prix costco", "ajustement de prix", "baisse de prix", "reçu",
    "remboursement", "costco québec", "promotions", "économies", "circulaire", "aubaines", "rabais", "comparateur de prix",
    "liste d'achats", "liste d'épicerie"],
};
const APPLE_ID = 6795860374;
const PLAY_ID = "com.priceback";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function apple(term) {
  const r = await fetch("https://itunes.apple.com/search?country=ca&entity=software&limit=200&term=" + encodeURIComponent(term));
  if (!r.ok) return "HTTP " + r.status;
  const list = (await r.json()).results;
  const i = list.findIndex((x) => x.trackId === APPLE_ID);
  return i < 0 ? `absent (${list.length} apps)` : String(i + 1);
}

async function play(term, lang) {
  const hl = lang === "fr" ? "fr-CA" : "en";
  const r = await fetch(`https://play.google.com/store/search?c=apps&gl=CA&hl=${hl}&q=` + encodeURIComponent(term), { headers: { "Accept-Language": hl } });
  if (!r.ok) return "HTTP " + r.status;
  const ids = [...new Set([...(await r.text()).matchAll(/\/store\/apps\/details\?id=([A-Za-z0-9_.]+)/g)].map((m) => m[1]))];
  const i = ids.indexOf(PLAY_ID);
  return i < 0 ? `absent (${ids.length} apps)` : String(i + 1);
}

(async () => {
  const [store, lang, words] = process.argv.slice(2);
  console.log(new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" }), "| store | language | words | position");
  for (const s of store ? [store] : ["apple", "play"]) {
    for (const l of lang ? [lang] : ["en", "fr"]) {
      for (const w of words ? words.split("|") : WORDS[l]) {
        let res;
        try { res = s === "apple" ? await apple(w) : await play(w, l); } catch (e) { res = "error: " + e.message; }
        console.log(`| ${s} | ${l} | ${w} | ${res} |`);
        await wait(s === "apple" ? 3300 : 2500);
      }
    }
  }
})();
