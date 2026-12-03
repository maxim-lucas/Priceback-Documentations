"""Writes out/index.html: the fonts the app registers (App.js useFonts), a fixed clock (?now=ISO,
default 2026-12-01 09:41 Toronto) so deadline chips are reproducible, and the bundle."""
import os, pathlib
D = pathlib.Path(__file__).parent / "out"
faces = "".join(f"@font-face{{font-family:'{n[:-4]}';src:url('fonts/{n}') format('truetype');}}\n" for n in sorted(os.listdir(D / "fonts")))
clock = ('(function(){var q=new URLSearchParams(location.search);var iso=q.get("now")||"2026-12-01T09:41:00-05:00";'
         'var fixed=new Date(iso).getTime();var R=Date;function D(){return arguments.length?new (Function.prototype.bind.apply(R,[null].concat([].slice.call(arguments))))():new R(fixed)}'
         'D.now=function(){return fixed};D.UTC=R.UTC;D.parse=R.parse;D.prototype=R.prototype;window.Date=D;window.__NOW=fixed;'
         'window.__TODAY=new R(fixed).toLocaleDateString("en-CA",{timeZone:"America/Toronto"});})();')
(D / "index.html").write_text(f"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=390">
<style>{faces}html,body{{margin:0;padding:0;background:#eef5f1;-webkit-font-smoothing:antialiased}}#root{{width:390px;height:844px;display:flex}}</style>
<script>window.process={{env:{{NODE_ENV:"production"}}}};</script><script>{clock}</script>
<script>window.__IMG={{}};</script><script src="img.js"></script></head><body><div id="root"></div><script src="bundle.js"></script></body></html>""")
print("wrote", D / "index.html")
