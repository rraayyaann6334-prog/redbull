import os
import math
import random
from PIL import Image, ImageDraw, ImageFont

OUT_CANS = os.path.join(os.getcwd(), "public/textures/cans")
OUT_MAPS = os.path.join(os.getcwd(), "public/textures")
os.makedirs(OUT_CANS, exist_ok=True)
os.makedirs(OUT_MAPS, exist_ok=True)

W, H = 2048, 1024
SS = 2  # 2x supersampling for crisp anti-aliasing

def load_font(paths, size, index=0):
    for p in paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size, index=index)
            except Exception:
                try:
                    return ImageFont.truetype(p, size)
                except Exception:
                    pass
    return ImageFont.load_default()

FONT_COND = [
    "/System/Library/Fonts/Avenir Next Condensed.ttc",
    "/System/Library/Fonts/HelveticaNeue.ttc",
]
FONT_SANS = [
    "/System/Library/Fonts/HelveticaNeue.ttc",
    "/System/Library/Fonts/LucidaGrande.ttc",
]
FONT_MONO = ["/System/Library/Fonts/Menlo.ttc"]

f_rb_horiz = load_font(FONT_COND, 106 * SS, index=8)
f_rb_vert = load_font(FONT_COND, 86 * SS, index=8)
f_ed_the = load_font(FONT_SANS, 28 * SS, index=1)
f_ed_big = load_font(FONT_COND, 118 * SS, index=8)
f_ed_word = load_font(FONT_SANS, 34 * SS, index=0)
f_quad_sub = load_font(FONT_SANS, 36 * SS, index=1)
f_flavor = load_font(FONT_SANS, 30 * SS, index=1)
f_energy = load_font(FONT_SANS, 25 * SS, index=1)
f_vital = load_font(FONT_SANS, 24 * SS, index=0)
f_vol = load_font(FONT_MONO, 22 * SS, index=0)


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def draw_brushed_metal_noise(base_img, intensity=9):
    rng = random.Random(42)
    strip = Image.new("RGB", (W, 1))
    px = strip.load()
    for x in range(W):
        delta = int(rng.gauss(0, intensity))
        v = max(0, min(255, 128 + delta))
        px[x, 0] = (v, v, v)
    brushed = strip.resize((W, H), Image.Resampling.NEAREST)
    return Image.blend(base_img, brushed, 0.08)


def draw_charging_bulls_twin(draw, cx, cy, scale=1.0, sun_color="#FACC15", bull_color="#E31837", rim_color="#FFFFFF"):
    hx = 1.30  # compensate 2:1 texture wrap around 250ml cylinder
    sr = int(88 * scale)
    c1 = hex_rgb(sun_color)
    c2 = (min(255, c1[0] + 28), min(255, c1[1] + 24), min(255, c1[2] + 65))
    for step in range(18, 0, -1):
        frac = step / 18.0
        ry = int(sr * frac)
        rx = int(sr * hx * frac)
        col = tuple(int(c1[i] * frac + c2[i] * (1 - frac)) for i in range(3))
        draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)

    def bull_poly(side=1):
        pts = [
            (-14, -4), (-26, -15), (-48, -22), (-76, -17), (-104, -22),
            (-126, -14), (-148, -32), (-136, -16), (-122, -4), (-146, 30),
            (-130, 34), (-104, 14), (-92, 44), (-78, 44), (-74, 18),
            (-48, 16), (-36, 42), (-20, 40), (-24, 18), (-12, 8), (-6, 0),
        ]
        horns = [(-16, -6), (-2, -26), (-24, -15)]
        out = [(cx + side * x * scale * hx, cy + y * scale) for (x, y) in pts]
        h_out = [(cx + side * x * scale * hx, cy + y * scale) for (x, y) in horns]
        return out, h_out

    for side in (-1, 1):
        body, horn = bull_poly(side)
        shadow = [(px + side * 2, py + 2) for (px, py) in body]
        draw.polygon(shadow, fill=hex_rgb(rim_color))
        draw.polygon(body, fill=hex_rgb(bull_color))
        draw.polygon(horn, fill=hex_rgb(bull_color))


def draw_shoulder_bull_silhouette(draw, cx, cy, scale=1.0, fill_hex="#E2E8F0"):
    # Large iconic metallic charging bull sweeping across the upper shoulder of Editions cans
    hx = 1.30
    pts = [
        (110, 48), (78, 16), (42, 4), (-12, 12), (-58, -6), (-118, 6),
        (-154, -16), (-132, 12), (-142, 34), (-102, 42), (-74, 86), (-50, 88),
        (-42, 46), (-6, 42), (18, 86), (46, 86), (40, 48), (68, 46),
        (92, 68), (112, 62), (96, 36), (128, 18), (94, 24),
    ]
    poly = [(cx + x * scale * hx, cy + y * scale) for (x, y) in pts]
    draw.polygon(poly, fill=hex_rgb(fill_hex))


def draw_rotated_text(img, xy, text, font, fill_rgb, angle=90):
    tmp = Image.new("RGBA", (900 * SS, 260 * SS), (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    td.text((20 * SS, 30 * SS), text, font=font, fill=fill_rgb + (255,))
    bbox = tmp.getbbox()
    if bbox:
        cropped = tmp.crop(bbox)
        rot = cropped.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
        img.paste(rot, xy, rot)


def draw_outlined_text(draw, cx, y, text, font, stroke_rgb, stroke_w=4):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    x = cx - tw // 2
    # Crisp hollow outlined lettering matching real Red Bull Editions cans
    for ox in range(-stroke_w, stroke_w + 1):
        for oy in range(-stroke_w, stroke_w + 1):
            if ox * ox + oy * oy <= stroke_w * stroke_w:
                draw.text((x + ox, y + oy), text, font=font, fill=stroke_rgb)
    # Re-stamp inner center with underlying background sampled by transparent mask?
    # Better: draw onto temp RGBA, erase inner glyph fill via inner smaller pass?
    # Actually Pillow >= 10 supports stroke_width & fill directly!


def draw_hollow_edition_word(img, cx, y, text, font, stroke_rgb, stroke_w=3 * SS):
    # Render crisp hollow outline using Pillow stroke_width + transparent fill!
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    bbox = od.textbbox((0, 0), text, font=font, stroke_width=stroke_w)
    tw = bbox[2] - bbox[0]
    od.text(
        (cx - tw // 2, y),
        text,
        font=font,
        fill=(0, 0, 0, 0),
        stroke_width=stroke_w,
        stroke_fill=stroke_rgb + (255,),
    )
    img.paste(overlay, (0, 0), overlay)


def draw_spaced_text(draw, cx, y, text, font, fill_rgb, tracking=14 * SS):
    chars = list(text)
    widths = [draw.textbbox((0, 0), ch, font=font)[2] for ch in chars]
    total_w = sum(widths) + tracking * max(0, len(chars) - 1)
    x = cx - total_w // 2
    for ch, w in zip(chars, widths):
        draw.text((x, y), ch, font=font, fill=fill_rgb)
        x += w + tracking


SKUS = [
    # 11 PHOTOGRAPHED COLLECTION CANS + 3 VERIFIED FAMILY EXTENSIONS
    {
        "id": "original",
        "layout": "quadrant",
        "c_silver": "#D6DCE3",
        "c_color": "#0A2E8E",
        "c_band": "#082470",
        "sub_text": "ENERGY DRINK",
        "sub_color": "#E31837",
        "top_tag": "",
        "bottom_note": "With Taurine · Vitalizes body and mind.®",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "sugarfree",
        "layout": "quadrant",
        "c_silver": "#DDE4EC",
        "c_color": "#009AD9",
        "c_band": "#007BB5",
        "sub_text": "SUGARFREE",
        "sub_color": "#1E293B",
        "top_tag": "",
        "bottom_note": "With Taurine · Vitalizes body and mind.®",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "zero",
        "layout": "quadrant",
        "c_silver": "#C2C9D2",
        "c_color": "#262E3A",
        "c_band": "#171C24",
        "sub_text": "ZERO",
        "sub_color": "#E31837",
        "top_tag": "ZERO CALORIES · ZERO SUGARS",
        "bottom_note": "With Taurine · Vitalizes body and mind.®",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "summer-juneberry",
        "layout": "edition",
        "c_main": "#0A69D6",
        "c_dark": "#064999",
        "bull_silver": "#DCE4EE",
        "ed_word": "SUMMER",
        "flavor": "Juneberry",
        "rb_color": "#FFFFFF",
        "ink": "#FFFFFF",
        "accent_pill": "#053B7D",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "green-dragonfruit",
        "layout": "edition",
        "c_main": "#15B84B",
        "c_dark": "#0D8334",
        "bull_silver": "#DCE4EE",
        "ed_word": "GREEN",
        "flavor": "Dragon Fruit",
        "rb_color": "#FFFFFF",
        "ink": "#FFFFFF",
        "accent_pill": "#096828",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "peach-nectarine",
        "layout": "edition",
        "c_main": "#9E0B22",
        "c_dark": "#6B0616",
        "bull_silver": "#DCE4EE",
        "ed_word": "PEACH",
        "flavor": "Peach-Nectarine",
        "rb_color": "#FFFFFF",
        "ink": "#FFFFFF",
        "accent_pill": "#590512",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "yellow-tropical",
        "layout": "edition",
        "c_main": "#F4C400",
        "c_dark": "#CA9B00",
        "bull_silver": "#E2E8F0",
        "ed_word": "YELLOW",
        "flavor": "Tropical",
        "rb_color": "#1E293B",
        "ink": "#1E293B",
        "accent_pill": "#D9A800",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "amber-strawberry-apricot",
        "layout": "edition",
        "c_main": "#F2730B",
        "c_dark": "#C25504",
        "bull_silver": "#DCE4EE",
        "ed_word": "AMBER",
        "flavor": "Strawberry-Apricot",
        "rb_color": "#FFFFFF",
        "ink": "#FFFFFF",
        "accent_pill": "#A14503",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "white-coconut",
        "layout": "edition",
        "c_main": "#EFF2F6",
        "c_dark": "#D2DAE4",
        "bull_silver": "#8E99A8",
        "ed_word": "WHITE",
        "flavor": "Coconut Berry",
        "rb_color": "#E31837",
        "ink": "#1E293B",
        "accent_pill": "#1D4ED8",
        "pill_text": "#FFFFFF",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "red-watermelon",
        "layout": "edition",
        "c_main": "#DC241B",
        "c_dark": "#A3160F",
        "bull_silver": "#DCE4EE",
        "ed_word": "RED",
        "flavor": "Watermelon",
        "rb_color": "#FFFFFF",
        "ink": "#FFFFFF",
        "accent_pill": "#8A120C",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "blue-blueberry",
        "layout": "edition",
        "c_main": "#18248C",
        "c_dark": "#0F175E",
        "bull_silver": "#DCE4EE",
        "ed_word": "BLUE",
        "flavor": "Blueberry",
        "rb_color": "#FFFFFF",
        "ink": "#FFFFFF",
        "accent_pill": "#0C124B",
        "size_label": "250 mL (8.4 FL OZ)",
    },
    {
        "id": "purple-acai",
        "layout": "edition",
        "c_main": "#6D28D9",
        "c_dark": "#4C1D95",
        "bull_silver": "#DCE4EE",
        "ed_word": "PURPLE",
        "flavor": "Açaí",
        "rb_color": "#FFFFFF",
        "ink": "#FFFFFF",
        "accent_pill": "#3B0764",
        "size_label": "250 mL",
    },
    {
        "id": "organics-cola",
        "layout": "organics",
        "c_main": "#E8DFC9",
        "c_dark": "#C2B295",
        "flavor": "Simply Cola",
        "size_label": "250 mL",
    },
    {
        "id": "energy-shot",
        "layout": "edition",
        "c_main": "#0A2E8E",
        "c_dark": "#051952",
        "bull_silver": "#DCE4EE",
        "ed_word": "SHOT",
        "flavor": "Energy Shot",
        "rb_color": "#FFFFFF",
        "ink": "#FFFFFF",
        "accent_pill": "#E31837",
        "size_label": "60 mL (2 FL OZ)",
    },
]


def render_can(sku):
    SW, SH = W * SS, H * SS
    img = Image.new("RGB", (SW, SH), (20, 20, 24))
    draw = ImageDraw.Draw(img)
    cx = SW // 2

    if sku["layout"] == "quadrant":
        cs = hex_rgb(sku["c_silver"])
        cc = hex_rgb(sku["c_color"])
        cb = hex_rgb(sku["c_band"])
        mid_y = SH // 2
        tilt = 95 * SS
        draw.rectangle([0, 0, SW, SH], fill=cc)
        # Upper-left & Lower-right brushed silver quadrants wrapping cleanly 360 deg
        draw.polygon([(0, 0), (SW // 2 + 125 * SS, 0), (SW // 2 - 125 * SS, mid_y + tilt), (0, mid_y - tilt)], fill=cs)
        draw.polygon([(SW // 2 - 35 * SS, mid_y + tilt), (SW, mid_y - tilt), (SW, SH), (SW // 2 - 220 * SS, SH)], fill=cs)
        # Crisp metallic divider seams
        draw.line([(0, mid_y - tilt), (SW // 2 - 125 * SS, mid_y + tilt)], fill=(244, 248, 255), width=4 * SS)
        draw.line([(SW // 2 - 35 * SS, mid_y + tilt), (SW, mid_y - tilt)], fill=(244, 248, 255), width=4 * SS)
        draw.line([(SW // 2 + 125 * SS, 0), (SW // 2 - 125 * SS, mid_y + tilt)], fill=(244, 248, 255), width=4 * SS)
        draw.line([(SW // 2 - 35 * SS, mid_y + tilt), (SW // 2 - 220 * SS, SH)], fill=(244, 248, 255), width=4 * SS)

        # Optional Zero top band
        if sku["top_tag"]:
            draw.rectangle([0, 24 * SS, SW, 76 * SS], fill=cb)
            draw_spaced_text(draw, cx, 36 * SS, sku["top_tag"], f_vol, (235, 240, 248), tracking=6 * SS)

        # Lower authentic skirt band
        draw.rectangle([0, SH - 94 * SS, SW, SH - 24 * SS], fill=cb)
        draw_spaced_text(draw, cx, SH - 70 * SS, sku["bottom_note"].upper(), f_vol, (240, 244, 250), tracking=3 * SS)

        # Center Front "Red Bull" wordmark + Twin Charging Bulls over Golden Sun
        bbox = draw.textbbox((0, 0), "Red Bull", font=f_rb_horiz)
        tw = bbox[2] - bbox[0]
        draw.text((cx - tw // 2 + 2 * SS, 224 * SS), "Red Bull", font=f_rb_horiz, fill=(10, 14, 24))
        draw.text((cx - tw // 2, 220 * SS), "Red Bull", font=f_rb_horiz, fill=hex_rgb("#E31837"))

        draw_charging_bulls_twin(draw, cx, 438 * SS, scale=1.08 * SS, sun_color="#FACC15", bull_color="#E31837")

        # Clean spaced subtitle directly under bulls (just like photographed cans!)
        draw_spaced_text(draw, cx, 578 * SS, sku["sub_text"], f_quad_sub, hex_rgb(sku["sub_color"]), tracking=12 * SS)

        # Side/Back minimal clean brand echo (NO invented barcode or back nutrition sticker!)
        for side_x in (240 * SS, SW - 240 * SS):
            draw_spaced_text(draw, side_x, 455 * SS, sku["sub_text"], f_flavor, (238, 242, 248), tracking=8 * SS)
            draw_spaced_text(draw, side_x, 515 * SS, sku["size_label"], f_vol, (220, 226, 236), tracking=4 * SS)

    elif sku["layout"] == "edition":
        cm = hex_rgb(sku["c_main"])
        cd = hex_rgb(sku["c_dark"])
        ink = hex_rgb(sku["ink"])
        for y in range(SH):
            t = min(1.0, abs((y / SH) - 0.45) * 1.15)
            col = tuple(int(cm[i] * (1 - t * 0.45) + cd[i] * (t * 0.45)) for i in range(3))
            draw.line([(0, y), (SW, y)], fill=col)

        # Top sweeping metallic charging bull silhouette matching real Editions packaging
        draw_shoulder_bull_silhouette(draw, cx + 10 * SS, 145 * SS, scale=1.18 * SS, fill_hex=sku["bull_silver"])

        # Center stacked: "THE" / Outlined BIG WORD / "EDITION"
        the_b = draw.textbbox((0, 0), "THE", font=f_ed_the)
        draw.text((cx - 125 * SS, 336 * SS), "THE", font=f_ed_the, fill=ink)
        draw_hollow_edition_word(img, cx, 368 * SS, sku["ed_word"], f_ed_big, ink, stroke_w=4 * SS)
        draw = ImageDraw.Draw(img)
        ed_b = draw.textbbox((0, 0), "EDITION", font=f_ed_word)
        draw.text((cx - (ed_b[2] - ed_b[0]) // 2, 524 * SS), "EDITION", font=f_ed_word, fill=ink)

        # Lower-left vertical rotated "Red Bull" running upwards (exact match to uploaded photo)
        draw_rotated_text(img, (cx - 210 * SS, 578 * SS), "Red Bull", f_rb_vert, hex_rgb(sku["rb_color"]), angle=90)
        draw = ImageDraw.Draw(img)

        # Lower-right flavor badge + ENERGY DRINK + Vitalizes body and mind + volume
        rx = cx + 55 * SS
        flav = sku["flavor"]
        fb = draw.textbbox((0, 0), flav, font=f_flavor)
        fw = fb[2] - fb[0]
        pill_fg = hex_rgb(sku.get("pill_text", "#FFFFFF"))
        draw.rounded_rectangle(
            [rx - fw // 2 - 20 * SS, 608 * SS, rx + fw // 2 + 20 * SS, 662 * SS],
            radius=24 * SS,
            fill=hex_rgb(sku["accent_pill"]),
        )
        draw.text((rx - fw // 2, 618 * SS), flav, font=f_flavor, fill=pill_fg)

        eb = draw.textbbox((0, 0), "ENERGY DRINK", font=f_energy)
        draw.text((rx - (eb[2] - eb[0]) // 2, 696 * SS), "ENERGY DRINK", font=f_energy, fill=ink)
        vb = draw.textbbox((0, 0), "Vitalizes body and mind.®", font=f_vital)
        draw.text((rx - (vb[2] - vb[0]) // 2, 742 * SS), "Vitalizes body and mind.®", font=f_vital, fill=ink)
        volb = draw.textbbox((0, 0), sku["size_label"], font=f_vol)
        draw.text((rx - (volb[2] - volb[0]) // 2, 792 * SS), sku["size_label"], font=f_vol, fill=ink)

        # Seamless clean side/back Edition continuation (NO fabricated barcode!)
        for side_x in (240 * SS, SW - 240 * SS):
            draw_spaced_text(draw, side_x, 445 * SS, f"THE {sku['ed_word']} EDITION", f_energy, ink, tracking=5 * SS)
            draw_spaced_text(draw, side_x, 500 * SS, sku["flavor"].upper(), f_vol, ink, tracking=4 * SS)

    else:
        # ORGANICS botanical pinstripe wrap
        cm = hex_rgb(sku["c_main"])
        cd = hex_rgb(sku["c_dark"])
        draw.rectangle([0, 0, SW, SH], fill=cm)
        for x in range(0, SW, 36 * SS):
            draw.rectangle([x, 0, x + 8 * SS, SH], fill=cd)
        draw.rectangle([cx - 290 * SS, 140 * SS, cx + 290 * SS, SH - 140 * SS], fill=cm, outline=hex_rgb("#7C2D12"), width=4 * SS)
        ob = draw.textbbox((0, 0), "ORGANICS", font=f_rb_horiz)
        draw.text((cx - (ob[2] - ob[0]) // 2, 270 * SS), "ORGANICS", font=f_rb_horiz, fill=hex_rgb("#291A11"))
        sb = draw.textbbox((0, 0), "BY RED BULL", font=f_ed_word)
        draw.text((cx - (sb[2] - sb[0]) // 2, 410 * SS), "BY RED BULL", font=f_ed_word, fill=hex_rgb("#E31837"))
        fb = draw.textbbox((0, 0), sku["flavor"].upper(), font=f_flavor)
        draw.text((cx - (fb[2] - fb[0]) // 2, 520 * SS), sku["flavor"].upper(), font=f_flavor, fill=hex_rgb("#291A11"))
        vb = draw.textbbox((0, 0), sku["size_label"], font=f_vol)
        draw.text((cx - (vb[2] - vb[0]) // 2, 640 * SS), sku["size_label"], font=f_vol, fill=hex_rgb("#574132"))

    # Top and bottom aluminum collar trim lines
    draw.rectangle([0, 0, SW, 24 * SS], fill=(224, 230, 238))
    draw.rectangle([0, SH - 24 * SS, SW, SH], fill=(224, 230, 238))

    out = img.resize((W, H), Image.Resampling.LANCZOS)
    out = draw_brushed_metal_noise(out, intensity=9)
    out.save(os.path.join(OUT_CANS, f"{sku['id']}.png"), "PNG", optimize=True)
    print(f"Texture {sku['id']}.png ready")


for sku in SKUS:
    render_can(sku)
