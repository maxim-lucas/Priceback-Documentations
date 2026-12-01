/**
 * Each screen composes the app's real components exactly as its screen file does
 * (layout copied from src/screens/<Screen>.js at v4.0.2), with real data in place of
 * the network. Phone chrome: a 390-wide iOS frame, status bar 9:41, safe-area top 47.
 */
import React from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { C, font } from "@app/components/spaces/tokens";
import { SpIcon } from "@app/components/spaces/icons";
import SpIconBtn from "@app/components/spaces/SpIconBtn";
import SpPill from "@app/components/spaces/SpPill";
import StoreBadge from "@app/components/spaces/StoreBadge";
import BrowseTitle from "@app/components/spaces/BrowseTitle";
import Card from "@app/components/spaces/Card";
import DealRow from "@app/components/spaces/DealRow";
import SpTabBar from "@app/components/spaces/SpTabBar";
import { MAIN_TABS } from "@app/navigation/mainTabs";
import { getStoreSpace } from "@app/constants/storeSpaces";
import { warehouseNumberLabel } from "@app/constants/stores";
import { visibleQuickFilters } from "@app/services/dealsService";
import { t } from "@app/services/i18n";
import { DEALS, TODAY, GLOUCESTER } from "./data";

/* ---------- phone chrome ---------- */
export function StatusBar({ dark = false }) {
  const ink = dark ? "#ffffff" : C.ink;
  return (
    <View style={{ height: 47, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 32, paddingTop: 6 }}>
      <Text style={{ fontFamily: "-apple-system, 'SF Pro Text', 'Inter Tight', sans-serif", fontWeight: "600", fontSize: 16, color: ink }}>9:41</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 2 }}>
          {[5, 7, 9, 11].map((h) => <View key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: ink }} />)}
        </View>
        <View style={{ width: 25, height: 12, borderRadius: 3.5, borderWidth: 1, borderColor: ink, padding: 1.5, opacity: 0.95 }}>
          <View style={{ flex: 1, borderRadius: 2, backgroundColor: ink }} />
        </View>
      </View>
    </View>
  );
}

function Tabs({ active }) {
  const routes = MAIN_TABS.map((x) => ({ key: x.name, name: x.name }));
  const index = MAIN_TABS.findIndex((x) => x.name === active);
  const nav = { emit: () => ({ defaultPrevented: true }), navigate: () => {} };
  return <SpTabBar state={{ routes, index }} navigation={nav} insets={{ bottom: 22 }} />;
}

/** The screen inside a 390x844 viewport, tab bar pinned to the bottom. */
function Frame({ children, tab = null, bg = C.bg }) {
  return (
    <View style={{ width: 390, height: 844, backgroundColor: bg, overflow: "hidden" }}>
      <StatusBar />
      <View style={{ flex: 1, overflow: "hidden" }}>{children}</View>
      {tab ? <Tabs active={tab} /> : null}
    </View>
  );
}

/* ---------- Deals (src/screens/DealsScreen.js) ---------- */
const cardRow = (index, count) => ({
  marginHorizontal: 12, paddingHorizontal: 14, backgroundColor: C.surface,
  borderTopLeftRadius: index === 0 ? 18 : 0, borderTopRightRadius: index === 0 ? 18 : 0,
  borderBottomLeftRadius: index === count - 1 ? 18 : 0, borderBottomRightRadius: index === count - 1 ? 18 : 0,
});

export function Deals({ lang, rows = DEALS, liveCount = 407 }) {
  const space = getStoreSpace("costco");
  const quickKeys = visibleQuickFilters(space.quick, false);
  const sub = t("deals.subWarehouse", { warehouse: warehouseNumberLabel(GLOUCESTER.id, GLOUCESTER), count: liveCount });
  const right = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 }}>
      <SpPill on><StoreBadge storeId="costco" size={18} r={5} />Costco</SpPill>
      <SpIconBtn><SpIcon name="search" size={16} color={C.ink} /></SpIconBtn>
    </View>
  );
  return (
    <Frame tab="Deals">
      <BrowseTitle title={t("tabs.deals")} right={right} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 10, paddingLeft: 14 }}>
        <SpPill><SpIcon name="sliders" size={13} color={C.ink} />{t("deals.filters")}</SpPill>
        <View style={{ width: 1, height: 22, backgroundColor: C.border, flexShrink: 0 }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: "row", gap: 6, paddingRight: 14 }}>
          {quickKeys.map((k) => <SpPill key={k}>{t(`deals.quick.${k}`)}</SpPill>)}
        </ScrollView>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingTop: 10, paddingHorizontal: 16 }}>
        <Text style={[font("tight", 700), { fontSize: 13, color: C.accentInk }]}>{t("browse.toAllWarehousePrices")}</Text>
        <SpIcon name="chev" size={12} color={C.accentInk} />
      </View>
      <View style={{ flex: 1, marginTop: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 10, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 8 }}>
          <View style={{ minWidth: 0, flexShrink: 1 }}>
            <Text style={[font("tight", 700), { fontSize: 15, letterSpacing: -0.3, color: C.ink }]}>{t("deals.listTitle", { store: "Costco", count: liveCount })}</Text>
            <Text style={[font("jakarta", 700), { fontSize: 12.5, color: C.ink, marginTop: 2 }]}>{sub}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <SpIcon name="sort" size={12} color={C.accentInk} />
            <Text numberOfLines={1} style={[font("jakarta", 700), { fontSize: 11.5, color: C.accentInk }]}>{t("deals.sort.saving")}</Text>
          </View>
        </View>
        {rows.map((item, index) => (
          <View key={item.sku} style={cardRow(index, rows.length)}>
            <DealRow item={item} lang={lang} todayISO={TODAY} last={index === rows.length - 1} />
          </View>
        ))}
      </View>
    </Frame>
  );
}


/* ---------- To claim (src/screens/ToClaimScreen.js), as on Nov 28 ---------- */
import SpDropRow from "@app/components/spaces/SpDropRow";
import { claimDeadlineLabel } from "@app/components/ClaimDeadlineChip";
import { itemClaimDeadline } from "@app/services/claimDeadline";
import { dropPct } from "@app/services/storeSpaceData";
import { CLAIM_SCENARIOS } from "./data";

const money = (n) => t("money.amount", { amount: (Number(n) || 0).toFixed(2) });

export function claimRows(todayISO, scenario) {
  return CLAIM_SCENARIOS[scenario].drops.map((d) => ({
    ...d,
    deadline: itemClaimDeadline(d.receipt, d.item, todayISO),
    pct: dropPct(d.item),
  })).sort((a, b) => (a.deadline.lastDayISO || "").localeCompare(b.deadline.lastDayISO || ""));
}

const toClaim = (scenario) => function ToClaimScreen({ lang }) {
  const rows = claimRows(window.__TODAY, scenario);
  const stores = CLAIM_SCENARIOS[scenario].stores;
  const amount = rows.reduce((n, r) => n + r.savings, 0);
  const drops = rows.length === 1 ? t("home.toClaimDropsOne") : t("home.toClaimDropsMany", { count: rows.length });
  const names = { costco: "Costco", bestbuy: "Best Buy" };
  const pills = [["all", t("toClaim.allStores"), rows.length]].concat(stores.map((id) => [id, names[id], rows.filter((r) => r.storeId === id).length]));
  return (
    <Frame>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, paddingHorizontal: 14, paddingBottom: 12 }}>
        <SpIconBtn><SpIcon name="back" size={16} color={C.ink} /></SpIconBtn>
        <Text style={[font("tight", 700), { flex: 1, textAlign: "center", fontSize: 15, color: C.ink }]}>{t("toClaim.title")}</Text>
        <View style={{ width: 36 }} />
      </View>
      <View style={{ flexDirection: "row", gap: 6, paddingHorizontal: 14 }}>
        {pills.map(([id, label, count]) => <SpPill key={id} on={id === "all"}>{t("toClaim.pill", { label, count })}</SpPill>)}
      </View>
      <View style={{ marginTop: 6 }}>
        <View style={{ paddingTop: 14, paddingHorizontal: 16, paddingBottom: 8 }}>
          <Text style={[font("tight", 800), { fontSize: 28, letterSpacing: -1, color: C.ink }]}>{money(amount)}</Text>
          <Text style={[font("jakarta", 500), { fontSize: 12, color: C.sub, marginTop: 2 }]}>{t("toClaim.sub", { drops })}</Text>
        </View>
        <Card style={{ marginHorizontal: 12 }}>
          {rows.map((d, i) => (
            <SpDropRow key={d.key} storeId={d.storeId} title={lang === "fr" ? d.nameFr : d.name} pct={d.pct} chip={claimDeadlineLabel(d.deadline)} savings={d.savings} last={i === rows.length - 1} />
          ))}
        </Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12, marginHorizontal: 12, marginBottom: 18, padding: 12, borderRadius: 14, backgroundColor: C.accentSoft }}>
          <SpIcon name="play" size={18} color={C.accentInk} />
          <Text style={[font("jakarta", 600), { flex: 1, fontSize: 12, color: C.accentInk, lineHeight: 16.8 }]}>{t("toClaim.tip")}</Text>
        </View>
      </View>
    </Frame>
  );
};

/* ---------- Lock screen push (backend/priceDropNotifier.js verifiedDrop, exact copy) ---------- */
const PUSH = {
  en: { title: "{emoji} Price drop on a recent purchase", titleUrgent: "{emoji} Last days to claim a price drop",
        body: "New price drop of {savings} on one of your tracked receipts · {daysLeft}.", waiting: "{total} waiting to claim in total.",
        one: "1 day left to claim", other: "{count} days left to claim", last: "last day to claim", now: "now", money: (n) => `$${n.toFixed(2)}` },
  fr: { title: "{emoji} Baisse de prix sur un achat récent", titleUrgent: "{emoji} Derniers jours pour réclamer une baisse de prix",
        body: "Nouvelle baisse de prix de {savings} sur l'un de vos reçus suivis · {daysLeft}.", waiting: "{total} à réclamer au total.",
        one: "il reste 1 jour pour réclamer", other: "il reste {count} jours pour réclamer", last: "dernier jour pour réclamer", now: "maintenant", money: (n) => `${n.toFixed(2).replace(".", ",")} $` },
};
const EMOJI = { green: "🟢", yellow: "🟡", red: "🔴" };
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ""));

export function pushFor(lang, drop, totalAll) {
  const P = window.__PUSH ? window.__PUSH[lang] : PUSH[lang];
  const tier = drop.deadline.urgency || "green";
  const n = drop.deadline.daysLeft;
  const daysLeft = !(n > 0) ? P.last : n === 1 ? P.one : fill(P.other, { count: n });
  const more = totalAll > drop.savings ? " " + fill(P.waiting, { total: P.money(totalAll) }) : "";
  return {
    title: fill(tier === "red" ? P.titleUrgent : P.title, { emoji: EMOJI[tier] }),
    body: fill(P.body, { savings: P.money(drop.savings), daysLeft }) + more,
    when: P.now,
  };
}

const lock = (scenario) => function LockScreen({ lang }) {
  const rows = claimRows(window.__TODAY, scenario);
  const total = rows.reduce((n, r) => n + r.savings, 0);
  const newest = rows.find((r) => r.key === CLAIM_SCENARIOS[scenario].push);
  const push = pushFor(lang, newest, total);
  const d = new Date(window.__NOW || Date.now());
  const day = d.toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", { weekday: "long", month: "long", day: "numeric", timeZone: "America/Toronto" });
  return (
    <View style={{ width: 390, height: 844, overflow: "hidden", backgroundImage: "radial-gradient(120% 70% at 80% 0%, #1f7a55 0%, transparent 60%), linear-gradient(170deg,#0d3d28 0%,#06140e 100%)" }}>
      <StatusBar dark />
      <Text style={{ textAlign: "center", color: "rgba(255,255,255,.85)", fontSize: 19, fontWeight: "600", marginTop: 34, fontFamily: "-apple-system, 'SF Pro Display', 'Inter Tight', sans-serif", textTransform: lang === "fr" ? "none" : "none" }}>{day.charAt(0).toUpperCase() + day.slice(1)}</Text>
      <Text style={{ textAlign: "center", color: "#ffffff", fontSize: 92, fontWeight: "300", letterSpacing: -2, marginTop: -4, fontFamily: "-apple-system, 'SF Pro Display', 'Inter Tight', sans-serif" }}>9:41</Text>
      <View style={{ marginTop: 270, marginHorizontal: 10, padding: 14, borderRadius: 24, backgroundColor: "rgba(245,245,245,.86)", flexDirection: "row", gap: 11, backdropFilter: "blur(20px)" }}>
        <img src="icon.png" style={{ width: 38, height: 38, borderRadius: 9 }} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontWeight: "700", fontSize: 15, color: "#111", fontFamily: "-apple-system, 'SF Pro Text', 'Inter Tight', sans-serif", flex: 1 }} numberOfLines={1}>{push.title}</Text>
            <Text style={{ fontSize: 13, color: "#6b6b6b", marginLeft: 8, fontFamily: "-apple-system, 'SF Pro Text', 'Inter Tight', sans-serif" }}>{push.when}</Text>
          </View>
          <Text style={{ fontSize: 15, color: "#111", lineHeight: 20, marginTop: 2, fontFamily: "-apple-system, 'SF Pro Text', 'Inter Tight', sans-serif" }}>{push.body}</Text>
        </View>
      </View>
    </View>
  );
};

/* ---------- Warehouse prices (src/screens/WarehousePricesScreen.js), search "fanttik" ---------- */
import ProductRow from "@app/components/spaces/ProductRow";
import PriceSignalChip from "@app/components/spaces/PriceSignalChip";
import StockChip from "@app/components/spaces/StockChip";
import CompareToggles from "@app/components/spaces/CompareToggles";
import { WAREHOUSE_PRICE_QUICK } from "@app/services/warehousePricesService";
import { WP_ROWS } from "./data";

export function WarehousePrices({ lang }) {
  const q = "fanttik";
  return (
    <Frame tab={null}>
      <BrowseTitle title={t("warehousePrices.titleAt", { warehouse: "Gloucester", code: "1362" })} onBack={() => {}} />
      <View style={{ paddingHorizontal: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 12 }}>
          <SpIcon name="search" size={14} color={C.sub} />
          <Text style={[font("tight", 500), { flex: 1, fontSize: 14, color: C.ink }]}>{q}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 }}>
          <SpPill><SpIcon name="sliders" size={13} color={C.ink} />{t("deals.filters")}</SpPill>
          <View style={{ width: 1, height: 22, backgroundColor: C.border, flexShrink: 0 }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: "row", gap: 6, paddingRight: 4 }}>
            {WAREHOUSE_PRICE_QUICK.map((k) => <SpPill key={k}>{t(`warehousePrices.quick.${k}`)}</SpPill>)}
            <View style={{ width: 1, height: 22, backgroundColor: C.border, alignSelf: "center" }} />
            <CompareToggles value={{ nearby: false, businessCentres: false }} onChange={() => {}} />
          </ScrollView>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 10, paddingHorizontal: 2 }}>
          <Text style={[font("tight", 700), { fontSize: 13, color: C.accentInk }]}>{t("browse.toDealsHome")}</Text>
          <SpIcon name="chev" size={12} color={C.accentInk} />
        </View>
      </View>
      <View style={{ marginTop: 8 }}>
        <View style={{ paddingHorizontal: 14, paddingBottom: 6 }}>
          <Text style={[font("jakarta", 600), { fontSize: 12, color: C.sub }]}>{t("warehousePrices.countMany", { count: WP_ROWS.length })}{` · ${warehouseNumberLabel(GLOUCESTER.id, GLOUCESTER)}`}</Text>
        </View>
        {WP_ROWS.map((item) => (
          <View key={item.sku} style={{ marginHorizontal: 12, marginBottom: 8, padding: 12, backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.divider }}>
            <ProductRow
              name={lang === "fr" ? item.nameFr : item.name}
              imageUrl={item.imageUrl}
              meta={`#${item.sku}`}
              chips={(
                <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                  <PriceSignalChip price={item.price} onSale={item.saving > 0} />
                  <StockChip stock={item.stock} />
                </View>
              )}
              trailing={(
                <>
                  <Text style={[font("tight", 800), { fontSize: 17, color: C.ink }]}>{money(item.price)}</Text>
                  <SpIcon name="chev" size={14} color={C.subDim} />
                </>
              )}
            />
          </View>
        ))}
      </View>
    </Frame>
  );
}


/* ---------- Best Buy store space: the REAL src/screens/StoreSpaceScreen.js, Best Buy live ---------- */
import StoreSpaceScreen from "@app/screens/StoreSpaceScreen";
export function BestBuy() {
  const nav = { navigate() {}, goBack() {}, setParams() {}, addListener: () => () => {} };
  return <Frame tab="Home"><StoreSpaceScreen storeId="bestbuy" navigation={nav} onHome={() => {}} onUnavailable={() => {}} /></Frame>;
}


/* ---------- Onboarding slides B–E: the REAL src/screens/onboarding/SlideStep.js ---------- */
import SlideStep from "@app/screens/onboarding/SlideStep";
const slide = (i) => function Slide() {
  return <View style={{ width: 390, height: 844, backgroundColor: C.bg }}><StatusBar /><View style={{ flex: 1 }}><SlideStep index={i} onJump={() => {}} onSkip={() => {}} onNext={() => {}} /></View></View>;
};

export const SCREENS = { deals: Deals, warehouse: WarehousePrices, bestbuy: BestBuy,
  toclaim: toClaim("costco"), lock: lock("costco"), toclaim_bb: toClaim("all"), lock_bb: lock("tv"), toclaim_jump: toClaim("jump"), lock_jump: lock("jump"),
  ob1: slide(0), ob2: slide(1), ob3: slide(2), ob4: slide(3) };
