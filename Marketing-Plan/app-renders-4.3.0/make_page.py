"""Writes out/index.html: the fonts the app registers (App.js useFonts), a fixed clock (?now=ISO) so the
deadline chips never change, and the bundle."""
import pathlib

D = pathlib.Path(__file__).parent / "out"
faces = "".join(f"@font-face{{font-family:'{p.stem}';src:url('fonts/{p.name}') format('truetype');}}\n" for p in sorted((D / "fonts").glob("*.ttf")))
clock = ('(function(){var q=new URLSearchParams(location.search);var iso=q.get("now")||"2027-01-12T09:41:00-05:00";'
         'var fixed=new Date(iso).getTime();var R=Date;function D(){return arguments.length?new (Function.prototype.bind.apply(R,[null].concat([].slice.call(arguments))))():new R(fixed)}'
         'D.now=function(){return fixed};D.UTC=R.UTC;D.parse=R.parse;D.prototype=R.prototype;window.Date=D;})();')
(D / "index.html").write_text(f"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=390">
<style>{faces}html,body{{margin:0;padding:0;background:transparent;-webkit-font-smoothing:antialiased}}#root{{width:390px;height:844px;display:flex}}*{{scrollbar-width:none}}
/* React Native measures a child at most as wide as its parent (a wrapping row wraps); a browser lets it overflow. */
#root div{{max-width:100%}}</style>
<script>window.process={{env:{{NODE_ENV:"production"}}}};</script><script>{clock}</script></head>
<body><div id="root"></div><script src="bundle.js"></script></body></html>""", encoding="utf-8", newline="\n")
print("wrote", D / "index.html")
