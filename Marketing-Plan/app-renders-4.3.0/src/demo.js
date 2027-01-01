/**
 * Demo data for the store pictures: a made-up shopper, made-up prices and item numbers, generic products drawn by us
 * (art/draw.py). No brand, no real customer, no production row. The wire shapes are the server's (4.3.0).
 */
export const TODAY = "2027-01-12"; // a Tuesday; render.py fixes the browser's clock to 09:41 that day
const day = (n) => new Date(Date.parse(`${TODAY}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

/** The shopper's own warehouse: Vaughan for English, Laval for French. */
export const WAREHOUSE = {
  en: { warehouseId: "547", city: "Vaughan", name: null, province: "ON", label: "Vaughan" },
  fr: { warehouseId: "505", city: "Laval", name: null, province: "QC", label: "Laval" },
};

const P = {
  tv: [7710431, "4K TV, 65 in", "Téléviseur 4K, 65 po"],
  laptop: [7710527, "Laptop, 15.6 in", "Ordinateur portable, 15,6 po"],
  robotvac: [7710618, "Robot vacuum with dock", "Aspirateur robot avec station"],
  espresso: [7710742, "Espresso machine", "Machine à espresso"],
  headphones: [7710853, "Noise-cancelling headphones", "Casque antibruit sans fil"],
  airfryer: [7710966, "Air fryer, 7.6 L", "Friteuse à air, 7,6 L"],
  vacuum: [7711074, "Cordless stick vacuum", "Aspirateur-balai sans fil"],
  tablet: [7711185, "Tablet, 11 in", "Tablette, 11 po"],
  speaker: [7711291, "Bluetooth speaker", "Haut-parleur Bluetooth"],
  jacket: [7711302, "Down jacket", "Manteau de duvet"],
  blanket: [7711413, "Sherpa throws, 3-pack", "Jetés en sherpa, paquet de 3"],
  kettle: [7711524, "Electric kettle, 1.7 L", "Bouilloire électrique, 1,7 L"],
  toolset: [7711635, "Tool set, 210 pieces", "Coffre à outils, 210 pièces"],
  papertowels: [7711746, "Paper towels, 12 rolls", "Essuie-tout, 12 rouleaux"],
  coffee: [7711857, "Ground coffee, 1.36 kg", "Café moulu, 1,36 kg"],
  oliveoil: [7711968, "Extra virgin olive oil, 2 L", "Huile d’olive extra vierge, 2 L"],
  detergent: [7712079, "Laundry detergent, 5.5 L", "Détergent à lessive, 5,5 L"],
  brie: [7712180, "Triple cream brie, 600 g", "Brie triple crème, 600 g"],
  blueberries: [7712291, "Blueberries, 907 g", "Bleuets, 907 g"],
  salmon: [7712303, "Atlantic salmon fillet", "Filet de saumon de l’Atlantique"],
  maplesyrup: [7712414, "Maple syrup, 1 L", "Sirop d’érable, 1 L"],
  almonds: [7712525, "Roasted almonds, 1.13 kg", "Amandes rôties, 1,13 kg"],
  dishtabs: [7712636, "Dishwasher tabs, 115", "Pastilles lave-vaisselle, 115"],
  batteries: [7712747, "AA batteries, 48-pack", "Piles AA, paquet de 48"],
};
/** A product as every list names it. The picture is served by render.py (art/<key>.svg). */
const product = (key) => {
  const [id, name, nameFr] = P[key];
  return { productId: id, sku: String(id), name, nameFr, imageUrl: `https://demo.invalid/art/${key}.svg` };
};
export const nameOf = (key, lang) => P[key][lang === "fr" ? 2 : 1];
const IN = (n = 0) => ({ status: "in", at: `${day(-n)}T13:05:00.000Z` });
const OUT = (n = 0) => ({ status: "out", at: `${day(-n)}T13:05:00.000Z` });

/* Prices · On sale (GET /api/deals), the biggest saving first: [key, was, saving, days left]. */
const DEALS = [
  ["tv", 899.99, 200, 19], ["laptop", 849.99, 150, 5], ["robotvac", 449.99, 120, 12], ["espresso", 599.99, 100, 19],
  ["airfryer", 149.99, 50, 12], ["headphones", 249.99, 50, 5], ["vacuum", 379.99, 40, 19], ["jacket", 89.99, 20, 12],
  ["dishtabs", 29.99, 8, 5], ["coffee", 24.99, 6, 12], ["papertowels", 26.99, 5.5, 12],
];
export const deals = () => DEALS.map(([key, was, saving, left]) => ({
  ...product(key), was, saving, now: Math.round((was - saving) * 100) / 100, pct: Math.round((saving / was) * 100),
  validUntil: day(left), stockReading: IN(0),
}));
export const DEAL_TOTAL = 386;

/* Prices · All prices (GET /api/me/warehouse-prices): [key, price, saving, unit, stock, since]. */
const PRICES = [
  ["blueberries", 8.99, 2, "pack", IN(0), 4], ["oliveoil", 27.99, 0, "pack", IN(0), 40], ["coffee", 18.99, 6, "pack", IN(0), 3],
  ["salmon", 26.99, 0, "kg", IN(0), 9], ["papertowels", 21.49, 5.5, "pack", IN(0), 3], ["maplesyrup", 16.99, 0, "pack", IN(1), 60],
  ["detergent", 23.99, 0, "pack", OUT(0), 31], ["almonds", 15.49, 0, "pack", IN(1), 25],
];
/* Hidden savings: warehouse markdowns, told by how the price ends (shared/priceSignal): .97, .00, .88. */
const MARKDOWNS = [
  ["blanket", 14.97, 0, "pack", IN(0), 2], ["jacket", 39.97, 0, "pack", IN(0), 6], ["kettle", 24.97, 0, "pack", IN(0), 1],
  ["toolset", 89.97, 0, "pack", IN(1), 8], ["batteries", 12.97, 0, "pack", IN(0), 3], ["speaker", 59.97, 0, "pack", IN(1), 5],
  ["brie", 8.97, 0, "pack", IN(0), 1],
];
const priceRow = ([key, price, saving, unit, stock, since]) => ({ ...product(key), price, saving: saving || null, unit, stock, since: day(-since) });
export const prices = () => PRICES.map(priceRow);
export const markdowns = () => MARKDOWNS.map(priceRow);
export const PRICE_TOTAL = 2874;
export const SALE_TYPES = { instant: 386, clearance: 214, manager: 31, promo: 52, executive: 18, online: 0 };

/* My shopping list (GET /api/me/shopping-list): [price row, quantity, in cart, bell, saving until]. */
const LIST = [
  [["oliveoil", 27.99, 0, "pack", IN(0), 40], 1, false, false, null],
  [["coffee", 18.99, 6, "pack", IN(0), 3], 1, false, false, day(12)],
  [["detergent", 23.99, 0, "pack", OUT(0), 31], 1, false, true, null],
  [["papertowels", 21.49, 5.5, "pack", IN(0), 3], 1, false, false, day(12)],
  [["blueberries", 8.99, 2, "pack", IN(0), 4], 3, true, false, day(4)],
  [["almonds", 15.49, 0, "pack", IN(1), 25], 1, true, false, null],
];
export const shoppingList = (lang) => {
  const w = WAREHOUSE[lang];
  return LIST.map(([row, quantity, inCart, restockAlert, savingUntil], i) => ({
    ...priceRow(row), quantity, inCart, restockAlert, savingUntil,
    warehouse: { code: w.warehouseId, name: w.name, city: w.city }, addedAt: `${day(-i - 1)}T15:00:00.000Z`,
  }));
};

/* Receipts on the phone (AsyncStorage "receipts_v2"). `drop`: [price now, days the saving still runs]. */
const line = (lang, key, price, drop = null, claimed = null) => {
  const p = product(key);
  const item = { name: nameOf(key, lang), sku: p.sku, price, quantity: 1, imageUrl: p.imageUrl };
  if (drop) {
    const savings = Math.round((price - drop[0]) * 100) / 100;
    item.priceDrop = { detected: true, savings, currentPrice: drop[0], savingEnds: drop[1] == null ? null : day(drop[1]), checkedAt: `${TODAY}T12:30:00.000Z` };
    if (claimed != null) { item.claimed = true; item.claimedAt = `${day(-claimed)}T17:00:00.000Z`; item.claimedSavings = savings; }
  }
  return item;
};
const receipt = (lang, id, storeId, boughtDaysAgo, items) => {
  const subtotal = Math.round(items.reduce((n, it) => n + it.price, 0) * 100) / 100;
  const tax = Math.round(subtotal * (lang === "fr" ? 0.14975 : 0.13) * 100) / 100;
  const w = WAREHOUSE[lang];
  return {
    id, storeId, purchaseDate: day(-boughtDaysAgo), createdAt: `${day(-boughtDaysAgo)}T23:10:00.000Z`, status: "watching",
    items, subtotal, tax, total: Math.round((subtotal + tax) * 100) / 100, scanned: true, synced: true,
    ...(storeId === "costco" ? { purchaseType: "warehouse", warehouseId: w.warehouseId, warehouseName: w.city, province: w.province } : { purchaseType: "instore", province: w.province }),
  };
};
export const receipts = (lang) => [
  receipt(lang, "demo-costco-1", "costco", 9, [
    line(lang, "tv", 899.99, [699.99, 19]), line(lang, "maplesyrup", 16.99), line(lang, "dishtabs", 29.99), line(lang, "almonds", 15.49),
  ]),
  receipt(lang, "demo-costco-2", "costco", 11, [
    line(lang, "airfryer", 149.99, [99.99, 12]), line(lang, "oliveoil", 27.99), line(lang, "coffee", 24.99, [18.99, 12]),
    line(lang, "brie", 13.99), line(lang, "blueberries", 10.99),
  ]),
  receipt(lang, "demo-bestbuy-1", "bestbuy", 12, [line(lang, "laptop", 849.99, [749.99, null])]),
  receipt(lang, "demo-bestbuy-2", "bestbuy", 18, [line(lang, "headphones", 249.99, [199.99, null])]),
  receipt(lang, "demo-costco-3", "costco", 24, [line(lang, "espresso", 599.99, [499.99, 4], 2), line(lang, "papertowels", 26.99, [21.49, 4], 2), line(lang, "almonds", 15.49)]),
  receipt(lang, "demo-costco-4", "costco", 27, [line(lang, "vacuum", 379.99, [339.99, 1], 9), line(lang, "detergent", 23.99)]),
  receipt(lang, "demo-bestbuy-3", "bestbuy", 28, [line(lang, "tablet", 549.99, [469.99, null], 12)]),
];

export const prefs = (lang) => ({
  language: lang, onboardingComplete: true, profileComplete: true, permissionsPrimed: true, firstScanPromptShown: true,
  postalCode: lang === "fr" ? "H7T 1C7" : "L4K 5Z7", province: WAREHOUSE[lang].province, preferredWarehouse: WAREHOUSE[lang],
  costcoMembershipType: "gold_star",
});
