import os
import math
from PIL import Image, ImageDraw, ImageFilter

IN_DIR = os.path.join(os.getcwd(), "public/textures/cans")
OUT_DIR = os.path.join(os.getcwd(), "public/renders")
os.makedirs(OUT_DIR, exist_ok=True)

CW, CH = 460, 760  # crisp studio render output per product


def render_cylindrical_can(tex_path, out_path, is_shot=False):
    tex = Image.open(tex_path).convert("RGBA")
    tw, th = tex.size

    canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    # Can silhouette dimensions
    cx = CW // 2
    if is_shot:
        body_r = 104
        y_top_rim = 165
        y_neck_end = 250
        y_body_bot = 625
        y_base_bot = 655
    else:
        body_r = 108
        y_top_rim = 104
        y_neck_end = 166
        y_body_bot = 608
        y_base_bot = 646

    # 1. Draw subtle brushed aluminum top rim & neck shoulder
    neck_r = int(body_r * 0.855) if not is_shot else 56
    for y in range(y_top_rim, y_neck_end):
        t = (y - y_top_rim) / max(1, (y_neck_end - y_top_rim))
        if is_shot:
            r = int(neck_r + (body_r - neck_r) * (t ** 0.7))
            base_c = (22, 36, 72) if t > 0.35 else (210, 26, 52)
        else:
            r = int(neck_r + (body_r - neck_r) * math.sin(t * math.pi * 0.5))
            base_c = (208, 216, 226)
        for x in range(cx - r, cx + r):
            nx = (x - cx) / max(1, r)
            # Studio cylindrical softbox reflection curve
            spec = math.exp(-((nx + 0.38) ** 2) / 0.045) * 0.55 + math.exp(-((nx - 0.52) ** 2) / 0.025) * 0.4
            shade = 0.52 + 0.48 * math.sqrt(max(0.0, 1.0 - nx * nx))
            col = tuple(min(255, int(base_c[c] * shade + 255 * spec * 0.65)) for c in range(3)) + (255,)
            canvas.putpixel((x, y), col)

    if not is_shot:
        # Rolled top rim lip highlight
        draw.ellipse([cx - neck_r - 3, y_top_rim - 12, cx + neck_r + 3, y_top_rim + 12], fill=(226, 232, 240, 255), outline=(148, 163, 184, 255), width=2)
        draw.ellipse([cx - neck_r + 4, y_top_rim - 7, cx + neck_r - 4, y_top_rim + 7], fill=(130, 140, 155, 255))
        # Pull tab glint
        draw.rounded_rectangle([cx - 18, y_top_rim - 6, cx + 18, y_top_rim + 5], radius=4, fill=(241, 245, 249, 255), outline=(100, 116, 139, 255))
    else:
        # Shot bottle cap
        draw.rounded_rectangle([cx - 60, y_top_rim - 45, cx + 60, y_top_rim + 14], radius=12, fill=(220, 24, 52, 255))

    # 2. Cylindrical projection of the front label (u in [0.27, 0.73] around front u=0.5)
    t_px = tex.load()
    c_px = canvas.load()
    body_h = y_body_bot - y_neck_end

    for x in range(cx - body_r, cx + body_r + 1):
        nx = max(-1.0, min(1.0, (x - cx) / body_r))
        # Arcsine mapping gives true cylindrical perspective wrapping
        angle = math.asin(nx)  # -pi/2 .. +pi/2
        u = 0.5 + (angle / (2.0 * math.pi))
        src_x = max(0, min(tw - 1, int(u * tw)))

        # Studio lighting: soft left vertical key strip, crisp right rim kicker, edge darkening
        nz = math.sqrt(max(0.0, 1.0 - nx * nx))
        diff = 0.45 + 0.58 * nz
        spec_left = math.exp(-((nx + 0.42) ** 2) / 0.032) * 0.42
        spec_right = math.exp(-((nx - 0.62) ** 2) / 0.018) * 0.32
        rim = (1.0 - nz) ** 2.2 * 0.18

        for y in range(y_neck_end, y_body_bot):
            v = (y - y_neck_end) / max(1, body_h)
            # Subtle vertical curvature near bottom/top edges
            src_y = max(0, min(th - 1, int(v * th)))
            r0, g0, b0, _ = t_px[src_x, src_y]
            r = min(255, int(r0 * diff + 255 * (spec_left + spec_right + rim)))
            g = min(255, int(g0 * diff + 255 * (spec_left + spec_right + rim)))
            b = min(255, int(b0 * diff + 255 * (spec_left + spec_right + rim)))
            c_px[x, y] = (r, g, b, 255)

    # 3. Tapered aluminum bottom chime
    for y in range(y_body_bot, y_base_bot):
        t = (y - y_body_bot) / max(1, (y_base_bot - y_body_bot))
        r = int(body_r * (1.0 - 0.22 * t))
        base_c = (18, 30, 60) if is_shot else (188, 198, 210)
        for x in range(cx - r, cx + r):
            nx = (x - cx) / max(1, r)
            shade = 0.45 + 0.5 * math.sqrt(max(0.0, 1.0 - nx * nx))
            spec = math.exp(-((nx + 0.35) ** 2) / 0.05) * 0.45
            col = tuple(min(255, int(base_c[c] * shade + 255 * spec)) for c in range(3)) + (255,)
            c_px[x, y] = col

    # Anti-aliased bottom rounded edge & soft studio ground shadow
    shadow = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse([cx - body_r + 6, y_base_bot - 10, cx + body_r - 6, y_base_bot + 26], fill=(0, 0, 0, 145))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    out_img = Image.alpha_composite(shadow, canvas)
    out_img.save(out_path, "PNG", optimize=True)


for fname in sorted(os.listdir(IN_DIR)):
    if not fname.endswith(".png"):
        continue
    sku_id = fname[:-4]
    render_cylindrical_can(
        os.path.join(IN_DIR, fname),
        os.path.join(OUT_DIR, fname),
        is_shot=(sku_id == "energy-shot"),
    )
    print(f"Rendered studio thumb {fname}")
