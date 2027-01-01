"""REVIEWER_NOTES.md -> PriceBack_App_Review_Guide.pdf (reviewer-facing sections only).

    python make_reviewer_guide.py

Needs Node, Python Playwright and Google Chrome. Run it after every change to REVIEWER_NOTES.md: nothing keeps the
two in step. Internal parts (what to paste, the access code, the next build, history) are left out.
"""
import pathlib
import re
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

TOOLS = pathlib.Path(__file__).resolve().parent
HOME = TOOLS.parent
src = (HOME / "REVIEWER_NOTES.md").read_text(encoding="utf-8")


def section(title):
    start = src.index("\n## " + title) + 1
    nxt = re.search(r"\n(?=## )", src[start + 3:])
    return src[start:start + 3 + (nxt.start() if nxt else len(src))].rstrip("\n- ")


parts = [
    "PriceBack helps Canadians get money back from the stores' price-adjustment policies. It is an independent app.",
    section("What the app does"),
    section("Permissions: what, when, why"),
    section("Ads and tracking"),
    section("Answers ready for a question").replace("## Answers ready for a question", "## Good to know"),
    section("Subscriptions and credits"),
    section("Known testing notes"),
    section("Contact"),
]
md = "\n\n---\n\n".join(parts)
# File names, internal links and switch names mean nothing to a reviewer.
md = re.sub(r"\s*\((?:`[^`]+`(?:,\s*)?)+\)", "", md)
md = re.sub(r"\n\*\(2\.8\.18 was refused.*?\)\*\n", "\n", md, flags=re.S)
md = md.replace("the server switch `ADS_ENABLED`, only once", "from our server, only once")
md = re.sub(r" The list lives in `[^`]+`\.", "", md)
md = re.sub(r" \(Guideline 3\.1\.2\(c\) — see\n  App_Store_Rejections\.md, 2\.8\.20\)", "", md)
for word in ("REVIEWER_ACCESS_CODE", "<ACCESS CODE>", "backend/", "src/", "App_Store_Rejections"):
    assert word not in md, word

with tempfile.TemporaryDirectory() as tmp:
    tmp = pathlib.Path(tmp)
    (tmp / "guide.md").write_text(md, encoding="utf-8", newline="\n")
    subprocess.check_call(["node", str(TOOLS / "render-reviewer-guide.js"), str(tmp / "guide.md"), str(tmp / "guide.html")])
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 900, "height": 1200})
        page.goto((tmp / "guide.html").as_uri())
        page.wait_for_timeout(300)
        page.pdf(path=str(HOME / "PriceBack_App_Review_Guide.pdf"), format="Letter", print_background=True,
                 prefer_css_page_size=True)
        page.screenshot(path=str(pathlib.Path(tempfile.gettempdir()) / "reviewer-guide-preview.png"), full_page=True)
        browser.close()
print("PriceBack_App_Review_Guide.pdf written")
