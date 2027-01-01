// Bundles src/main.jsx with the app's REAL source (APP_DIR, a checkout of the release tag) for a browser.
//   APP_DIR=D:/path/to/priceback-at-v4.3.0 node build.mjs
import * as esbuild from "esbuild";
import path from "node:path";
import fs from "node:fs";
import { createRequire } from "node:module";

const APP = process.env.APP_DIR && path.resolve(process.env.APP_DIR);
if (!APP || !fs.existsSync(path.join(APP, "src/components/spaces/tokens.js"))) {
  console.error("Set APP_DIR to a checkout of the app at the release tag (its node_modules installed or linked).");
  process.exit(1);
}
const H = path.resolve(".");
const nm = (p) => path.join(H, "node_modules", p);
const stub = (p) => path.join(H, "stubs", p);
const req = createRequire(path.join(H, "package.json"));

const STUB = {
  "@react-native-async-storage/async-storage": stub("asyncStorage.js"),
  "expo-linear-gradient": stub("linearGradient.js"),
  "@expo/vector-icons": stub("vectorIcons.js"),
};
const EMPTY = stub("empty.js");
const EMPTY_PKGS = [/^@react-native\/assets-registry/, /^expo-/, /^expo$/, /^@react-navigation\//, /^react-native-safe-area-context$/, /^react-native-purchases/, /^react-native-google-mobile-ads/, /^@sentry\//, /^react-native-(?!web|svg)/];
// The app's sign-in module: its network call answers from src/server.js, everything else is a no-op.
const AUTH = stub("authService.js");
const EMPTY_LOCAL = [/(^|\/)featureLanes$/];

const plugin = {
  name: "rn-web",
  setup(b) {
    b.onResolve({ filter: /^react-native$/ }, () => ({ path: stub("rn.js") }));
    b.onResolve({ filter: /^react-native-svg$/ }, () => ({ path: nm("react-native-svg/lib/module/ReactNativeSVG.web.js") }));
    b.onResolve({ filter: /^(react|react-dom|react\/jsx-runtime|react-dom\/client)$/ }, (a) => ({ path: req.resolve(a.path) }));
    b.onResolve({ filter: /^ionicons-glyphmap$/ }, () => ({ path: path.join(APP, "node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json") }));
    b.onResolve({ filter: /.*/ }, (a) => {
      if (STUB[a.path]) return { path: STUB[a.path] };
      if (EMPTY_PKGS.some((r) => r.test(a.path))) return { path: EMPTY };
      if (a.path.startsWith(".") && /(^|\/)authService$/.test(a.path)) return { path: AUTH };
      if (a.path.startsWith(".") && EMPTY_LOCAL.some((r) => r.test(a.path))) return { path: EMPTY };
      return undefined;
    });
  },
};

await esbuild.build({
  entryPoints: [path.join(H, "src/main.jsx")],
  bundle: true, outfile: path.join(H, "out/bundle.js"), format: "iife",
  loader: { ".js": "jsx", ".png": "dataurl", ".jpg": "dataurl", ".svg": "text" }, jsx: "automatic",
  resolveExtensions: [".web.js", ".js", ".jsx", ".json"],
  nodePaths: [path.join(H, "node_modules")],
  alias: { "@app": path.join(APP, "src") },
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "globalThis" },
  plugins: [plugin], logLevel: "error",
});
console.log("built out/bundle.js from", APP);
