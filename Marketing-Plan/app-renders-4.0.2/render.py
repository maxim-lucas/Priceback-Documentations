import sys, asyncio, pathlib
from playwright.async_api import async_playwright
NOW = {"toclaim": "2026-11-16T09:10:00-05:00", "lock": "2026-11-16T09:08:00-05:00", "toclaim_bb": "2026-11-21T12:00:00-05:00", "lock_bb": "2026-11-18T15:36:00-05:00", "toclaim_jump": "2026-11-27T09:10:00-05:00", "lock_jump": "2026-11-27T09:05:00-05:00"}
OUT = pathlib.Path(__file__).parent / "out"
async def main(screens, langs, scale=3):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--allow-file-access-from-files"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=scale)
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        for s in screens:
            for l in langs:
                await pg.goto(f"file://{OUT}/index.html?screen={s}&lang={l}" + (f"&now={NOW[s]}" if s in NOW else ""))
                await pg.wait_for_selector("body[data-ready='1']", timeout=15000, state='attached')
                dest = OUT / "png" / l / f"{s}.png"; dest.parent.mkdir(parents=True, exist_ok=True)
                await pg.screenshot(path=str(dest), clip={"x": 0, "y": 0, "width": 390, "height": 844})
                print("ok", dest)
        if errs: print("ERRORS:", *sorted(set(errs))[:15], sep="\n  ")
        await b.close()
asyncio.run(main(sys.argv[1].split(","), sys.argv[2].split(",") if len(sys.argv) > 2 else ["en"]))
