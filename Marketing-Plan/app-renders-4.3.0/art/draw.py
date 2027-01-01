"""Draws the demo products (own illustrations: no brand, no logo, no photo). Writes one SVG per product in this folder."""
import pathlib

HERE = pathlib.Path(__file__).parent
ART = {}


def art(name, body, defs=""):
    ART[name] = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>{defs}</defs>{body}</svg>\n'


def lin(i, *stops, x1=0, y1=0, x2=0, y2=1):
    s = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>'


SHADOW = '<ellipse cx="100" cy="{y}" rx="{rx}" ry="5" fill="#0d3d28" opacity=".12"/>'
shadow = lambda y=182, rx=64: SHADOW.format(y=y, rx=rx)

# --- electronics -----------------------------------------------------------
art("tv", shadow(160, 60) + '''
<path d="M52 146 44 160M148 146l8 14" stroke="#2b3136" stroke-width="5" stroke-linecap="round"/>
<rect x="12" y="38" width="176" height="110" rx="5" fill="#14181b"/>
<rect x="16" y="42" width="168" height="100" rx="2" fill="url(#sky)"/>
<circle cx="136" cy="74" r="13" fill="#fff3c4"/>
<path d="M16 118 58 78l28 27 30-33 68 58v12H16z" fill="#1d6f52"/>
<path d="M16 130l46-26 34 20 40-22 48 24v16H16z" fill="#0f4632"/>
<path d="M58 78l12 11-8 2-6-4-8 1zM116 72l14 12-9 1-6-5-10 3z" fill="#f4fbf7"/>''',
    lin("sky", (0, "#3aa0d8"), (.6, "#bfe6ee"), (1, "#fbe3b4")))

art("headphones", shadow(178, 56) + '''
<path d="M42 118V96a58 58 0 0 1 116 0v22" fill="none" stroke="#23282c" stroke-width="15" stroke-linecap="round"/>
<path d="M50 104V96a50 50 0 0 1 100 0v8" fill="none" stroke="#495158" stroke-width="5"/>
<rect x="28" y="104" width="38" height="64" rx="18" fill="url(#cup)"/>
<rect x="134" y="104" width="38" height="64" rx="18" fill="url(#cup)"/>
<rect x="57" y="108" width="15" height="56" rx="7.5" fill="#12161a"/>
<rect x="128" y="108" width="15" height="56" rx="7.5" fill="#12161a"/>
<circle cx="40" cy="152" r="2.6" fill="#6ee7b7"/>''',
    lin("cup", (0, "#4b545b"), (1, "#1c2124"), x2=1))

art("laptop", shadow(160, 84) + '''
<rect x="34" y="42" width="132" height="92" rx="7" fill="#22272b"/>
<rect x="40" y="48" width="120" height="80" rx="2" fill="url(#scr)"/>
<path d="M40 104c26-26 44 10 70-12s34-10 50-22v58H40z" fill="#fff" opacity=".28"/>
<path d="M16 140h168l8 12a5 5 0 0 1-4 6H12a5 5 0 0 1-4-6z" fill="url(#base)"/>
<path d="M82 140h36l3 6H79z" fill="#9aa5ab"/>''',
    lin("scr", (0, "#1f8a70"), (1, "#8fd3c1"), x2=1) + lin("base", (0, "#dde3e6"), (1, "#aab4ba")))

art("tablet", shadow(182, 52) + '''
<rect x="42" y="20" width="116" height="158" rx="12" fill="#1d2226"/>
<rect x="50" y="29" width="100" height="140" rx="4" fill="url(#t)"/>
<circle cx="100" cy="24.5" r="1.8" fill="#4b545b"/>
<g fill="#fff"><rect x="60" y="42" width="34" height="34" rx="8" opacity=".92"/><rect x="106" y="42" width="34" height="34" rx="8" opacity=".55"/><rect x="60" y="88" width="34" height="34" rx="8" opacity=".55"/><rect x="106" y="88" width="34" height="34" rx="8" opacity=".8"/></g>
<rect x="60" y="146" width="80" height="12" rx="6" fill="#fff" opacity=".4"/>''',
    lin("t", (0, "#2d7dd2"), (1, "#9bd1f2"), x2=1))

art("speaker", shadow(178, 46) + '''
<rect x="58" y="24" width="84" height="152" rx="26" fill="url(#b)"/>
<ellipse cx="100" cy="31" rx="33" ry="7" fill="#3a4248"/>
<g fill="#0f1315" opacity=".7">''' + "".join(f'<circle cx="{68 + c * 9 + (r % 2) * 4.5}" cy="{58 + r * 10}" r="2.1"/>' for r in range(10) for c in range(8 if r % 2 == 0 else 7)) + '''</g>
<rect x="88" y="27" width="24" height="5" rx="2.5" fill="#6ee7b7"/>''',
    lin("b", (0, "#22282c"), (.45, "#4a545b"), (1, "#1a1f22"), x2=1, y2=0))

art("watch", shadow(188, 34) + '''
<path d="M76 54 82 14h36l6 40zM76 146l6 40h36l6-40z" fill="#2f5d50"/>
<path d="M82 14h36l1 7H81zM82 186h36l1-7H81z" fill="#234a3f"/>
<rect x="60" y="48" width="80" height="104" rx="22" fill="#23282c"/>
<rect x="67" y="55" width="66" height="90" rx="16" fill="#0b0f11"/>
<path d="M100 82a19 19 0 1 1-16.5 9.5" fill="none" stroke="#6ee7b7" stroke-width="6" stroke-linecap="round"/>
<path d="M100 92a9 9 0 1 1-8 5" fill="none" stroke="#bef264" stroke-width="5" stroke-linecap="round"/>
<rect x="140" y="86" width="6" height="18" rx="3" fill="#3a4248"/>''')

# --- kitchen and home ------------------------------------------------------
art("airfryer", shadow(180, 58) + '''
<path d="M50 52c0-18 22-28 50-28s50 10 50 28l6 106c1 12-8 20-20 20H64c-12 0-21-8-20-20z" fill="url(#af)"/>
<ellipse cx="100" cy="42" rx="36" ry="9" fill="#4a545b"/>
<path d="M47 104h106l3 54c1 12-8 20-20 20H64c-12 0-21-8-20-20z" fill="#14181b" opacity=".55"/>
<rect x="84" y="116" width="32" height="40" rx="9" fill="#dfe6e9"/>
<rect x="90" y="122" width="20" height="28" rx="6" fill="#aeb9bf"/>
<circle cx="100" cy="76" r="17" fill="#101416"/><circle cx="100" cy="76" r="13" fill="none" stroke="#6ee7b7" stroke-width="2.6" stroke-dasharray="48 34" stroke-linecap="round" transform="rotate(130 100 76)"/>
<path d="M100 76V67" stroke="#fff" stroke-width="3" stroke-linecap="round"/>''',
    lin("af", (0, "#2b3237"), (.4, "#4d575e"), (1, "#1a1f22"), x2=1, y2=0))

art("vacuum", shadow(186, 50) + '''
<path d="M118 40 86 150" stroke="#b9c3c8" stroke-width="9" stroke-linecap="round"/>
<path d="M112 20c16-4 30 4 32 18 1 9-4 17-12 21l-22 6-8-30z" fill="#2b3237"/>
<path d="M122 30c8-2 14 2 15 9s-3 11-9 13l-8 2-5-21z" fill="none" stroke="#6ee7b7" stroke-width="4"/>
<rect x="88" y="44" width="30" height="44" rx="11" transform="rotate(16 103 66)" fill="#cfe9df" stroke="#2b3237" stroke-width="5"/>
<path d="M95 72c4-5 12-3 17 0" stroke="#8aa79b" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M46 162h74c6 0 10 4 10 9v9H38v-9c0-5 3-9 8-9z" fill="#2b3237"/>
<path d="M76 142h20l6 22H70z" fill="#4a545b"/><rect x="42" y="174" width="84" height="6" rx="3" fill="#6ee7b7"/>''')

art("robotvac", shadow(150, 82) + '''
<ellipse cx="100" cy="116" rx="84" ry="34" fill="#1c2124"/>
<ellipse cx="100" cy="102" rx="84" ry="34" fill="url(#rv)"/>
<ellipse cx="100" cy="96" rx="26" ry="10.5" fill="#1a1f22"/><ellipse cx="100" cy="91" rx="26" ry="10.5" fill="#4a545b"/>
<rect x="86" y="118" width="28" height="7" rx="3.5" fill="#6ee7b7"/>''',
    lin("rv", (0, "#5c676e"), (1, "#333b40")))

art("espresso", shadow(184, 66) + '''
<path d="M38 34h108a10 10 0 0 1 10 10v22H38z" fill="url(#m)"/>
<rect x="38" y="62" width="40" height="112" fill="#aeb9bf"/>
<rect x="38" y="62" width="40" height="112" fill="#8d9aa1" opacity=".35"/>
<path d="M30 168h130v8a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6z" fill="#2b3237"/>
<rect x="94" y="66" width="36" height="12" rx="3" fill="#2b3237"/><path d="M128 72h34" stroke="#2b3237" stroke-width="9" stroke-linecap="round"/>
<path d="M106 78v22M118 78v22" stroke="#6b3f1d" stroke-width="3.4"/>
<path d="M90 120h42v20a16 16 0 0 1-16 16h-10a16 16 0 0 1-16-16z" fill="#fff" stroke="#d5dde1" stroke-width="2"/><path d="M132 126h6a8 8 0 0 1 0 17h-7" fill="none" stroke="#d5dde1" stroke-width="5"/>
<path d="M92 122h38v6c-12 5-26 5-38 0z" fill="#8a5427"/>
<circle cx="58" cy="49" r="6" fill="#6ee7b7"/><circle cx="130" cy="49" r="8" fill="#2b3237"/><path d="M130 49l4-5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>''',
    lin("m", (0, "#eef2f4"), (1, "#b4bfc5")))

art("kettle", shadow(178, 54) + '''
<path d="M62 62h72l14 100c1 8-5 14-13 14H65c-8 0-14-6-13-14z" fill="url(#k)"/>
<path d="M66 62c2-12 14-20 32-20s30 8 32 20z" fill="#2b3237"/><circle cx="98" cy="38" r="6" fill="#2b3237"/>
<path d="M62 70 40 78l16 20z" fill="#c4ced3"/>
<path d="M136 70c26 2 36 22 30 46-4 16-14 26-22 28" fill="none" stroke="#2b3237" stroke-width="11" stroke-linecap="round"/>
<rect x="50" y="166" width="100" height="12" rx="6" fill="#2b3237"/>
<path d="M78 78l-6 76" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>''',
    lin("k", (0, "#e7ecef"), (.5, "#c3cdd2"), (1, "#98a5ab"), x2=1, y2=0))

art("blanket", shadow(170, 76) + '''
<rect x="26" y="120" width="148" height="44" rx="20" fill="#9a6b4f"/><rect x="26" y="84" width="148" height="44" rx="20" fill="#c99a78"/><rect x="26" y="48" width="148" height="44" rx="20" fill="#e5c6ab"/>
<g stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"><path d="M50 62v16M70 62v16M90 62v16M110 62v16M130 62v16M150 62v16"/><path d="M50 98v16M70 98v16M90 98v16M110 98v16M130 98v16M150 98v16"/><path d="M50 134v16M70 134v16M90 134v16M110 134v16M130 134v16M150 134v16"/></g>''')

art("jacket", shadow(184, 54) + '''
<path d="M70 32 38 50 20 136c-1 6 3 10 8 11l16 3 10-46v68c0 6 4 10 10 10h72c6 0 10-4 10-10v-68l10 46 16-3c5-1 9-5 8-11L162 50l-32-18z" fill="url(#j)"/>
<path d="M70 32c8 14 52 14 60 0l-8-8H78z" fill="#123f31"/>
<path d="M100 44v138" stroke="#0f3327" stroke-width="3.4"/>
<g stroke="#0f3327" stroke-width="2.6" opacity=".55" fill="none"><path d="M54 78h92M54 104h92M54 130h92M54 156h92"/><path d="M32 86l18 4M28 108l18 4M150 90l18-4M154 112l18-4"/></g>''',
    lin("j", (0, "#2f8f72"), (1, "#1c5f4b")))

art("toolset", shadow(172, 76) + '''
<path d="M78 62V50a8 8 0 0 1 8-8h28a8 8 0 0 1 8 8v12" fill="none" stroke="#23282c" stroke-width="9"/>
<rect x="22" y="60" width="156" height="108" rx="12" fill="#d1452f"/><rect x="22" y="104" width="156" height="12" fill="#a53421"/>
<rect x="50" y="98" width="20" height="24" rx="4" fill="#e8edef"/><rect x="130" y="98" width="20" height="24" rx="4" fill="#e8edef"/>
<path d="M22 72a12 12 0 0 1 12-12h132a12 12 0 0 1 12 12v8H22z" fill="#fff" opacity=".16"/>''')

# --- groceries and household ----------------------------------------------
art("oliveoil", shadow(186, 34) + '''
<path d="M88 20h24v30c0 10 20 16 20 38v84c0 7-5 12-12 12H80c-7 0-12-5-12-12V88c0-22 20-28 20-38z" fill="url(#oo)"/>
<rect x="85" y="10" width="30" height="20" rx="4" fill="#2b3237"/>
<rect x="68" y="98" width="64" height="58" fill="#fbf7e8"/>
<path d="M100 148c-2-16 4-28 16-36" stroke="#55702a" stroke-width="3" fill="none" stroke-linecap="round"/>
<ellipse cx="92" cy="126" rx="9" ry="12" fill="#7f9b32" transform="rotate(-18 92 126)"/><ellipse cx="112" cy="134" rx="7.5" ry="10" fill="#55702a" transform="rotate(20 112 134)"/>
<path d="M79 76v14" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>''',
    lin("oo", (0, "#8a9a2c"), (.5, "#c9c552"), (1, "#748423"), x2=1, y2=0))

art("coffee", shadow(184, 46) + '''
<path d="M56 30h88l6 20-4 126c0 5-4 8-9 8H63c-5 0-9-3-9-8L50 50z" fill="url(#co)"/>
<path d="M56 30h88l3 10H53z" fill="#3a2414"/><path d="M50 50h100" stroke="#3a2414" stroke-width="2" opacity=".5"/>
<rect x="64" y="78" width="72" height="72" rx="6" fill="#fbf3e6"/>
<g transform="rotate(28 100 112)"><ellipse cx="100" cy="112" rx="16" ry="24" fill="#6b3f1d"/><path d="M100 89c-8 14 8 30 0 46" stroke="#fbf3e6" stroke-width="3.6" fill="none"/></g>''',
    lin("co", (0, "#8f5d34"), (.5, "#a97446"), (1, "#7b4d29"), x2=1, y2=0))

def rolls():
    out = ""
    for r, y in enumerate((38, 108)):
        for c in range(3):
            x = 28 + c * 50
            out += (f'<rect x="{x}" y="{y}" width="44" height="66" fill="url(#pt)"/><ellipse cx="{x + 22}" cy="{y + 66}" rx="22" ry="6.5" fill="#dfe8ec"/>'
                    f'<ellipse cx="{x + 22}" cy="{y}" rx="22" ry="7.5" fill="#fff" stroke="#d3dee3" stroke-width="1.6"/><ellipse cx="{x + 22}" cy="{y}" rx="7.5" ry="2.9" fill="#b98d63"/>')
    return out
art("papertowels", shadow(184, 78) + rolls() + '<rect x="18" y="84" width="164" height="44" rx="3" fill="#2f9fb8" opacity=".92"/><path d="M34 112c12-14 24 8 38-4s24 6 38-3 26 7 54-4" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>',
    lin("pt", (0, "#e9f0f3"), (.4, "#ffffff"), (1, "#dbe5ea"), x2=1, y2=0))

art("detergent", shadow(184, 54) + '''
<path d="M62 62h60c26 0 32 20 32 42v66c0 8-5 14-13 14H59c-8 0-13-6-13-14V82c0-12 6-20 16-20z" fill="url(#de)"/>
<path d="M122 78c16 0 20 12 20 26v22c0 7-4 10-9 10s-9-4-9-10V78z" fill="#f4f8f6"/>
<rect x="60" y="28" width="46" height="36" rx="6" fill="#f59e0b"/><path d="M68 32v28M76 32v28M84 32v28M92 32v28" stroke="#c97c05" stroke-width="2"/>
<rect x="56" y="98" width="58" height="62" rx="8" fill="#f4f8f6"/><circle cx="76" cy="124" r="10" fill="#8ad0ea"/><circle cx="95" cy="136" r="8" fill="#55b6dd"/><circle cx="92" cy="114" r="5" fill="#bfe6f4"/>''',
    lin("de", (0, "#1f7fae"), (.5, "#2f9fd0"), (1, "#176690"), x2=1, y2=0))

art("brie", shadow(158, 78) + '''
<path d="M22 92c0-20 35-36 78-36s78 16 78 36v32c0 20-35 36-78 36s-78-16-78-36z" fill="#efe2c4"/>
<ellipse cx="100" cy="92" rx="78" ry="36" fill="#fbf6ea"/><ellipse cx="100" cy="92" rx="70" ry="31" fill="none" stroke="#eadfc6" stroke-width="2"/>
<path d="M100 92l64 30c-12 8-28 14-46 16z" fill="#f7dd8c"/><path d="M118 138c18-2 34-8 46-16v32c-12 8-28 14-46 16z" fill="#f2cf6b"/><path d="M100 92l18 46v32l-18-44z" fill="#e8c15a"/>''')

def berries():
    import random
    rnd = random.Random(7)
    out = ""
    pts = [(x, y) for y in range(74, 150, 15) for x in range(40, 166, 16)]
    for x, y in pts:
        x += rnd.uniform(-3.5, 3.5); y += rnd.uniform(-3, 3)
        out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="9.6" fill="{rnd.choice(["#3b4f9a", "#46599f", "#2f3f82", "#55699f"])}"/><circle cx="{x:.1f}" cy="{y - 1:.1f}" r="3" fill="#232f63"/><circle cx="{x - 3.6:.1f}" cy="{y - 4:.1f}" r="1.7" fill="#fff" opacity=".55"/>'
    return out
art("blueberries", shadow(170, 78) + '<path d="M22 62h156l-10 96a8 8 0 0 1-8 8H40a8 8 0 0 1-8-8z" fill="#eaf4f2"/>' + berries()
    + '<path d="M22 62h156l-10 96a8 8 0 0 1-8 8H40a8 8 0 0 1-8-8z" fill="#fff" opacity=".16"/><rect x="16" y="50" width="168" height="15" rx="7" fill="#d4e6e1"/><path d="M34 78l7 72" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>')

art("salmon", shadow(158, 80) + '''
<path d="M14 96h172l-10 54a10 10 0 0 1-10 8H34a10 10 0 0 1-10-8z" fill="#e3ebee"/><rect x="10" y="84" width="180" height="15" rx="7" fill="#f4f8f9"/>
<path d="M28 84c8-32 48-44 90-38 30 4 48 18 54 38z" fill="url(#sa)"/>
<path d="M48 80c10-16 30-24 54-24M70 82c8-12 24-18 44-18M96 83c6-8 18-12 32-11M124 83c5-5 12-6 20-5" stroke="#ffd9c7" stroke-width="4" fill="none" stroke-linecap="round"/>''',
    lin("sa", (0, "#ff9f7c"), (1, "#f0764f")))

art("maplesyrup", shadow(184, 42) + '''
<path d="M82 24h36v26c0 6 30 14 30 42v78c0 8-6 14-14 14H66c-8 0-14-6-14-14V92c0-28 30-36 30-42z" fill="url(#ms)"/>
<rect x="78" y="12" width="44" height="20" rx="5" fill="#f4efe2"/>
<path d="M118 42c18-4 26 6 24 20" fill="none" stroke="#a2571a" stroke-width="7" stroke-linecap="round"/>
<rect x="60" y="98" width="80" height="62" rx="6" fill="#fbf7ec"/>
<path d="M100 106l5 9 7-4-2 11 10-1-4 7 6 4-13 6 1 5-9-1v12h-2v-12l-9 1 1-5-13-6 6-4-4-7 10 1-2-11 7 4z" fill="#d1452f"/>''',
    lin("ms", (0, "#8a4513"), (.5, "#c4722a"), (1, "#7a3b0e"), x2=1, y2=0))

art("almonds", shadow(184, 48) + '''
<path d="M54 26h92l4 18-2 132c0 5-4 8-9 8H61c-5 0-9-3-9-8L50 44z" fill="url(#al)"/><path d="M54 26h92l2 10H52z" fill="#0d3d28"/>
<path d="M62 84h76v60c0 14-76 14-76 0z" fill="#fff" opacity=".9"/>''' + "".join(
        f'<g transform="translate({x} {y}) rotate({a})"><path d="M0-13C9-8 9 7 0 13-9 7-9-8 0-13z" fill="#b87842"/><path d="M0-8V8M-3-5V5M3-5V5" stroke="#8d5628" stroke-width="1.3"/></g>'
        for x, y, a in [(76, 104, 20), (96, 100, -24), (118, 106, 30), (84, 128, -40), (106, 126, 12), (126, 130, -18), (70, 140, 60), (94, 146, 80)]),
    lin("al", (0, "#1e7a57"), (.5, "#2c9a70"), (1, "#176046"), x2=1, y2=0))

art("dishtabs", shadow(182, 54) + '''
<path d="M48 44h104c4 0 6 3 6 7l-4 122c0 6-4 10-10 10H56c-6 0-10-4-10-10L42 51c0-4 2-7 6-7z" fill="url(#dt)"/>
<path d="M48 44h104c4 0 6 3 6 7v7H42v-7c0-4 2-7 6-7z" fill="#173f6b"/><rect x="82" y="49" width="36" height="5" rx="2.5" fill="#fff" opacity=".6"/>
<g><rect x="64" y="84" width="40" height="30" rx="6" fill="#fff"/><rect x="64" y="84" width="40" height="13" rx="6" fill="#55b6dd"/><circle cx="84" cy="99" r="6" fill="#f59e0b"/></g>
<g transform="translate(34 46)"><rect x="64" y="84" width="40" height="30" rx="6" fill="#fff"/><rect x="64" y="84" width="40" height="13" rx="6" fill="#55b6dd"/><circle cx="84" cy="99" r="6" fill="#f59e0b"/></g>
<path d="M130 76l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM72 138l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff"/>''',
    lin("dt", (0, "#245f9c"), (.5, "#3b82c4"), (1, "#1d5187"), x2=1, y2=0))

art("batteries", shadow(172, 76) + "".join(
    f'<g transform="translate({26 + i * 30} 44)"><rect x="6" y="0" width="14" height="9" rx="2" fill="#c3cdd2"/><rect x="0" y="7" width="26" height="118" rx="5" fill="#23282c"/><rect x="0" y="7" width="26" height="40" rx="5" fill="#bef264"/><path d="M6 12v106" stroke="#fff" stroke-width="3" opacity=".3" stroke-linecap="round"/></g>' for i in range(5)))

for n, svg in ART.items():
    (HERE / f"{n}.svg").write_text(svg, encoding="utf-8", newline="\n")
cells = "".join(f'<figure><div>{s}</div><figcaption>{n}</figcaption></figure>' for n, s in
                ((n, s.replace('id="', f'id="{n}-').replace('url(#', f'url(#{n}-')) for n, s in ART.items()))
(HERE / "_sheet.html").write_text(f'<!doctype html><meta charset="utf-8"><style>body{{margin:20px;display:grid;grid-template-columns:repeat(7,1fr);gap:14px;font:13px sans-serif;background:#eef5f1}}figure{{margin:0;text-align:center}}div{{background:#fff;border-radius:16px;padding:10px}}svg{{width:100%;display:block}}</style>{cells}', encoding="utf-8")
print(len(ART), "drawings")
