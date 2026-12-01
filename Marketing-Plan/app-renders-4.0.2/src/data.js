/**
 * Real production data (Priceback-app, read 2026-12-01). Deals: the exact /api/deals
 * query (dealsRepo.loadRawRows) for Costco Gloucester #1362, Ontario, 2026-12-01.
 * The images resolve to local copies when assets/img/<sku>.jpg exists.
 */
export const TODAY = "2026-12-01";
export const GLOUCESTER = { id: "1362", name: "Gloucester", city: "Ottawa" };

const img = (sku, url) => (typeof window !== "undefined" && window.__IMG && window.__IMG[sku]) || url;
const deal = (sku, name, nameFr, regular, amount, validUntil, url) => ({
  productId: Number(sku), sku, name, nameFr, imageUrl: img(sku, url),
  was: regular, now: Math.round((regular - amount) * 100) / 100, saving: amount,
  pct: Math.round((amount / regular) * 100), validUntil,
});
const CDN = "https://d2lnr5mha7bycj.cloudfront.net/product-image/file/large_";

// Sorted as the app sorts them by default (deals.sort.saving: biggest saving first).
export const DEALS = [
  deal("1847328", "Fanttik T9 Apex Jump Starter", "Fanttik - Démarreur d'appoint T9 APEX de 3 000 ampères", 139.99, 30, "2026-12-06", CDN + "d314e9fe-3fe9-4de7-ba04-a3ec6fa8b7f0.jpg"),
  deal("1749855", "Apple USB-C Pencil - White", "Apple Pencil (USB-C)", 107.99, 20, "2026-12-03", CDN + "eb38ba3f-1568-4613-8e57-c2398372a97f.jpg"),
  deal("1477487", "McCafé Autumn Blend K-Cup Coffee Pods", "McCafé – Café à torréfaction foncée melange d'automne, 80 godets", 54.99, 12, "2026-12-06", CDN + "1812a315-73a2-4a80-8f81-ab7773f6ac3e.jpg"),
  deal("2787419", "Fanttik S200 Apex Tire Inflator", "Gonfleur De Pneus S200 Apex De Fanttik", 59.99, 12, "2026-12-06", CDN + "69e91ed3-128b-419a-8396-ed52521d5189.jpg"),
  deal("3882754", "Starbucks Holiday Blend K-Cup Pods", "Starbucks - Mélange des fêtes K-Cup, 54 godets", 48.99, 10, "2026-12-06", CDN + "fcad11b4-1829-4e5b-87f0-a6ef728fcbd9.jpg"),
  deal("2001524", "Poppi Classic Faves Beverage Variety Pack", "Poppi - Assortiment boisson d'incontournables, 355 mL paquet de 18", 27.99, 8, "2026-12-06", CDN + "bd9a1984-4058-479f-a149-54f2bd603ce4.jpg"),
  deal("312448", "Vita Coco 100% Pure Coconut Water", "Eau de coco Vita Coco, 12 × 330 mL", 17.99, 4, "2026-12-06", CDN + "ebcf46cb-4dd1-4364-bf8a-b1d2b98ff14e.jpg"),
  deal("610855", "Kirkland Signature Triple Cream Brie Cheese", "Kirkland Signature - Fromage brie double crème, 600 g", 13.49, 3.5, "2026-12-02", CDN + "f4559d46-7238-4c55-9172-3b3ba5fe3757.jpg"),
  deal("427367", "Philadelphia Cream Cheese", "Philadelphia - Fromage à la crème, 2 x 500 g", 13.49, 3, "2026-12-20", CDN + "276ccc8a-bcbe-4197-90eb-0c20e4f54d1c.jpg"),
  deal("31062", "Kirkland Signature Nanaimo Bars", "Kirkland Signature - Barres nanaimo, 1,275 kg", 14.99, 3, "2026-12-03", CDN + "7649a05c-ad6d-46ef-9189-b5542cea2501.jpg"),
];

/* Maxim's own receipt, Costco Gloucester #1362, 2026-11-08 (r_1794787630304_xn6bs), and the two
   official savings that started after it (production savings table). Shown as of Nov 28. */
export const CLAIM_RECEIPT = { storeId: "costco", purchaseDate: "2026-11-08" };
export const CLAIM_DROPS = [
  { key: "burrata", name: "Bella Casara Burrata", nameFr: "Bella Casara - Fromage burrata, 2 × 250 g", savings: 4,
    item: { price: 13.99, priceDrop: { savings: 4, currentPrice: 9.99, savingEnds: "2026-11-29" } } },
  { key: "minibellas", name: "Cremini Mushroom", nameFr: "Highline - Mini-champignons Bella entiers, 680 g", savings: 1.5,
    item: { price: 5.49, priceDrop: { savings: 1.5, currentPrice: 3.99, savingEnds: "2026-12-06" } } },
];

/* Warehouse prices at Gloucester for "fanttik": official regular less the running saving. */
export const WP_ROWS = [
  { sku: "1847328", name: "Fanttik T9 Apex Jump Starter", nameFr: "Fanttik - Démarreur d'appoint T9 APEX de 3 000 ampères", price: 109.99, saving: 30,
    stock: { status: "in", at: "2026-11-30" }, imageUrl: img("1847328", CDN + "d314e9fe-3fe9-4de7-ba04-a3ec6fa8b7f0.jpg") },
  { sku: "2787419", name: "Fanttik S200 Apex Tire Inflator", nameFr: "Gonfleur De Pneus S200 Apex De Fanttik", price: 47.99, saving: 12,
    stock: { status: "in", at: "2026-11-30" }, imageUrl: img("2787419", CDN + "69e91ed3-128b-419a-8396-ed52521d5189.jpg") },
];
