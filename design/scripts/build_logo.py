"""Generates every logo SVG in design/brand/logo from one geometry definition.
Run: python3 design/scripts/build_logo.py   (from the repo root)"""
import pathlib
root = pathlib.Path(__file__).resolve().parent
out = root.parent / "brand" / "logo"
WM = (root / "wordmark-path.txt").read_text().strip()   # 'vectant', Inter SemiBold, -2% tracking, outlined
ACCENT, ACCENT_DK, INK, PAPER = "#0c56bc", "#66a7ff", "#0b0f14", "#f8fafe"
BRAND = "#034297"   # deep cobalt: app icon and card face

# Symbol "Magnitude": three parallel vectors of growing length on a shared baseline.
# Each bar is a parallelogram: 5 wide, leaning 0.4 units right per unit of height, 2.5 apart.
BARS = [(2, 8), (9.5, 15), (17, 22)]          # (x of bottom-left corner, height)
BASE, BAR_W, LEAN = 27, 5, 0.4
def _bar(x, h):
    f = lambda v: ("%.2f" % v).rstrip("0").rstrip(".")
    return f"M{f(x)} {BASE}h{BAR_W}l{f(h*LEAN)} {f(-h)}h{-BAR_W}z"
SYM_D = "".join(_bar(x, h) for x, h in BARS)
SYM = '<path d="' + SYM_D + '" fill="{c}"/>'
def svg(vb, body, title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n'
def symbol(c, w=None): return SYM.format(c=c)
def wordmark(c, x=0, base=0, s=1): return f'<path transform="translate({x} {base}) scale({s})" fill="{c}" d="{WM}"/>'
S = 14/1118  # wordmark scale so x-height = 14 units next to a 32-unit symbol
def lockup(sym_c, text_c): return symbol(sym_c) + wordmark(text_c, 40, 23.5, S)
W = round(40 + 7235.24*S + 1, 1)

files = {
 "symbol.svg": svg("0 0 32 32", symbol("currentColor"), "Vectant"),
 "symbol-accent.svg": svg("0 0 32 32", symbol(ACCENT), "Vectant"),
 "symbol-on-dark.svg": svg("0 0 32 32", symbol(ACCENT_DK), "Vectant"),
 "wordmark.svg": svg("-40 -1560 7315 1640", wordmark("currentColor"), "Vectant"),
 "lockup.svg": svg(f"0 0 {W} 32", lockup("currentColor", "currentColor"), "Vectant"),
 "lockup-light.svg": svg(f"0 0 {W} 32", lockup(ACCENT, INK), "Vectant"),
 "lockup-dark.svg": svg(f"0 0 {W} 32", lockup(ACCENT_DK, PAPER), "Vectant"),
 # App icon: 1024 canvas, symbol kept inside the central 62% safe area.
 "app-icon.svg": svg("0 0 1024 1024", f'<rect width="1024" height="1024" rx="228" fill="{BRAND}"/><g transform="translate(192 200) scale(20)">{symbol("#fff", 5)}</g>', "Vectant app icon"),
 "app-icon-dark.svg": svg("0 0 1024 1024", f'<rect width="1024" height="1024" rx="228" fill="{INK}"/><g transform="translate(192 200) scale(20)">{symbol(ACCENT_DK, 5)}</g>', "Vectant app icon"),
 # Favicon: symbol enlarged inside the square so the three bars stay apart at 16 px.
 "favicon.svg": svg("0 0 32 32", f'<rect width="32" height="32" rx="7" fill="{BRAND}"/><g transform="translate(3.9 3.6) scale(0.76)">{symbol("#fff")}</g>', "Vectant"),
}
for n, s in files.items(): (out / n).write_text(s)
print("wrote", len(files), "files; lockup width", W)
(root / "symbol-path.txt").write_text(SYM_D)
