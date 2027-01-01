/** The stand-in server: answers the app's own requests with the demo data, in the 4.3.0 wire format. */
import { getLanguage } from "@app/services/i18n";
import { WAREHOUSE, deals, DEAL_TOTAL, prices, markdowns, PRICE_TOTAL, SALE_TYPES, shoppingList } from "./demo";

const ok = (body) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) });
const none = { ok: false, status: 503, headers: { get: () => null }, json: async () => ({}), text: async () => "" };

export async function answer(url) {
  const { pathname, searchParams: q } = new URL(url);
  const lang = getLanguage() === "fr" ? "fr" : "en";
  const w = WAREHOUSE[lang];
  if (Number(q.get("offset")) > 0) return new Promise(() => {}); // the next page never arrives: the demo has one page
  if (pathname === "/api/deals") {
    return ok({ items: deals(), total: DEAL_TOTAL, hasExecutiveData: false, warehouse: { id: w.warehouseId, name: w.city }, categories: [] });
  }
  if (pathname === "/api/me/warehouse-prices") {
    const hidden = q.get("saleType") === "clearance";
    return ok({
      warehouse: { code: w.warehouseId, name: w.city }, results: hidden ? markdowns() : prices(),
      total: hidden ? SALE_TYPES.clearance : PRICE_TOTAL, listTotal: PRICE_TOTAL, partial: false, categories: [], attributeFilters: [], saleTypes: SALE_TYPES,
    });
  }
  if (pathname.startsWith("/api/me/shopping-list")) {
    return ok({ ok: true, items: shoppingList(lang), restockAlerts: { enabled: true, limit: 20, used: 1 } });
  }
  return none;
}
