import * as esbuild from "esbuild";
import path from "node:path";
import fs from "node:fs";
const APP = process.env.APP_DIR || ["../../../Priceback", "../../../priceback", "/home/claude/priceback"].map((p) => path.resolve(p)).find((p) => fs.existsSync(path.join(p, "src/components/spaces/tokens.js")));
const H = path.resolve(".");
const nm = (p) => path.join(H, "node_modules", p);
const STUB = {
  "@react-native-async-storage/async-storage": path.join(H, "stubs/asyncStorage.js"),
  "expo-linear-gradient": path.join(H, "stubs/linearGradient.js"),
};
const EMPTY = path.join(H, "stubs/empty.js");
const EMPTY_PKGS = [/^@react-native\/assets-registry/, /^expo-constants$/, /^@expo\/vector-icons/, /^expo-/, /^@react-navigation\//, /^react-native-safe-area-context$/, /^react-native-purchases/, /^@sentry\//];
const AUTH = path.join(H, "stubs/authService.js");
const EMPTY_LOCAL = [/(^|\/)featureLanes$/];
const plugin = {
  name: "rn-web",
  setup(b) {
    b.onResolve({ filter: /^react-native$/ }, (a) => ({ path: a.importer.endsWith("stubs/rn.js") ? nm("react-native-web/dist/index.js") : path.join(H, "stubs/rn.js") }));
    b.onResolve({ filter: /^react-native-svg$/ }, () => ({ path: nm("react-native-svg/lib/module/ReactNativeSVG.web.js") }));
    b.onResolve({ filter: /^(react|react-dom|react\/jsx-runtime|react-dom\/client)$/ }, (a) => ({ path: require_(a.path) }));
    b.onResolve({ filter: /.*/ }, (a) => {
      if (STUB[a.path]) return { path: STUB[a.path] };
      if (EMPTY_PKGS.some((r) => r.test(a.path)) && !a.path.startsWith("expo-linear-gradient")) return { path: EMPTY };
      if (a.path.startsWith(".") && /(^|\/)authService$/.test(a.path)) return { path: AUTH };
      if (a.path.startsWith(".") && EMPTY_LOCAL.some((r) => r.test(a.path))) return { path: EMPTY };
      return undefined;
    });
  },
};
import { createRequire } from "node:module";
const req = createRequire(path.join(H, "package.json"));
function require_(p) { return req.resolve(p); }
await esbuild.build({
  entryPoints: [path.join(H, "src/main.jsx")],
  bundle: true, outfile: path.join(H, "out/bundle.js"), format: "iife",
  loader: { ".js": "jsx" }, jsx: "automatic",
  resolveExtensions: [".web.js", ".js", ".jsx", ".json"],
  nodePaths: [path.join(H, "node_modules")],
  alias: { "@app": path.join(APP, "src") },
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "globalThis" },
  plugins: [plugin], logLevel: "error", sourcemap: "inline",
});
console.log("built");
