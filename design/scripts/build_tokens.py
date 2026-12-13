"""Single source of truth for Vectant design tokens.
Writes tokens/tokens.json, tokens/tokens.css and tokens/tailwind.preset.js.
Run: python3 design/scripts/build_tokens.py   (needs: pip install coloraide, only for the contrast report)"""
import json, pathlib, itertools
root = pathlib.Path(__file__).resolve().parent
out = root.parent / "tokens"
P = {k: {int(s): v for s, v in sc.items()} for k, sc in json.load(open(root / "scales.json")).items()}
a, n, g, r, w, i = (P[k] for k in ("accent", "neutral", "green", "red", "amber", "cyan"))

def sem(s, light=True):
    return ({"fg": s[700], "solid": s[600], "subtle": s[50], "border": s[200]} if light
            else {"fg": s[300], "solid": s[400], "subtle": s[950], "border": s[800]})

chart_light = ["#0c56bc", "#c26e12", "#1b1f2a", "#00a08f", "#a3267a", "#6e3a1c", "#8a8fa0", "#3f6b1f"]
chart_dark  = ["#66a7ff", "#d9771f", "#e6e9f5", "#2f86a8", "#ffb0dc", "#c8482f", "#737886", "#c9a400"]

def theme(light):
    t = {
     "background": n[50] if light else n[950],
     "surface": "#ffffff" if light else n[900],
     "surface-raised": "#ffffff" if light else "#1e2129",
     "surface-sunken": n[100] if light else "#07090e",
     "overlay": "rgb(11 14 21 / 0.48)" if light else "rgb(0 0 0 / 0.64)",
     "border": n[200] if light else n[800],
     "border-strong": n[500],            # input outlines, 3:1 against surface in both themes
     "text": n[900] if light else n[50],
     "text-muted": n[600] if light else n[400],
     "text-disabled": n[400] if light else n[600],
     "accent": a[700] if light else a[400],
     "accent-hover": a[800] if light else a[300],
     "accent-active": a[900] if light else a[200],
     "accent-foreground": "#ffffff" if light else n[950],
     "accent-subtle": a[50] if light else "#0a1c3d",
     "accent-border": a[200] if light else a[800],
     "accent-text": a[700] if light else a[300],
     # brand surfaces: the deep cobalt of the card face, app icon and sign-in panel. Same in both themes.
     "brand": a[800], "brand-deep": a[950], "brand-foreground": "#ffffff", "brand-muted": a[200],
     "sidebar": a[800] if light else a[950],   # desktop navigation rail; text on it uses brand-foreground / brand-muted
     "focus-ring": a[500] if light else a[300],
    }
    for name, s in (("positive", g), ("negative", r), ("warning", w), ("info", i)):
        v = sem(s, light)
        t[name] = v["fg"]; t[f"{name}-solid"] = v["solid"]; t[f"{name}-subtle"] = v["subtle"]; t[f"{name}-border"] = v["border"]
    t["negative-foreground"] = "#ffffff" if light else n[950]
    for k, c in enumerate(chart_light if light else chart_dark, 1): t[f"chart-{k}"] = c
    return t

SANS = '"Inter Variable", "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif'
MONO = '"Geist Mono", "JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace'
# style: [size px, line-height px, weight, letter-spacing em, zh line-height px]
TYPE = {
 "display":       [40, 48, 600, -0.022, 52],
 "h1":            [28, 36, 600, -0.018, 40],
 "h2":            [22, 28, 600, -0.014, 32],
 "h3":            [17, 24, 600, -0.008, 26],
 "body":          [15, 22, 400, -0.003, 24],
 "body-strong":   [15, 22, 550, -0.003, 24],
 "body-small":    [13, 18, 400, 0, 20],
 "caption":       [12, 16, 500, 0.005, 18],
 "numeric-xl":    [48, 56, 550, -0.03, 56],
 "numeric-lg":    [32, 40, 550, -0.024, 40],
 "numeric-md":    [20, 28, 550, -0.012, 28],
 "mono":          [13, 18, 450, 0, 18],
}
SPACE = {str(k).replace(".", "_"): f"{int(k*4)}px" for k in (0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24)}
RADIUS = {"xs": "4px", "sm": "6px", "md": "8px", "lg": "12px", "xl": "16px", "2xl": "24px", "full": "9999px"}
SHADOW = {
 "light": {"xs": "0 1px 2px rgb(11 14 21 / 0.05)",
           "sm": "0 1px 2px rgb(11 14 21 / 0.06), 0 2px 6px rgb(11 14 21 / 0.04)",
           "md": "0 2px 4px rgb(11 14 21 / 0.05), 0 8px 24px rgb(11 14 21 / 0.08)",
           "lg": "0 4px 8px rgb(11 14 21 / 0.06), 0 20px 48px rgb(11 14 21 / 0.14)"},
 "dark":  {"xs": "0 1px 2px rgb(0 0 0 / 0.4)", "sm": "0 1px 2px rgb(0 0 0 / 0.5), 0 2px 6px rgb(0 0 0 / 0.3)",
           "md": "0 2px 4px rgb(0 0 0 / 0.4), 0 8px 24px rgb(0 0 0 / 0.5)",
           "lg": "0 4px 8px rgb(0 0 0 / 0.4), 0 20px 48px rgb(0 0 0 / 0.6)"}}
MOTION = {"duration": {"instant": "80ms", "fast": "150ms", "base": "200ms", "slow": "250ms", "sheet": "320ms"},
          "easing": {"standard": "cubic-bezier(0.2, 0, 0, 1)", "enter": "cubic-bezier(0, 0, 0.2, 1)",
                     "exit": "cubic-bezier(0.4, 0, 1, 1)", "spring-soft": "cubic-bezier(0.3, 1.3, 0.5, 1)"}}
BREAK = {"sm": "640px", "md": "768px", "lg": "1024px", "xl": "1280px"}
LAYOUT = {"content-max": "1200px", "reading-max": "640px", "flow-panel": "520px", "sidebar": "248px",
          "sidebar-collapsed": "64px", "topbar": "56px", "tabbar": "64px", "touch-target": "44px"}
Z = {"base": 0, "sticky": 100, "dropdown": 200, "overlay": 300, "modal": 400, "toast": 500, "tooltip": 600}

tokens = {"$meta": {"name": "Vectant", "version": "0.2.0", "note": "Generated by design/scripts/build_tokens.py. Do not edit by hand."},
  "palette": {k: {str(s): v for s, v in sc.items()} for k, sc in P.items()},
  "color": {"light": theme(True), "dark": theme(False)},
  "font": {"sans": SANS, "mono": MONO, "features": {"default": '"cv11", "ss03"', "numeric": '"tnum", "cv11", "zero" 0'}},
  "type": {k: {"size": f"{v[0]}px", "lineHeight": f"{v[1]}px", "weight": v[2], "letterSpacing": f"{v[3]}em",
               "lineHeightZh": f"{v[4]}px", "letterSpacingZh": "0em"} for k, v in TYPE.items()},
  "space": SPACE, "radius": RADIUS, "shadow": SHADOW, "motion": MOTION, "breakpoint": BREAK, "layout": LAYOUT, "zIndex": Z,
  "icon": {"set": "lucide", "strokeWidth": 1.5, "size": {"sm": "16px", "md": "20px", "lg": "24px"}}}
(out / "tokens.json").write_text(json.dumps(tokens, indent=2) + "\n")

# ---- CSS ----
def block(d, pre): return "".join(f"  --{pre}{k}: {v};\n" for k, v in d.items())
css = "/* Vectant design tokens v0.2.0. Generated by design/scripts/build_tokens.py. Do not edit by hand.\n   Theme: light by default, dark when <html data-theme=\"dark\">, or by OS preference when data-theme is absent. */\n\n:root {\n  color-scheme: light;\n  /* palette (reference only; components use the semantic tokens below) */\n"
for k, sc in P.items(): css += "".join(f"  --{k}-{s}: {v};\n" for s, v in sc.items())
css += "\n  /* semantic colour, light */\n" + block(theme(True), "color-") + block(SHADOW["light"], "shadow-")
css += f"\n  /* type */\n  --font-sans: {SANS};\n  --font-mono: {MONO};\n"
for k, v in TYPE.items():
    css += f"  --text-{k}-size: {v[0]}px; --text-{k}-line: {v[1]}px; --text-{k}-weight: {v[2]}; --text-{k}-tracking: {v[3]}em;\n"
css += "\n  /* space, radius, motion, layout */\n" + block(SPACE, "space-") + block(RADIUS, "radius-")
css += block(MOTION["duration"], "duration-") + block(MOTION["easing"], "ease-") + block(LAYOUT, "layout-") + block({k: str(v) for k, v in Z.items()}, "z-")
css += "}\n\n"
dark = "  color-scheme: dark;\n" + block(theme(False), "color-") + block(SHADOW["dark"], "shadow-")
css += f"@media (prefers-color-scheme: dark) {{\n  :root:not([data-theme=\"light\"]) {{\n{dark.replace('  ', '    ')}  }}\n}}\n\n:root[data-theme=\"dark\"] {{\n{dark}}}\n\n"
css += "/* Chinese: taller lines, no negative tracking */\n:root:lang(zh) {\n" + "".join(f"  --text-{k}-line: {v[4]}px; --text-{k}-tracking: 0em;\n" for k, v in TYPE.items()) + "}\n\n"
css += "@media (prefers-reduced-motion: reduce) {\n  :root { --duration-instant: 0ms; --duration-fast: 0ms; --duration-base: 0ms; --duration-slow: 0ms; --duration-sheet: 0ms; }\n}\n"
(out / "tokens.css").write_text(css)

# ---- Tailwind preset ----
colors = {k: f"var(--color-{k})" for k in theme(True)}
tw = {"darkMode": ["class", '[data-theme="dark"]'], "theme": {
  "screens": BREAK, "colors": {"transparent": "transparent", "current": "currentColor", **colors},
  "fontFamily": {"sans": ["var(--font-sans)"], "mono": ["var(--font-mono)"]},
  "fontSize": {k: [f"var(--text-{k}-size)", {"lineHeight": f"var(--text-{k}-line)", "fontWeight": f"var(--text-{k}-weight)", "letterSpacing": f"var(--text-{k}-tracking)"}] for k in TYPE},
  "spacing": {k.replace("_", "."): v for k, v in SPACE.items()}, "borderRadius": {**RADIUS, "none": "0"},
  "boxShadow": {k: f"var(--shadow-{k})" for k in SHADOW["light"]} | {"none": "none"},
  "transitionDuration": {k: f"var(--duration-{k})" for k in MOTION["duration"]},
  "transitionTimingFunction": {k: f"var(--ease-{k})" for k in MOTION["easing"]},
  "zIndex": {k: str(v) for k, v in Z.items()},
  "extend": {"maxWidth": {"content": LAYOUT["content-max"], "reading": LAYOUT["reading-max"], "flow": LAYOUT["flow-panel"]}}}}
(out / "tailwind.preset.js").write_text("// Vectant Tailwind preset (Tailwind v3 syntax). Generated by design/scripts/build_tokens.py. Do not edit by hand.\n// Usage: presets: [require('./design/tokens/tailwind.preset.js')] and import design/tokens/tokens.css once.\nmodule.exports = " + json.dumps(tw, indent=2) + ";\n")

# ---- contrast + colour-blind report ----
try:
    from coloraide import Color
    cr = lambda x, y: Color(x).contrast(Color(y), method="wcag21")
    rows = []
    for name, t in (("light", theme(True)), ("dark", theme(False))):
        pairs = [("text", "background", 4.5), ("text", "surface", 4.5), ("text-muted", "background", 4.5), ("text-muted", "surface", 4.5),
                 ("text-muted", "surface-sunken", 4.5), ("accent-foreground", "accent", 4.5), ("accent-foreground", "accent-hover", 4.5),
                 ("accent-text", "surface", 4.5), ("accent-text", "accent-subtle", 4.5), ("accent", "surface", 3), ("border-strong", "surface", 3),
                 ("focus-ring", "surface", 3), ("negative-foreground", "negative-solid", 4.5),
                 ("brand-foreground", "brand", 4.5), ("brand-muted", "brand", 4.5), ("brand-foreground", "brand-deep", 4.5), ("brand-muted", "brand-deep", 4.5)]
        for s in ("positive", "negative", "warning", "info"):
            pairs += [(s, "surface", 4.5), (s, f"{s}-subtle", 4.5), (s, "background", 4.5), (f"{s}-solid", "surface", 3)]
        pairs += [(f"chart-{k}", "surface", 3) for k in range(1, 9)]
        for fg, bg, need in pairs:
            v = cr(t[fg], t[bg]); rows.append((name, fg, bg, round(v, 2), need, "pass" if v >= need else "FAIL"))
        ch = [t[f"chart-{k}"] for k in range(1, 9)]
        for cvd in ("protan", "deutan", "tritan"):
            sim = [Color(c).filter(cvd) for c in ch]
            worst = min((x.delta_e(y, method="2000"), p, q) for (p, x), (q, y) in itertools.combinations(enumerate(sim, 1), 2))
            print(f"{name} {cvd}: closest chart pair {worst[1]}/{worst[2]} dE2000={worst[0]:.1f}")
    md = "# Contrast report\n\nGenerated by `design/scripts/build_tokens.py`. WCAG 2.x contrast ratios for every token pair the system uses.\n\n| Theme | Foreground | Background | Ratio | Needs | Result |\n|---|---|---|---|---|---|\n"
    md += "".join(f"| {a_} | `{b}` | `{c}` | {d} | {e} | {f} |\n" for a_, b, c, d, e, f in rows)
    (root.parent / "docs" / "contrast-report.md").write_text(md)
    print("fails:", [x for x in rows if x[5] == "FAIL"])
except ImportError:
    print("coloraide not installed; skipped contrast report")
