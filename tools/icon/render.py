"""Favicon: monogram 1c, embossed, on Wine. Draws src/app/icon.png, apple-icon.png, favicon.ico. Needs playwright and pillow."""
import io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).parents[2]
mark = (pathlib.Path(__file__).parent / "monogram.svg").read_text()
d = mark.split(' d="')[1].split('"')[0]; box = [float(v) for v in mark.split('viewBox="')[1].split('"')[0].split()]
def svg(px, radius, emboss, fill=.74):
    s = 512 * fill / box[2]; x = 256 - (box[0] + box[2] / 2) * s; y = 256 - (box[1] + box[3] / 2) * s
    f = '''<filter id="e" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feOffset in="b" dx="5" dy="7" result="s"/><feOffset in="b" dx="-4" dy="-5" result="h"/>
      <feFlood flood-color="#2a0d13" flood-opacity=".75"/><feComposite in2="s" operator="in" result="sh"/><feFlood flood-color="#c98b92" flood-opacity=".28"/><feComposite in2="h" operator="in" result="hi"/><feMerge><feMergeNode in="hi"/><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .1 0 0 0 0 .04 0 0 0 0 .05 .9 0 0 0 -.38"/></filter>'''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="0 0 512 512"><defs>{f}<clipPath id="r"><rect width="512" height="512" rx="{radius}"/></clipPath></defs><g clip-path="url(#r)">
      <rect width="512" height="512" fill="#762F3B"/><g {'filter="url(#e)"' if emboss else ''}><path transform="translate({x} {y}) scale({s})" d="{d}" fill="#E9E3D5" {'' if emboss else f'stroke="#E9E3D5" stroke-width="{14/s}"'}/></g>{'<rect width="512" height="512" filter="url(#g)" opacity=".5"/>' if emboss else ''}</g></svg>'''
with sync_playwright() as p:
    b = p.chromium.launch()
    def shot(px, *a):
        g = b.new_page(viewport={"width": px, "height": px}); g.set_content(f"<style>body{{margin:0}}svg{{display:block}}</style>{svg(px, *a)}")
        im = Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert("RGBA"); g.close(); return im
    shot(512, 96, True).save(root / "src/app/icon.png"); shot(180, 0, True).save(root / "src/app/apple-icon.png")
    # At tab size the relief would only blur the letters, so they are drawn a little heavier and flat.
    small = [shot(n, 84, False, .84) for n in (16, 32, 48)]
    small[2].save(root / "src/app/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=small[:2]); small[1].save("/tmp/s/i32.png"); small[0].save("/tmp/s/i16.png")
