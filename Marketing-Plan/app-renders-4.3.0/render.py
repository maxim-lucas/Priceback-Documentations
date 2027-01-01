"""Draws the app's screens in Chrome: out/png/<lang>/<screen>.png (390x844 points at `--scale`), plus single parts
(a notification, a list row) cut from the same real screens at a higher scale.

    python render.py                      every screen and part, English and French
    python render.py toclaim,list en      some of them

Needs: pip install playwright, Google Chrome installed. Nothing is read from the network: the product drawings are
served from art/, every other request is refused."""
import asyncio
import json
import pathlib
import sys

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "out"
SCREENS = ["home", "toclaim", "list", "sale", "prices", "hidden", "detail", "howto", "bestbuy", "purchases", "receipts", "saved"]
# part name: (screen, selector, padding). One real card or row, cut at PART_SCALE for the "pop-out" of a store picture;
# out/png/<lang>/parts.json keeps where it sits on its screen (points). `padding` is the card's own, for a bare row.
PARTS = {
    "push": ("push", "[data-testid=push]", 0),
    "list-total": ("list", "[data-testid=sl-summary]", 0),
    "price-row": ("prices", "[data-testid=wp-row-7712291]", 0),
    "hidden-row": ("hidden", "[data-testid=wp-row-7711302]", 0),
    "deal-row": ("sale", "[data-testid=deal-row-7710431]", 11),
    "claim-steps": ("howto", "[data-testid=how-to-claim]", 0),
    "bestbuy-claims": ("bestbuy", "[data-testid=store-waiting]", 0),
    "saved-hero": ("saved", "[data-testid=home-hero]", 0),
}
PART_SCALE = 6


async def open_screen(ctx, screen, lang, errors):
    page = await ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"{screen}/{lang}: {e}"))

    async def serve(route):
        url = route.request.url
        if url.startswith("file://") or url.startswith("data:"):
            return await route.continue_()
        if url.startswith("https://demo.invalid/art/"):
            return await route.fulfill(path=str(HERE / "art" / url.rsplit("/", 1)[1]), content_type="image/svg+xml")
        if url.endswith("/generate_204") or url.endswith("/health"):  # Home's own "am I online" checks
            return await route.fulfill(status=200, body="{}", headers={"access-control-allow-origin": "*"})
        return await route.abort()

    await page.route("**/*", serve)
    base = {"hidden": "prices", "howto": "detail", "saved": "home"}.get(screen, screen)
    await page.goto(f"{(OUT / 'index.html').as_uri()}?screen={base}&lang={lang}")
    await page.wait_for_selector("body[data-ready='1']", timeout=20000, state="attached")
    if screen == "hidden":  # Pricing type: Clearance (.97), picked as a shopper picks it
        await page.click("[data-testid=wp-saleType-pill]")
        await page.click("[data-testid=wp-saleType-clearance]")
        await page.wait_for_timeout(700)
        await page.click("[data-testid=wp-show]")
        await page.wait_for_timeout(1200)
    if screen == "saved":  # the hero's second page: everything found and claimed
        await page.locator("[data-testid=hero-dot]").click()
        await page.wait_for_timeout(900)
    if screen == "bestbuy":  # "Tools" opened with a tap
        await page.locator("[data-testid=store-tools] >> text=/Tools|Outils/").first.click()
        await page.wait_for_timeout(600)
    if screen == "howto":
        await page.locator("[data-testid=how-to-claim]").scroll_into_view_if_needed()
        await page.wait_for_timeout(300)
    return page


async def main(names, langs, scale):
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome", args=["--allow-file-access-from-files"])
        for lang in langs:
            dest = OUT / "png" / lang
            dest.mkdir(parents=True, exist_ok=True)
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=scale, timezone_id="America/Toronto", locale="fr-CA" if lang == "fr" else "en-CA")
            for s in [n for n in names if n in SCREENS]:
                page = await open_screen(ctx, s, lang, errors)
                await page.screenshot(path=str(dest / f"{s}.png"), clip={"x": 0, "y": 0, "width": 390, "height": 844})
                await page.close()
                print("ok", lang, s)
            await ctx.close()
            big = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=PART_SCALE, timezone_id="America/Toronto", locale="fr-CA" if lang == "fr" else "en-CA")
            where_file = dest / "parts.json"
            where = json.loads(where_file.read_text(encoding="utf-8")) if where_file.exists() else {}
            for n in [n for n in names if n in PARTS]:
                s, sel, pad = PARTS[n]
                page = await open_screen(big, s, lang, errors)
                box = await page.locator(sel).first.bounding_box()
                clip = {"x": box["x"] - pad, "y": box["y"] - pad, "width": box["width"] + 2 * pad, "height": box["height"] + 2 * pad}
                await page.screenshot(path=str(dest / f"part-{n}.png"), clip=clip, omit_background=True)
                where[n] = {"screen": s, **{k: round(v, 2) for k, v in clip.items()}}
                await page.close()
                print("ok", lang, "part", n)
            where_file.write_text(json.dumps(where, indent=1), encoding="utf-8", newline="\n")
            await big.close()
        await b.close()
    if errors:
        print("ERRORS:", *sorted(set(errors))[:15], sep="\n  ")
        sys.exit(1)


args = sys.argv[1:]
asyncio.run(main(args[0].split(",") if args else SCREENS + list(PARTS), args[1].split(",") if len(args) > 1 else ["en", "fr"], 4))
