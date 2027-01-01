// Every native package the renders do not need. Two behave for real, because the screens depend on them:
// useFocusEffect runs its effect (the screens load their data on focus), SafeAreaView keeps its style.
import React, { useEffect } from "react";
import { View } from "react-native";

const SPECIAL = { expoConfig: { version: "4.3.0", extra: { priceApiUrl: "https://demo.invalid" } } };
const handler = { get: (t, p) => (p === "__esModule" ? true : p === "default" ? proxy : p in SPECIAL ? SPECIAL[p] : (() => null)) };
const proxy = new Proxy(function () { return null; }, handler);
export default proxy;
export const expoConfig = SPECIAL.expoConfig;
export const getAssetByID = () => null;
export const isLabEnabled = () => false;
export const useFocusEffect = (fn) => { useEffect(fn, [fn]); };
export const useNavigation = () => ({ navigate() {}, goBack() {}, setParams() {}, addListener: () => () => {} });
export const useRoute = () => ({ params: {} });
export const useIsFocused = () => true;
export const useSafeAreaInsets = () => ({ top: 47, bottom: 22, left: 0, right: 0 });
export const SafeAreaView = ({ children, style, testID }) => <View testID={testID} style={style}>{children}</View>;
export const SafeAreaProvider = ({ children }) => children;
export const NavigationContainer = ({ children }) => children;
export const getRandomBytes = (n) => new Uint8Array(n);
export const getRandomBytesAsync = async (n) => new Uint8Array(n);
export const randomUUID = () => "00000000-0000-4000-8000-000000000000";
