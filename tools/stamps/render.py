"""Draws tools/stamps/scenes.js into public/site/stamps/*.webp. Needs: pip install playwright pillow; playwright install chromium"""
import io, base64, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).parent; root = here.parent.parent; out = root / "public/site/stamps"; out.mkdir(parents=True, exist_ok=True)
fonts = "".join("@font-face{font-family:'DM Serif Display';src:url(data:font/woff2;base64,%s)}" % base64.b64encode((root / f"src/assets/fonts/dm-serif-display-{s}-400-normal.woff2").read_bytes()).decode() for s in ["latin"])
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={"width": 400, "height": 500}, device_scale_factor=1.25)
    g.on("pageerror", lambda e: print("ERR", e))
    g.set_content(f"<style>{fonts}body{{margin:0;background:transparent}}svg{{display:block}}</style><div id=x></div>")
    g.add_script_tag(path=str(here / "scenes.js")); g.evaluate("document.fonts.load('30px \"DM Serif Display\"')")
    names = g.evaluate("STAMP_LIST"); print(len(names))
    for i, s in enumerate(names):
        g.evaluate("i=>document.querySelector('#x').innerHTML=renderStamp(i)", i)
        im = Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert("RGBA")
        im.save(out / f"{s['id']}.webp", quality=70, method=6)
    g.set_viewport_size({"width": 1000, "height": 800})
    for part in ("scene", "bird"):
        g.evaluate("p=>document.querySelector('#x').innerHTML=renderSuccess(p)", part)
        im = Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert("RGBA")
        im.save(root / f"public/site/success-{part}.webp", quality=76, method=6)
