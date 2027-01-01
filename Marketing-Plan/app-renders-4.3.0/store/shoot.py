"""Draws the store pictures from slides.html, at the exact size each store asks for.

    python store/shoot.py                 everything, English and French
    python store/shoot.py apple-1,search en

Files: store/<apple|play|play-tablet>/<lang>/NN-name.png, plus apple/<lang>/header.png and search-results.png and
play/<lang>/feature-graphic.png. Apple refuses transparency, so every file is flattened to RGB."""
import asyncio
import io
import pathlib
import sys

from PIL import Image
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
NAMES = {1: "price-drop", 2: "shopping-list", 3: "warehouse-prices", 4: "hidden-savings", 5: "deals", 6: "scan", 7: "claim", 8: "best-buy", 9: "savings", 10: "everything"}
APPLE = list(range(1, 11))
PLAY = [1, 2, 3, 4, 5, 6, 8, 10]  # Google Play shows eight at most
JOBS = {f"apple-{n}": ("apple", f"{i:02d}-{NAMES[n]}.png", 1320, 2868) for i, n in enumerate(APPLE, 1)}
JOBS |= {f"play-{n}": ("play", f"{i:02d}-{NAMES[n]}.png", 1080, 1920) for i, n in enumerate(PLAY, 1)}
JOBS |= {"header": ("apple", "header.png", 3840, 1646), "search": ("apple", "search-results.png", 3840, 2560), "feature": ("play", "feature-graphic.png", 1024, 500)}


async def main(names, langs):
    bad = []
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome", args=["--allow-file-access-from-files"])
        for lang in langs:
            for name in names:
                folder, file, w, h = JOBS[name]
                page = await b.new_page(viewport={"width": w, "height": h})
                page.on("pageerror", lambda e, n=name: bad.append(f"{n}/{lang}: {e}"))
                await page.goto(f"{(HERE / 'slides.html').as_uri()}?shot={name}&lang={lang}")
                await page.wait_for_selector("body[data-ready='1']", timeout=30000, state="attached")
                broken = await page.evaluate("document.body.dataset.broken || ''")
                if broken:
                    bad.append(f"{name}/{lang}: missing picture {broken}")
                im = Image.open(io.BytesIO(await page.screenshot())).convert("RGB")
                assert im.size == (w, h), (name, im.size)
                out = HERE / folder / lang / file
                out.parent.mkdir(parents=True, exist_ok=True)
                im.save(out, optimize=True)
                await page.close()
                print("ok", lang, folder, file, f"{out.stat().st_size // 1024} KB")
        await b.close()
    if bad:
        print("PROBLEMS:", *bad, sep="\n  ")
        sys.exit(1)


a = sys.argv[1:]
asyncio.run(main(a[0].split(",") if a and a[0] != "all" else list(JOBS), a[1].split(",") if len(a) > 1 else ["en", "fr"]))
