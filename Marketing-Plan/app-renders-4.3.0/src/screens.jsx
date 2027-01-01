/** Phone chrome (390x844, status bar 9:41, the real tab bar) around the app's own screens. */
import React from "react";
import { View, Text } from "react-native";
import { C } from "@app/components/spaces/tokens";
import SpTabBar from "@app/components/spaces/SpTabBar";
import { MAIN_TABS } from "@app/navigation/mainTabs";
import { t } from "@app/services/i18n";
import HomeScreen from "@app/screens/HomeScreen";
import ToClaimScreen from "@app/screens/ToClaimScreen";
import ShoppingListScreen from "@app/screens/ShoppingListScreen";
import DealsScreen from "@app/screens/DealsScreen";
import DetailScreen from "@app/screens/DetailScreen";
import StoreSpaceScreen from "@app/screens/StoreSpaceScreen";
import { ReceiptsScreen } from "@app/screens/ReceiptsScreen";
import ReceiptListScreen from "@app/screens/ReceiptListScreen";
import { itemClaimDeadline } from "@app/services/claimDeadline";
import { receipts } from "./demo";

/* The phone's own font is not on every computer that renders this, so the app's Inter Tight stands in for it. */
const SYS = { regular: "InterTight_400Regular", semi: "InterTight_600SemiBold", bold: "InterTight_700Bold" };

export function StatusBar({ dark = false }) {
  const ink = dark ? "#ffffff" : C.ink;
  return (
    <View style={{ height: 47, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 32, paddingTop: 6 }}>
      <Text style={{ fontFamily: SYS.semi, fontSize: 16.5, color: ink }}>9:41</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 2 }}>
          {[5, 7, 9, 11].map((h) => <View key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: ink }} />)}
        </View>
        <View style={{ width: 25, height: 12, borderRadius: 3.5, borderWidth: 1, borderColor: ink, padding: 1.5 }}>
          <View style={{ flex: 1, borderRadius: 2, backgroundColor: ink }} />
        </View>
      </View>
    </View>
  );
}

const nav = { navigate() {}, goBack() {}, setParams() {}, push() {}, emit: () => ({ defaultPrevented: true }), addListener: () => () => {}, canGoBack: () => true, getParent: () => null };

function Frame({ children, tab = null, bg = C.bg }) {
  const routes = MAIN_TABS.map((x) => ({ key: x.name, name: x.name }));
  return (
    <View style={{ width: 390, height: 844, backgroundColor: bg, overflow: "hidden" }}>
      <StatusBar />
      <View style={{ flex: 1, overflow: "hidden" }}>{children}</View>
      {tab ? <SpTabBar state={{ routes, index: MAIN_TABS.findIndex((x) => x.name === tab) }} navigation={nav} insets={{ bottom: 22 }} /> : null}
    </View>
  );
}

const screen = (Comp, { tab = null, params = {}, ...rest } = {}) => function Shown() {
  return <Frame tab={tab}><Comp navigation={nav} route={{ params }} {...rest} /></Frame>;
};

/* The price-drop push, word for word (backend/lib/pushI18n.js, verifiedDrop). */
const PUSH = {
  en: { title: "{emoji} Price drop on a recent purchase", body: "New price drop of {savings} on one of your tracked receipts · {daysLeft}.", waiting: "{total} waiting to claim in total.", other: "{count} days left to claim", now: "now" },
  fr: { title: "{emoji} Baisse de prix sur un achat récent", body: "Nouvelle baisse de prix de {savings} sur l'un de vos reçus suivis · {daysLeft}.", waiting: "{total} à réclamer au total.", other: "il reste {count} jours pour réclamer", now: "maintenant" },
};
/* The push starts with 🟢, 🟡 or 🔴 (how close the deadline is); drawn here, every computer draws the emoji differently. */
const DOT = { green: "#34c759", yellow: "#ffcc00", red: "#ff3b30" };
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
function PushCard({ lang }) {
  const p = PUSH[lang];
  const open = receipts(lang).flatMap((r) => r.items.filter((it) => it.priceDrop && !it.claimed).map((it) => ({ it, d: itemClaimDeadline(r, it) })));
  const total = open.reduce((n, x) => n + x.it.priceDrop.savings, 0);
  const { it, d } = open[0]; // the newest drop
  const money = (n) => t("money.amount", { amount: n.toFixed(2) });
  const body = `${fill(p.body, { savings: money(it.priceDrop.savings), daysLeft: fill(p.other, { count: d.daysLeft }) })} ${fill(p.waiting, { total: money(total) })}`;
  return (
    <View testID="push" style={{ width: 374, padding: 14, borderRadius: 24, backgroundColor: "#f7f8f8", flexDirection: "row", gap: 11 }}>
      <img src="icon.png" alt="" style={{ width: 38, height: 38, borderRadius: 9 }} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 }}>
            <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: DOT[d.urgency] || DOT.green, marginRight: 6 }} />
            <Text numberOfLines={1} style={{ fontFamily: SYS.bold, fontSize: 15.5, color: "#111111", flexShrink: 1 }}>{fill(p.title, { emoji: "" }).trim()}</Text>
          </View>
          <Text style={{ fontFamily: SYS.regular, fontSize: 13, color: "#6b6b6b", marginLeft: 8 }}>{p.now}</Text>
        </View>
        <Text style={{ fontFamily: SYS.regular, fontSize: 15.5, color: "#111111", lineHeight: 20.5, marginTop: 2 }}>{body}</Text>
      </View>
    </View>
  );
}

const Detail = ({ lang }) => <Frame><DetailScreen navigation={nav} route={{ params: { receipt: receipts(lang)[0], focusItemIndex: 0 } }} /></Frame>;

export const SCREENS = {
  home: screen(HomeScreen, { tab: "Home" }),
  toclaim: screen(ToClaimScreen),
  list: screen(ShoppingListScreen),
  sale: screen(DealsScreen, { tab: "Deals", params: { side: "sale" } }),
  prices: screen(DealsScreen, { tab: "Deals", params: { side: "all" } }),
  purchases: screen(ReceiptsScreen, { tab: "Receipts" }),
  receipts: screen(ReceiptListScreen),
  detail: Detail,
  bestbuy: screen(StoreSpaceScreen, { tab: "Home", storeId: "bestbuy", onHome() {}, onUnavailable() {} }),
  push: ({ lang }) => <View style={{ padding: 8, alignItems: "flex-start" }}><PushCard lang={lang} /></View>,
};
