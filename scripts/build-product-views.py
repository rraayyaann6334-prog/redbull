import os
import math
from PIL import Image, ImageDraw, ImageFilter

CANS_DIR = os.path.join(os.getcwd(), "public/textures/cans")
OUT_ROOT = os.path.join(os.getcwd(), "public/products")
os.makedirs(OUT_ROOT, exist_ok=True)

SKUS = [
    ("original", False),
    ("sugarfree", False),
    ("zero", False),
    ("summer-juneberry", False),
    ("red-cranberry", False),
    ("peach-white", False),
    ("yellow-tropical", False),
    ("amber-strawberry-apricot", False),
    ("green-kiwi-apple", False),
    ("white-coconut", False),
    ("blue-blueberry", False),
    ("organics-cola", False),
    ("energy-shot", True),
]

W, H = 800, 1200


def make_studio_backdrop():
    bg = Image.new("RGB", (W, H), (5, 5, 7))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([80, 140, W - 80, H - 140], fill=(38, 44, 62, 95))
    gd.ellipse([180, H - 240, W - 180, H - 105], fill=(0, 0, 0, 200))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    return Image.alpha_composite(bg.convert("RGBA"), glow).convert("RGB")


STUDIO_BG = make_studio_backdrop()


def render_cylindrical_view(tex_img, yaw_deg, is_shot=False):
    """Project a 4096x2048 360° cylindrical wrap onto an accurate metallic can render."""
    tw, th = tex_img.size
    tpx = tex_img.load()

    frame = STUDIO_BG.copy().convert("RGBA")

    # Consistent can geometry across all editions
    can_w = 344 if not is_shot else 370
    top_y = 148 if not is_shot else 268
    bot_y = 1044 if not is_shot else 1018
    lid_h = 34 if not is_shot else 140
    chime_h = 34 if not is_shot else 26
    body_y0 = top_y + lid_h
    body_y1 = bot_y - chime_h
    cx = W // 2
    rx = can_w * 0.5

    # Ground contact shadow underneath base chime
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse([cx - int(rx * 0.92), bot_y - 16, cx + int(rx * 0.92), bot_y + 28], fill=(0, 0, 0, 205))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    frame = Image.alpha_composite(frame, shadow)

    # Render metallic top lid / screw cap & aluminum bottom chime
    metal_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(metal_layer)
    if is_shot:
        # 60ml ribbed cobalt-blue screw cap with subtle silver cap highlight
        cap_rx = int(rx * 0.84)
        for y in range(top_y, body_y0):
            ny = (y - top_y) / max(1, lid_h)
            for x in range(cx - cap_rx, cx + cap_rx + 1):
                nx = (x - cx) / max(1, cap_rx)
                rib = 0.88 + 0.12 * math.cos(nx * math.pi * 16.0)
                spec = math.exp(-((nx + 0.36) ** 2) / 0.06) * 65
                rim_s = 1.0 - 0.32 * (nx ** 2)
                c = (
                    int(min(255, (28 * rim_s + spec) * rib)),
                    int(min(255, (62 * rim_s + spec) * rib)),
                    int(min(255, (152 * rim_s + spec * 0.9) * rib)),
                    255,
                )
                metal_layer.putpixel((x, y), c)
        # Smooth tapered blue/silver shoulder bevel down to bottle wall
        shoulder_h = 20
        cap_end_y = body_y0 - shoulder_h
        md.ellipse([cx - int(cap_rx * 0.98), top_y - 6, cx + int(cap_rx * 0.98), top_y + 8], fill=(34, 72, 168, 255))
        for y in range(cap_end_y, body_y0):
            ts = (y - cap_end_y) / max(1, shoulder_h)
            cur_rx = int(cap_rx + (rx - cap_rx) * ts)
            for x in range(cx - cur_rx, cx + cur_rx + 1):
                nx = (x - cx) / max(1, cur_rx)
                shade = 0.62 + 0.38 * math.cos(nx * math.pi * 0.5)
                spec = math.exp(-((nx + 0.36) ** 2) / 0.05) * 65
                c = (
                    int(min(255, 22 * shade + spec)),
                    int(min(255, 56 * shade + spec)),
                    int(min(255, 142 * shade + spec * 0.9)),
                    255,
                )
                metal_layer.putpixel((x, y), c)
    else:
        # Slim aluminum top lid rim + brushed aluminum pull-tab dome
        md.ellipse([cx - int(rx * 0.94), top_y - 10, cx + int(rx * 0.94), top_y + 18], fill=(188, 196, 208, 255))
        md.ellipse([cx - int(rx * 0.86), top_y - 6, cx + int(rx * 0.86), top_y + 12], fill=(138, 146, 158, 255))
        # Stay-on aluminum pull tab rotating subtly with yaw
        yaw_rad = math.radians(yaw_deg)
        tab_cx = cx + int(math.sin(yaw_rad) * 28)
        md.ellipse([tab_cx - 26, top_y - 1, tab_cx + 26, top_y + 9], fill=(226, 232, 240, 255), outline=(95, 102, 114, 255))
        # Upper neck aluminum shoulder crimp
        for y in range(top_y + 12, body_y0):
            t_sh = (y - (top_y + 12)) / max(1, body_y0 - (top_y + 12))
            cur_rx = int(rx * (0.94 + 0.06 * t_sh))
            for x in range(cx - cur_rx, cx + cur_rx + 1):
                nx = (x - cx) / max(1, cur_rx)
                shade = 0.65 + 0.35 * math.cos(nx * math.pi * 0.5)
                spec = math.exp(-((nx + 0.42) ** 2) / 0.04) * 55
                val = int(max(45, min(248, 185 * shade + spec)))
                metal_layer.putpixel((x, y), (val, val + 4, min(255, val + 10), 255))

    # Bottom tapered brushed aluminum chime
    for y in range(body_y1, bot_y):
        t_ch = (y - body_y1) / max(1, bot_y - body_y1)
        cur_rx = int(rx * (1.0 - 0.14 * (t_ch ** 1.4)))
        for x in range(cx - cur_rx, cx + cur_rx + 1):
            nx = (x - cx) / max(1, cur_rx)
            shade = 0.60 + 0.40 * math.cos(nx * math.pi * 0.5)
            spec = math.exp(-((nx + 0.42) ** 2) / 0.04) * 52
            val = int(max(40, min(244, 175 * shade + spec)))
            metal_layer.putpixel((x, y), (val, val + 3, min(255, val + 8), 255))

    frame = Image.alpha_composite(frame, metal_layer)

    # Project cylindrical 4K wrap texture onto curved aluminum wall with realistic studio softbox shading
    body_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bpx = body_layer.load()
    u_center = (0.5 + yaw_deg / 360.0) % 1.0

    # Precompute column UV sample & specular metallic shading across horizontal scanline
    col_u = []
    col_light = []
    x_min = int(cx - rx) + 1
    x_max = int(cx + rx)
    for x in range(x_min, x_max):
        nx = max(-0.998, min(0.998, (x - cx) / rx))
        # Subtle outward barrel curve (1 - nx^2)^0.5 gives realistic cylinder foreshortening
        theta = math.asin(nx)
        u = (u_center + theta / (2.0 * math.pi)) % 1.0
        col_u.append(u * (tw - 1))

        # Studio softbox lighting: warm-neutral diffuse key + twin tall specular strips + dark edges
        diffuse = 0.58 + 0.42 * math.cos(theta * 0.92)
        key_strip = 0.24 * math.exp(-((nx + 0.46) ** 2) / 0.025)
        fill_strip = 0.14 * math.exp(-((nx - 0.58) ** 2) / 0.032)
        edge_atten = 1.0 - 0.22 * (nx ** 6)
        col_light.append((diffuse * edge_atten, key_strip + fill_strip))

    for y in range(body_y0, body_y1):
        vf = (y - body_y0) / max(1, body_y1 - body_y0 - 1)
        ty_f = vf * (th - 1)
        ty0 = int(ty_f)
        ty1 = min(th - 1, ty0 + 1)
        fy = ty_f - ty0

        for idx, x in enumerate(range(x_min, x_max)):
            tx_f = col_u[idx]
            tx0 = int(tx_f)
            tx1 = (tx0 + 1) % tw
            fx = tx_f - tx0

            r00, g00, b00 = tpx[tx0, ty0]
            r10, g10, b10 = tpx[tx1, ty0]
            r01, g01, b01 = tpx[tx0, ty1]
            r11, g11, b11 = tpx[tx1, ty1]

            w00 = (1.0 - fx) * (1.0 - fy)
            w10 = fx * (1.0 - fy)
            w01 = (1.0 - fx) * fy
            w11 = fx * fy

            r = r00 * w00 + r10 * w10 + r01 * w01 + r11 * w11
            g = g00 * w00 + g10 * w10 + g01 * w01 + g11 * w11
            b = b00 * w00 + b10 * w10 + b01 * w01 + b11 * w11

            diff, spec = col_light[idx]
            # Specular adds gentle brushed metal luster while keeping labels dark & readable
            rr = int(max(0, min(255, r * diff + spec * 185)))
            gg = int(max(0, min(255, g * diff + spec * 190)))
            bb = int(max(0, min(255, b * diff + spec * 205)))

            edge_alpha = 255
            dist_edge = min(x - x_min, (x_max - 1) - x)
            if dist_edge < 1.5:
                edge_alpha = 185
            bpx[x, y] = (rr, gg, bb, edge_alpha)

    frame = Image.alpha_composite(frame, body_layer)
    return frame.convert("RGB")


if __name__ == "__main__":
    for sku_id, is_shot in SKUS:
        tex_path = os.path.join(CANS_DIR, f"{sku_id}.png")
        tex_im = Image.open(tex_path).convert("RGB")
        sku_dir = os.path.join(OUT_ROOT, sku_id)
        os.makedirs(sku_dir, exist_ok=True)

        for name, yaw in (("front", 0.0), ("side", 90.0), ("back", 180.0)):
            out_file = os.path.join(sku_dir, f"{name}.png")
            img = render_cylindrical_view(tex_im, yaw, is_shot=is_shot)
            img.save(out_file, "PNG", optimize=True)
        print(f"Generated front/side/back -> public/products/{sku_id}/")
