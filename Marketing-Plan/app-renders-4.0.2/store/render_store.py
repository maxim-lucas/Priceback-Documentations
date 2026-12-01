import asyncio, pathlib
from playwright.async_api import async_playwright
from PIL import Image
D = pathlib.Path(__file__).parent
NAMES = ["01-price-drop-alerts", "02-claim-at-the-store", "03-scan-receipt", "04-warehouse-deals", "05-warehouse-prices", "06-best-buy", "07-all-your-stores", "02b-claim-at-the-store-costco-only"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--allow-file-access-from-files"])
        pg = await b.new_page(viewport={"width": 1320, "height": 2868}, device_scale_factor=1)
        for lang in ["en", "fr"]:
            for i, name in enumerate(NAMES, 1):
                await pg.goto(f"file://{D}/slides.html?lang={lang}&n={i}")
                await pg.wait_for_selector("body[data-ready='1']", state="attached", timeout=15000)
                a = D / "out" / "app-store" / lang / f"{name}.png"; a.parent.mkdir(parents=True, exist_ok=True)
                await pg.screenshot(path=str(a))
                g = D / "out" / "google-play" / lang / f"{name}.png"; g.parent.mkdir(parents=True, exist_ok=True)
                im = Image.open(a).convert("RGB")
                im.resize((1080, round(2868 * 1080 / 1320)), Image.LANCZOS).crop((0, 0, 1080, 2340)).save(g)
        await b.close()
asyncio.run(main())
