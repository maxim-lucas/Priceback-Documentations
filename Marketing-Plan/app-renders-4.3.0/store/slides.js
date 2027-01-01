/**
 * The store pictures of PriceBack 4.3.0. Every caption is a feature a shopper can reach in that build
 * (Publishing-Compliance/App_Store_Listing_Copy.md keeps the claim-by-claim list).
 * Example products, prices and receipts: made up, see ../src/demo.js.
 */
const q = new URLSearchParams(location.search);
const shot = q.get("shot") || "apple-1";
const lang = q.get("lang") === "fr" ? "fr" : "en";
const L = lang === "fr" ? 1 : 0;
const stage = document.getElementById("stage");
const tall = innerHeight / innerWidth > 2; // App Store 1320x2868; Google Play is 1080x1920
document.documentElement.lang = lang;

/* "|" = end of a headline line. */
const SLIDES = {
  1: { bg: "forest", screen: "toclaim", paper: "slip",
    head: ["Price dropped?|Get the|difference back.", "Le prix a baissé?|Récupérez|la différence."],
    sub: ["PriceBack watches your Costco and Best Buy purchases and tells you when to claim.", "PriceBack surveille vos achats Costco et Best Buy et vous dit quand réclamer."] },
  2: { bg: "lime", screen: "list", pop: "list-total", dy: [-7, -7],
    head: ["A shopping|list with your|Costco's prices.", "Votre liste|d'achats, aux prix|de votre Costco."],
    sub: ["See the total before you go, and get an alert when an item is back in stock.", "Voyez le total avant de partir et recevez une alerte de retour en stock."] },
  3: { bg: "emerald", screen: "prices", pop: "price-row", dy: [-29, -29],
    head: ["Your warehouse's|prices, before|you drive.", "Les prix de|votre entrepôt,|avant de partir."],
    sub: ["Search by name or item number, and compare nearby warehouses.", "Cherchez par nom ou numéro d'article, et comparez les entrepôts proches."] },
  4: { bg: "forest", screen: "hidden", pop: "hidden-row", dy: [-19, -19],
    head: ["Hidden savings|that aren't|in the flyer.", "Des rabais|cachés, absents|de la circulaire."],
    sub: ["Clearance and manager markdowns running in your warehouse.", "Liquidations et démarques du gérant en cours dans votre entrepôt."] },
  5: { bg: "mint", screen: "sale", pop: "deal-row", dy: [9, 9],
    head: ["Costco deals|this week,|biggest first.", "Les plus gros|rabais Costco|de la semaine."],
    sub: ["Or sort by what ends soon, and see what you bought before.", "Triez aussi par fin proche, et revoyez ce que vous avez déjà acheté."] },
  6: { bg: "lime", screen: "purchases", paper: "feed",
    head: ["Scan a receipt.|We read|every line.", "Numérisez un reçu.|On lit chaque ligne."],
    sub: ["Paper, e-receipt, PDF or a Costco app screenshot.", "Papier, reçu électronique, PDF ou capture de l'application Costco."] },
  7: { bg: "emerald", screen: "detail", pop: "claim-steps", popWidth: [1112, 1060], popTop: 1806,
    head: ["Claim it at|the counter,|step by step.", "Réclamez|au comptoir,|étape par étape."],
    sub: ["Your receipt is in the app, ready to show.", "Votre reçu est dans l'application, prêt à montrer."] },
  8: { bg: "forest", screen: "bestbuy", pop: "bestbuy-claims", popWidth: [1240, 1240], dy: [4, 0],
    head: ["Best Buy price|drops too.", "Les baisses|de prix de|Best Buy aussi."],
    sub: ["TVs, laptops, headphones: each item is checked every day.", "Téléviseurs, portables, écouteurs : chaque article est vérifié tous les jours."] },
  9: { bg: "mint", screen: "saved", pop: "saved-hero", dy: [-5, -5], radius: 22,
    head: ["Watch your|savings add up.", "Regardez vos|économies|s'accumuler."],
    sub: ["What you claimed, what is still waiting and what you spent.", "Ce que vous avez réclamé, ce qui vous attend encore et vos dépenses."] },
  10: { bg: "emerald", bill: true, head: ["Everything you|get, itemized.", "Tout y est,|ligne par ligne."] },
};

const SLIP = {
  title: ["PRICE ADJUSTMENT", "AJUSTEMENT DE PRIX"], item: ["4K TV, 65 IN", "TÉLÉVISEUR 4K, 65 PO"], paid: ["YOU PAID", "VOUS AVEZ PAYÉ"], now: ["PRICE TODAY", "PRIX AUJOURD'HUI"],
  due: ["YOURS<br>TO CLAIM", "MONTANT<br>À RÉCLAMER"], amount: ["$200<u>.</u>00", "200<u>.</u>00<i>$</i>"],
};
/* `dy` above: points between the card's own top and the top of the enlarged one (English, French), so that it hides whole
   lines of the screen and never cuts one. */
/* The same four lines the phone below lists (../src/demo.js, receipt demo-costco-1). */
const FEED = [
  [["4K TV, 65 IN", "TÉLÉVISEUR 4K 65 PO"], "899.99"], [["MAPLE SYRUP, 1 L", "SIROP D'ÉRABLE, 1 L"], "16.99"],
  [["DISHWASHER TABS", "PASTILLES VAISSELLE"], "29.99"], [["ROASTED ALMONDS", "AMANDES RÔTIES"], "15.49"],
];
/* Maxim's order: price drops first, then the list, the warehouse prices, the hidden savings. "u" = Unlimited plan. */
const BILL = [
  ["Price drop detection", "Détection des baisses de prix"], ["Shopping list", "Liste d'achats"], ["Warehouse prices", "Prix en entrepôt"],
  ["Hidden savings", "Rabais cachés"], ["Deals of the week", "Rabais de la semaine"], ["Receipt scanner", "Lecteur de reçus"],
  ["Back in stock alerts", "Alertes de retour en stock"], ["Claim reminders", "Rappels de réclamation"], ["Claim instructions", "Instructions de réclamation"],
  ["Price history", "Historique des prix"], ["Stock at nearby warehouses", "Stocks des entrepôts proches"], ["Price translator", "Traducteur de prix"],
  ["Spending and savings", "Dépenses et économies"], ["Invite a friend", "Inviter un ami"],
  ["Vote for the next store", "Vote pour le prochain magasin"], ["Price Checker", "Vérificateur de prix", "u"], ["Price tag scanner", "Lecteur d'étiquettes", "u"],
];
const LEGAL = [
  "PriceBack is independent and not affiliated with Costco Wholesale or Best Buy. The products and prices shown are examples.",
  "PriceBack est indépendant et n'est pas affilié à Costco Wholesale ni à Best Buy. Les produits et les prix montrés sont des exemples.",
];

const keep = (text) => text.replace(/Best Buy/g, "Best\u00a0Buy").replace(/ :/g, "\u00a0:").replace(/'/g, "\u2019");
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; stage.append(e); return e; };
const u = (n) => `calc(${n} * var(--u))`;
const png = (name) => `../out/png/${lang}/${name}.png`;

/** Shrinks a headline until it stands on at most `lines` lines and no word is cut. */
function fit(h, max, lines, min = 60) {
  let size = max;
  const count = () => Math.round(h.getBoundingClientRect().height / (parseFloat(getComputedStyle(h).fontSize) * 0.99));
  h.style.fontSize = u(size);
  while (size > min && (count() > lines || h.scrollWidth > h.clientWidth + 1)) { size -= 2; h.style.fontSize = u(size); }
  return size;
}

async function slide(n) {
  const s = SLIDES[n];
  stage.className = s.bg;
  const words = el("div", "words");
  words.style.top = u(tall ? 158 : 104);
  words.innerHTML = `<h1>${keep(s.head[L]).replace(/\|/g, "<br>")}</h1>${s.sub ? `<p class="sub">${keep(s.sub[L])}</p>` : ""}`;
  fit(words.querySelector("h1"), tall ? 158 : 138, s.bill ? 2 : 3);
  const unit = innerWidth / 1320;
  const end = words.getBoundingClientRect().bottom / unit;
  if (s.bill) return bill(end + (tall ? 72 : 46));

  const gap = tall ? 92 : 62;
  const phone = el("div", "phone", `<img src="${png(s.screen)}">`);
  const paperH = { slip: 500, feed: 486 }[s.paper] || 0;
  const top = Math.max(end + gap + paperH, tall ? (s.paper ? 1290 : 850) : 0);
  phone.style.top = u(top);

  if (s.paper) {
    const p = el("div", `paper ${s.paper}`);
    p.style.left = u(230); p.style.width = u(860);
    p.innerHTML = s.paper === "slip"
      ? `<div class="sheet torn-top"><div class="line"><b>${SLIP.item[L]}</b></div><div class="line"><span>${SLIP.paid[L]}</span><span>899.99</span></div><div class="line"><span>${SLIP.now[L]}</span><span>699.99</span></div><hr><div class="due"><span>${SLIP.due[L]}</span><b>${SLIP.amount[L]}</b></div></div>`
      : `<div class="sheet torn-top">${FEED.map(([name, price]) => `<div class="line"><i class="tick"></i><span>${name[L]}</span><span>${price}</span></div>`).join("")}</div>`;
    p.style.top = u(top + 14 - p.getBoundingClientRect().height / unit);
    el("div", "slot").style.top = u(top + 5);
  }
  if (s.pop) {
    const at = (await (await fetch(png("parts").replace(".png", ".json"))).json())[s.pop];
    const pop = el("div", "pop", `<img src="${png(`part-${s.pop}`)}">`);
    const wide = s.popWidth ? s.popWidth[L] : 1208, pt = 960 / 390, k = wide / at.width; // points → units: on the phone, on the enlarged card
    pop.style.width = u(wide); pop.style.left = u((1320 - wide) / 2); pop.style.borderRadius = u((s.radius || 18) * k);
    const page = innerHeight / unit;
    pop.style.top = u(s.popTop ? Math.min(s.popTop, page - 30 - at.height * k) : top + 20 + (at.y + s.dy[L]) * pt);
  }
}

function bill(top) {
  const room = innerHeight / (innerWidth / 1320) - top;
  const b = el("div", "paper bill");
  b.style.top = u(top);
  const lh = Math.min(106, (room - (tall ? 668 : 470)) / (BILL.length + 2));
  b.style.setProperty("--lh", u(lh)); b.style.setProperty("--lf", u(Math.min(50, lh * 0.54)));
  const line = ([en, fr, plan]) => `<div class="line"><span>${[en, fr][L].toUpperCase()}</span>${plan ? `<span class="tag">${["UNLIMITED", "ILLIMITÉ"][L]}</span>` : '<i class="tick"></i>'}</div>`;
  b.innerHTML = `<div class="sheet torn-both">${BILL.map(line).join("")}<hr>
    <div class="line"><b>${["STORES", "MAGASINS"][L]}</b><b>COSTCO, BEST BUY</b></div>
    <div class="line"><b>${["LANGUAGES", "LANGUES"][L]}</b><b>${["ENGLISH, FRENCH", "FRANÇAIS, ANGLAIS"][L]}</b></div><hr>
    <p class="legal">${LEGAL[L]}</p>${tall ? '<div class="bars"></div>' : ""}</div>`;
  if (tall) bars(b.querySelector(".bars"));
}

/** A barcode as decoration: fixed widths, so every run draws the same picture. */
function bars(box) {
  let x = 0, svg = "";
  const w = [3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 4, 1, 1, 2, 3, 1, 1, 1, 2, 3, 1, 2, 1, 4, 2, 1, 1, 3, 2, 1, 1, 2, 3, 1, 4, 1, 2, 1, 1, 3, 1, 1, 2, 2, 1, 3, 1, 2];
  for (let i = 0; i < 2; i++) w.forEach((n, k) => { if (k % 2 === 0) svg += `<rect x="${x}" width="${n}" height="20"/>`; x += n; });
  box.innerHTML = `<svg viewBox="0 0 ${x} 20" width="100%" height="100%" preserveAspectRatio="none" fill="#12261c">${svg}</svg>`;
}

/* ------------------------------------------------------------------ wide pictures */
/* Apple's rules for these two: no price, no discount, no offer, no web address; the words inside the safe area. */
const PHRASE = [["Prices drop.", "Get the", "difference back."], ["Les prix baissent.", "Récupérez", "la différence."]];
const W = (n) => `calc(${n} * var(--w))`;
/** A price tag on its loop of string: our own drawing of a product over a green band with a "down" arrow. Sizes in 1/3840 of the width. */
function tag(key, x, y, w, turn) {
  const t = el("div", "tagcard");
  t.style.cssText = `left:${W(x)};top:${W(y)};width:${W(w)};height:${W(w * 1.44)};transform:rotate(${turn}deg)`;
  const body = "150,24 276,112 276,408 24,408 24,112"; // drawn with a wide round stroke: soft corners
  t.innerHTML = `<svg viewBox="0 0 300 432" width="100%" height="100%" style="overflow:visible">
    <path d="M150 72C118 20 112 -52 146 -66C186 -80 196 2 150 72" fill="none" stroke="#bef264" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <polygon points="${body}" fill="#fff" stroke="#fff" stroke-width="44" stroke-linejoin="round"/>
    <path d="M2 326H298V408a22 22 0 0 1-22 22H24a22 22 0 0 1-22-22Z" fill="#10b981"/>
    <path d="M150 342v64M122 380l28 28 28-28" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="150" cy="70" r="17" fill="#0d3d28"/><path d="M146 73C138 58 131 38 128 18M153 72C164 54 171 36 175 16" fill="none" stroke="#bef264" stroke-width="7" stroke-linecap="round"/>
    <image href="../art/${key}.svg" x="48" y="104" width="204" height="204"/></svg>`;
}
/** The phrase on its own three lines, as large as the box x, y, w, h allows. */
function phrase(x, y, w, h, align = "center") {
  const p = el("h1", "phrase", PHRASE[L].map((l) => `<span>${l}</span>`).join("<br>"));
  p.style.cssText = `left:${W(x)};width:${W(w)};text-align:${align};white-space:nowrap;text-wrap:nowrap`;
  const unit = innerWidth / 3840;
  let s = 460;
  const size = () => { p.style.fontSize = W(s); return Math.max(...[...p.querySelectorAll("span")].map((e) => e.getBoundingClientRect().width)); };
  while (s > 80 && (size() > w * unit || p.getBoundingClientRect().height > h * unit)) s -= 4;
  p.style.top = W(y + (h - p.getBoundingClientRect().height / unit) / 2);
}

const WIDE = {
  header() { // 3840x1646, safe area 1646x661 at 1097,493
    stage.className = "wide forest";
    tag("tv", 130, 270, 620, 8); tag("coffee", 655, 700, 420, -5);
    tag("headphones", 3090, 260, 620, -8); tag("airfryer", 2765, 710, 420, 5);
    phrase(1130, 513, 1580, 621);
  },
  search() { // 3840x2560, safe area 2168x1030 at 836,765
    stage.className = "wide forest";
    tag("tv", 170, 380, 640, 8); tag("headphones", 3030, 370, 640, -8); tag("coffee", 250, 1620, 560, -6); tag("airfryer", 3030, 1630, 560, 6);
    tag("laptop", 1180, -260, 540, -6); tag("kettle", 2120, -250, 540, 6); tag("blueberries", 1130, 1990, 540, 6); tag("jacket", 2170, 2000, 540, -6);
    phrase(940, 800, 1960, 960);
  },
  feature() { // Google Play, 1024x500: the words on the left, two tags on the right
    stage.className = "wide forest";
    phrase(215, 330, 2000, 1215, "left");
    tag("tv", 2340, 330, 660, 7); tag("headphones", 3010, 560, 660, -6);
  },
};

(async () => {
  await Promise.all([...document.fonts].map((f) => f.load()));
  const [kind, n] = shot.split("-");
  if (WIDE[shot]) WIDE[shot](); else await slide(Number(n), kind);
  await Promise.all([...document.images].map((i) => i.decode().catch(() => { document.body.dataset.broken = i.src; })));
  document.body.dataset.ready = "1";
})();
