import os
import math
from collections import deque
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageOps

UPLOAD_DIR = "/Users/rayan/.gemini/antigravity/brain/ca639fff-a99d-4d53-a3be-2809bcbb7c52/.user_uploaded"
OUT_CANS = os.path.join(os.getcwd(), "public/textures/cans")
OUT_RENDERS = os.path.join(os.getcwd(), "public/renders")
os.makedirs(OUT_CANS, exist_ok=True)
os.makedirs(OUT_RENDERS, exist_ok=True)

TEX_W, TEX_H = 4096, 2048

FONT_SANS_REG = "/System/Library/Fonts/Supplemental/Arial.ttf"
FONT_SANS_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
FONT_COND = "/System/Library/Fonts/Avenir Next Condensed.ttc"


def load_font(path, size, index=0):
    try:
        return ImageFont.truetype(path, size, index=index)
    except Exception:
        return ImageFont.load_default()


f_rear_h = load_font(FONT_COND, 58, index=6)
f_rear_b = load_font(FONT_SANS_BOLD, 33)
f_rear_m = load_font(FONT_SANS_REG, 31)
f_rear_tag = load_font(FONT_SANS_BOLD, 28)


def extract_clean_cutout(im_rgba, trim_bottom_frac=1.0):
    """Adaptive flood-fill + 1px anti-fringe cleanup removing white/light-gray studio backdrops cleanly."""
    w, h = im_rgba.size
    px = im_rgba.load()

    if trim_bottom_frac < 1.0:
        cut_y = int(h * trim_bottom_frac)
        for y in range(cut_y, h):
            for x in range(w):
                r, g, b, _ = px[x, y]
                px[x, y] = (r, g, b, 0)

    has_alpha = any(px[x, y][3] < 200 for y in range(0, h, 8) for x in range(0, w, 8))
    if not has_alpha:
        corners = [px[1, 1][:3], px[w - 2, 1][:3], px[1, h - 2][:3], px[w - 2, h - 2][:3]]
        bg_r = sum(c[0] for c in corners) // 4
        bg_g = sum(c[1] for c in corners) // 4
        bg_b = sum(c[2] for c in corners) // 4

        visited = [[False] * w for _ in range(h)]

        def is_bg(x, y):
            r, g, b, _ = px[x, y]
            if bg_r >= 248 and bg_g >= 248 and bg_b >= 248:
                # Pure white studio backdrop: strict high luminance + low chroma so bright silver rims stay crisp
                return r >= 242 and g >= 242 and b >= 242 and max(r, g, b) - min(r, g, b) <= 12
            if r >= 236 and g >= 236 and b >= 236 and max(r, g, b) - min(r, g, b) <= 16:
                return True
            if (
                abs(r - bg_r) <= 22
                and abs(g - bg_g) <= 22
                and abs(b - bg_b) <= 22
                and max(r, g, b) - min(r, g, b) <= 18
                and min(r, g, b) >= 205
            ):
                return True
            return False

        q = deque()
        for x in range(w):
            if is_bg(x, 0):
                visited[0][x] = True
                q.append((x, 0))
            if is_bg(x, h - 1):
                visited[h - 1][x] = True
                q.append((x, h - 1))
        for y in range(h):
            if is_bg(0, y) and not visited[y][0]:
                visited[y][0] = True
                q.append((0, y))
            if is_bg(w - 1, y) and not visited[y][w - 1]:
                visited[y][w - 1] = True
                q.append((w - 1, y))

        while q:
            cx, cy = q.popleft()
            if cx > 0 and not visited[cy][cx - 1] and is_bg(cx - 1, cy):
                visited[cy][cx - 1] = True
                q.append((cx - 1, cy))
            if cx + 1 < w and not visited[cy][cx + 1] and is_bg(cx + 1, cy):
                visited[cy][cx + 1] = True
                q.append((cx + 1, cy))
            if cy > 0 and not visited[cy - 1][cx] and is_bg(cx, cy - 1):
                visited[cy - 1][cx] = True
                q.append((cx, cy - 1))
            if cy + 1 < h and not visited[cy + 1][cx] and is_bg(cx, cy + 1):
                visited[cy + 1][cx] = True
                q.append((cx, cy + 1))

        alpha_im = Image.new("L", (w, h), 255)
        apx = alpha_im.load()
        for y in range(h):
            row_v = visited[y]
            for x in range(w):
                if row_v[x]:
                    apx[x, y] = 0
        # Slight 1px alpha shrink + smooth feather removes JPEG white/gray halo fringe cleanly
        alpha_im = alpha_im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.65))
        im_rgba.putalpha(alpha_im)

    bbox = im_rgba.getbbox()
    if bbox:
        im_rgba = im_rgba.crop(bbox)
    return im_rgba


def save_studio_render(cutout_rgba, out_path, is_shot=False):
    CW, CH = 640, 1024
    canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    target_box = (400, 620) if is_shot else (540, 960)
    copy = ImageOps.contain(cutout_rgba, target_box, method=Image.Resampling.LANCZOS)

    px = (CW - copy.width) // 2
    py = (CH - copy.height) // 2 - (12 if not is_shot else 0)

    shadow = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sw = int(copy.width * 0.72)
    sy = py + copy.height - 10
    sd.ellipse([CW // 2 - sw // 2, sy - 14, CW // 2 + sw // 2, sy + 26], fill=(0, 0, 0, 155))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))

    canvas = Image.alpha_composite(shadow, canvas)
    canvas.paste(copy, (px, py), copy)
    canvas.save(out_path, "PNG", optimize=True)


def measure_row_bounds(cutout_rgba, y0_px, y1_px):
    w, h = cutout_rgba.size
    apx = cutout_rgba.getchannel("A").load()
    mid_y = max(0, min(h - 1, (y0_px + y1_px) // 2))
    mid_xs = [x for x in range(w) if apx[x, mid_y] > 90]
    fb_cx = (mid_xs[0] + mid_xs[-1]) * 0.5 if len(mid_xs) > 10 else w * 0.5
    fb_rx = (mid_xs[-1] - mid_xs[0]) * 0.5 if len(mid_xs) > 10 else w * 0.45

    raw_cx = []
    raw_rx = []
    for y in range(h):
        l = None
        r = None
        for x in range(w):
            if apx[x, y] > 90:
                l = x
                break
        if l is not None:
            for x in range(w - 1, l - 1, -1):
                if apx[x, y] > 90:
                    r = x
                    break
        if l is not None and r is not None and (r - l) > 12:
            raw_cx.append((l + r) * 0.5)
            raw_rx.append((r - l) * 0.5)
        else:
            raw_cx.append(fb_cx)
            raw_rx.append(fb_rx)

    cxs = []
    rxs = []
    for y in range(h):
        s = max(0, y - 5)
        e = min(h, y + 6)
        n = e - s
        cxs.append(sum(raw_cx[s:e]) / n)
        rxs.append(max(fb_rx * 0.78, sum(raw_rx[s:e]) / n))
    return cxs, rxs


def unwrap_front_cylindrical(cutout_rgba, y_top_frac, y_bot_frac, front_half_u=0.214, x_center_shift=0.0, tex_w=TEX_W, tex_h=TEX_H):
    w, h = cutout_rgba.size
    rgb = cutout_rgba.convert("RGB")
    px = rgb.load()
    y0 = max(0, int(h * y_top_frac))
    y1 = min(h - 1, int(h * y_bot_frac))
    cxs, rxs = measure_row_bounds(cutout_rgba, y0, y1)

    u_start = int((0.5 - front_half_u) * tex_w)
    u_end = int((0.5 + front_half_u) * tex_w)
    out_w = u_end - u_start

    out = Image.new("RGB", (out_w, tex_h))
    opx = out.load()

    sin_vals = []
    for ox in range(out_w):
        u = (u_start + ox) / tex_w
        theta = (u - 0.5) * 2.0 * math.pi
        sin_vals.append(math.sin(theta))

    for oy in range(tex_h):
        ys = y0 + (oy / max(1, tex_h - 1)) * (y1 - y0)
        y_i0 = min(h - 1, max(0, int(ys)))
        y_i1 = min(h - 1, y_i0 + 1)
        fy = ys - y_i0

        cx_row = cxs[y_i0] + x_center_shift * rxs[y_i0]
        rx_row = rxs[y_i0] * 0.982

        for ox in range(out_w):
            xs = cx_row + rx_row * sin_vals[ox]
            if xs < 0.0:
                xs = 0.0
            elif xs > w - 1.001:
                xs = w - 1.001
            x_i0 = int(xs)
            x_i1 = min(w - 1, x_i0 + 1)
            fx = xs - x_i0

            r00, g00, b00 = px[x_i0, y_i0]
            r10, g10, b10 = px[x_i1, y_i0]
            r01, g01, b01 = px[x_i0, y_i1]
            r11, g11, b11 = px[x_i1, y_i1]

            w00 = (1.0 - fx) * (1.0 - fy)
            w10 = fx * (1.0 - fy)
            w01 = (1.0 - fx) * fy
            w11 = fx * fy

            opx[ox, oy] = (
                int(r00 * w00 + r10 * w10 + r01 * w01 + r11 * w11),
                int(g00 * w00 + g10 * w10 + g01 * w01 + g11 * w11),
                int(b00 * w00 + b10 * w10 + b01 * w01 + b11 * w11),
            )

    return out, u_start, u_end


def _clean_median_rgb(samples):
    if not samples:
        return (200, 206, 214)
    rs = sorted(c[0] for c in samples)
    gs = sorted(c[1] for c in samples)
    bs = sorted(c[2] for c in samples)
    m = len(samples) // 2
    return (rs[m], gs[m], bs[m])


def sample_clean_flank_gradient(strip_img, side="left", filter_red_text=False, is_edition=False, tex_h=TEX_H):
    """Extract vivid, unbleached metallic base flank colors per vertical zone, avoiding pale specular limb glare."""
    px = strip_img.load()
    w = strip_img.width

    if is_edition:
        # Sample cleanly inward from the white studio limb highlight to capture true saturated metallic lacquer
        in_x0, in_x1 = (int(w * 0.05), int(w * 0.16)) if side == "left" else (int(w * 0.84), int(w * 0.95))
        raw = []
        for y in range(int(tex_h * 0.34), int(tex_h * 0.86), 4):
            for x in range(max(4, in_x0), min(w - 4, in_x1), 2):
                r, g, b = px[x, y]
                raw.append((r, g, b))
        med = _clean_median_rgb(raw)
        med_sat = max(med) - min(med)
        if med_sat < 26:
            # White Coconut Edition: preserve crisp pearl-silver tone without overexposed blowout
            pure = [c for c in raw if 175 <= (c[0] + c[1] + c[2]) / 3.0 <= 228]
            base = _clean_median_rgb(pure or raw)
        else:
            # Colored Editions (Red, Peach, Yellow, Amber, Green, Summer, Blue): prefer rich chromatic metal over pale white rim sheen
            raw_sorted = sorted(raw, key=lambda c: (max(c) - min(c), -(0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2])))
            top_chroma = raw_sorted[int(len(raw_sorted) * 0.55):]
            base = _clean_median_rgb(top_chroma or raw)
        cols = []
        for y in range(tex_h):
            vf = y / max(1, tex_h - 1)
            sheen = 0.95 + 0.06 * math.sin(vf * math.pi)
            cols.append((
                int(min(255, max(0, base[0] * sheen))),
                int(min(255, max(0, base[1] * sheen))),
                int(min(255, max(0, base[2] * sheen))),
            ))
        return cols

    x0, x1 = (3, min(w - 4, 20)) if side == "left" else (max(4, w - 20), w - 3)

    def gather(ya, yb, skip_red=False, skip_dark_ink=False):
        out = []
        for y in range(max(0, int(tex_h * ya)), min(tex_h, int(tex_h * yb)), 4):
            for x in range(x0, x1, 2):
                r, g, b = px[x, y]
                if skip_red and (r > g + 10 and r > b + 10):
                    continue
                if skip_dark_ink and (0.299 * r + 0.587 * g + 0.114 * b) < 32:
                    continue
                out.append((r, g, b))
        return out

    # Bicolor cans (Original, Sugarfree, Zero, Energy Shot, Organics): zone-median colors without lettering or barcodes
    upper_s = gather(0.14, 0.42, skip_red=filter_red_text, skip_dark_ink=True)
    lower_s = gather(0.54, 0.80, skip_red=filter_red_text, skip_dark_ink=True)
    rim_s = gather(0.84, 0.92, skip_red=filter_red_text, skip_dark_ink=True)
    top_collar_s = gather(0.03, 0.08, skip_red=filter_red_text, skip_dark_ink=True)

    c_top = _clean_median_rgb(top_collar_s or upper_s)
    c_up = _clean_median_rgb(upper_s)
    c_lo = _clean_median_rgb(lower_s or upper_s)
    c_rim = _clean_median_rgb(rim_s or lower_s)

    def lerp_c(ca, cb, w_b):
        return (
            int(ca[0] * (1 - w_b) + cb[0] * w_b),
            int(ca[1] * (1 - w_b) + cb[1] * w_b),
            int(ca[2] * (1 - w_b) + cb[2] * w_b),
        )

    cols = []
    for y in range(tex_h):
        vf = y / max(1, tex_h - 1)
        if vf < 0.065:
            rgb = c_top
        elif vf < 0.085:
            rgb = lerp_c(c_top, c_up, (vf - 0.065) / 0.020)
        elif vf < 0.475:
            rgb = c_up
        elif vf < 0.490:
            rgb = lerp_c(c_up, c_lo, (vf - 0.475) / 0.015)
        elif vf < 0.845:
            rgb = c_lo
        elif vf < 0.860:
            rgb = lerp_c(c_lo, c_rim, (vf - 0.845) / 0.015)
        elif vf < 0.915:
            rgb = c_rim
        elif vf < 0.930:
            rgb = lerp_c(c_rim, c_lo, (vf - 0.915) / 0.015)
        else:
            rgb = c_lo
        sheen = 0.95 + 0.06 * math.sin(vf * math.pi)
        cols.append((
            int(min(255, rgb[0] * sheen)),
            int(min(255, rgb[1] * sheen)),
            int(min(255, rgb[2] * sheen)),
        ))
    return cols


def build_seamless_360_canvas(front_strip, u_start, u_end, rear_img=None, sku_meta=None, filter_red_text=False, is_edition=False, tex_w=TEX_W, tex_h=TEX_H):
    canvas = Image.new("RGB", (tex_w, tex_h))
    canvas.paste(front_strip, (u_start, 0))
    cpx = canvas.load()
    fpx = front_strip.load()
    fw = front_strip.width

    lf = sample_clean_flank_gradient(front_strip, side="left", filter_red_text=filter_red_text, is_edition=is_edition, tex_h=tex_h)
    rf = sample_clean_flank_gradient(front_strip, side="right", filter_red_text=filter_red_text, is_edition=is_edition, tex_h=tex_h)

    if rear_img is not None:
        rear_cut = extract_clean_cutout(rear_img.convert("RGBA"))
        rear_cut = rear_cut.filter(ImageFilter.UnsharpMask(radius=1.0, percent=135, threshold=2))
        rear_strip, _, _ = unwrap_front_cylindrical(rear_cut, 0.04, 0.96, front_half_u=0.145, tex_w=tex_w, tex_h=tex_h)
        rw = rear_strip.width
        half_rw = rw // 2
        left_rear = rear_strip.crop((0, 0, half_rw, tex_h))
        right_rear = rear_strip.crop((half_rw, 0, rw, tex_h))
        canvas.paste(left_rear, (tex_w - half_rw, 0))
        canvas.paste(right_rear, (0, 0))

        # Use genuine clean cobalt & brushed silver flank colors around Original (avoiding barcode horizontal smears)
        cobalt_rear = [(18, 48, 146) for _ in range(tex_h)]
        rl = cobalt_rear
        rr = cobalt_rear

        gap_l_start = rw - half_rw
        gap_l_end = u_start
        for y in range(tex_h):
            c1, c2 = rr[y], lf[y]
            for x in range(gap_l_start, gap_l_end):
                t = (x - gap_l_start) / max(1, gap_l_end - gap_l_start)
                ts = 0.5 - 0.5 * math.cos(t * math.pi)
                cpx[x, y] = (
                    int(c1[0] * (1 - ts) + c2[0] * ts),
                    int(c1[1] * (1 - ts) + c2[1] * ts),
                    int(c1[2] * (1 - ts) + c2[2] * ts),
                )

        gap_r_start = u_end
        gap_r_end = tex_w - half_rw
        for y in range(tex_h):
            c1, c2 = rf[y], rl[y]
            for x in range(gap_r_start, gap_r_end):
                t = (x - gap_r_start) / max(1, gap_r_end - gap_r_start)
                ts = 0.5 - 0.5 * math.cos(t * math.pi)
                cpx[x, y] = (
                    int(c1[0] * (1 - ts) + c2[0] * ts),
                    int(c1[1] * (1 - ts) + c2[1] * ts),
                    int(c1[2] * (1 - ts) + c2[2] * ts),
                )

        span = int(42 * (tex_w / 2048))
        for k in range(span):
            wb = 0.5 - 0.5 * math.cos((k / max(1, span - 1)) * math.pi)
            for y in range(tex_h):
                x_fl = u_start + k
                r0, g0, b0 = cpx[u_start - 1, y]
                r1, g1, b1 = cpx[x_fl, y]
                cpx[x_fl, y] = (int(r0 * (1 - wb) + r1 * wb), int(g0 * (1 - wb) + g1 * wb), int(b0 * (1 - wb) + b1 * wb))
                x_fr = u_end - 1 - k
                r0, g0, b0 = cpx[u_end, y]
                r1, g1, b1 = cpx[x_fr, y]
                cpx[x_fr, y] = (int(r0 * (1 - wb) + r1 * wb), int(g0 * (1 - wb) + g1 * wb), int(b0 * (1 - wb) + b1 * wb))
                x_bl = rw - half_rw - 1 - k
                r0, g0, b0 = cpx[rw - half_rw, y]
                r1, g1, b1 = cpx[x_bl, y]
                cpx[x_bl, y] = (int(r0 * (1 - wb) + r1 * wb), int(g0 * (1 - wb) + g1 * wb), int(b0 * (1 - wb) + b1 * wb))
                x_br = tex_w - half_rw + k
                r0, g0, b0 = cpx[tex_w - half_rw - 1, y]
                r1, g1, b1 = cpx[x_br, y]
                cpx[x_br, y] = (int(r0 * (1 - wb) + r1 * wb), int(g0 * (1 - wb) + g1 * wb), int(b0 * (1 - wb) + b1 * wb))
    else:
        total_rear = (tex_w - u_end) + u_start
        side_split = sku_meta.get("side_split") if sku_meta else None
        is_organics = side_split is not None and side_split[2] == "organics"
        navy_top = (22, 50, 92)
        crimson_bot = (200, 22, 38)
        for i in range(total_rear):
            x = (u_end + i) % tex_w
            t = i / max(1, total_rear - 1)
            ts = 0.5 - 0.5 * math.cos(t * math.pi)
            if is_organics:
                split_v = 0.255 * (1.0 - t) + 0.495 * t
                for y in range(tex_h):
                    vf = y / max(1, tex_h - 1)
                    d_rib = abs(vf - split_v)
                    if d_rib < 0.015:
                        sc = (214, 222, 230)
                    elif d_rib < 0.021:
                        w_e = (d_rib - 0.015) / 0.006
                        base_outer = navy_top if vf < split_v else crimson_bot
                        sc = (
                            int(214 * (1 - w_e) + base_outer[0] * w_e),
                            int(222 * (1 - w_e) + base_outer[1] * w_e),
                            int(230 * (1 - w_e) + base_outer[2] * w_e),
                        )
                    elif vf < split_v:
                        sc = navy_top
                    else:
                        sc = crimson_bot
                    sheen = 0.94 + 0.08 * math.sin(vf * math.pi)
                    cpx[x, y] = (
                        int(min(255, sc[0] * sheen)),
                        int(min(255, sc[1] * sheen)),
                        int(min(255, sc[2] * sheen)),
                    )
            else:
                for y in range(tex_h):
                    c1, c2 = rf[y], lf[y]
                    cpx[x, y] = (
                        int(c1[0] * (1 - ts) + c2[0] * ts),
                        int(c1[1] * (1 - ts) + c2[1] * ts),
                        int(c1[2] * (1 - ts) + c2[2] * ts),
                    )

        span = int(64 * (tex_w / 2048))
        for k in range(span):
            wb = 0.5 - 0.5 * math.cos((k / max(1, span - 1)) * math.pi)
            for y in range(tex_h):
                r0, g0, b0 = cpx[u_start - 1, y]
                r1, g1, b1 = fpx[k, y]
                cpx[u_start + k, y] = (
                    int(r0 * (1 - wb) + r1 * wb),
                    int(g0 * (1 - wb) + g1 * wb),
                    int(b0 * (1 - wb) + b1 * wb),
                )
                r2, g2, b2 = cpx[u_end, y]
                r3, g3, b3 = fpx[fw - 1 - k, y]
                cpx[u_end - 1 - k, y] = (
                    int(r2 * (1 - wb) + r3 * wb),
                    int(g2 * (1 - wb) + g3 * wb),
                    int(b2 * (1 - wb) + b3 * wb),
                )

    if rear_img is None and sku_meta is not None:
        canvas = add_verified_rear_panel(canvas, sku_meta)

    return canvas


def add_verified_rear_panel(img, sku):
    """Print crisp catalog nutrition & placeholder notice directly onto the edition metal (no opaque white/black box)."""
    tw, th = img.size
    pw, ph = 980, th
    panel = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    d = ImageDraw.Draw(panel)

    px_mid = img.getpixel((10, int(ph * 0.62)))
    px_top = img.getpixel((10, int(ph * 0.30)))
    lum_mid = 0.299 * px_mid[0] + 0.587 * px_mid[1] + 0.114 * px_mid[2]
    lum_top = 0.299 * px_top[0] + 0.587 * px_top[1] + 0.114 * px_top[2]

    def ink_for_lum(lum_val):
        if lum_val > 146:
            return (16, 20, 28, 240), (36, 44, 58, 224), (16, 20, 28, 88)
        return (248, 250, 255, 245), (224, 232, 242, 228), (255, 255, 255, 92)

    ink_top, muted_top, rule_top = ink_for_lum(lum_top)
    ink_bot, muted_bot, rule_bot = ink_for_lum(lum_mid)

    is_organics_sku = "ORGANICS" in sku["name"].upper()
    pad_v = 330 if sku.get("is_shot") else (168 if is_organics_sku else 260)
    row_step = 44 if is_organics_sku else 58
    y = pad_v + (18 if is_organics_sku else 24)

    # Direct-on-metal typography (zero solid white/black box that turns the can back cloudy/white)
    d.text((88, y), "BACKSIDE PLACEHOLDER · NO REAR PHOTO", font=f_rear_tag, fill=muted_top)
    y += 46 if is_organics_sku else 52
    d.text((88, y), sku["name"].upper(), font=f_rear_h, fill=ink_top)
    y += 62 if is_organics_sku else 72
    d.text((88, y), sku["flavour_line"], font=f_rear_b, fill=muted_top)
    y += 48 if is_organics_sku else 58
    d.line([88, y, pw - 88, y], fill=rule_top, width=2)
    y += 22 if is_organics_sku else 28

    for k, v in sku["facts"]:
        cur_lum = lum_top if y < ph * 0.48 else lum_mid
        i_c, m_c, r_c = ink_for_lum(cur_lum)
        d.text((88, y), k, font=f_rear_m, fill=m_c)
        vb = d.textbbox((0, 0), v, font=f_rear_b)
        d.text((pw - 88 - (vb[2] - vb[0]), y - 2), v, font=f_rear_b, fill=i_c)
        y += row_step
        d.line([88, y - 10, pw - 88, y - 10], fill=r_c, width=2)

    y = max(y + 28, int(ph * 0.56))
    d.text((88, y), "INGREDIENTS (CATALOG REFERENCE)", font=f_rear_h, fill=ink_bot)
    y += 68
    words = sku["ingredients_text"].split(", ")
    line = ""
    for w_str in words:
        cand = (line + ", " + w_str).strip(", ")
        if d.textbbox((0, 0), cand, font=f_rear_m)[2] > pw - 176:
            d.text((88, y), line, font=f_rear_m, fill=muted_bot)
            y += 46
            line = w_str
        else:
            line = cand
    if line:
        d.text((88, y), line, font=f_rear_m, fill=muted_bot)

    d.text((88, ph - pad_v - 118), "NO BARCODE OR REAR LABEL ARTWORK INVENTED", font=f_rear_tag, fill=muted_bot)
    d.text((88, ph - pad_v - 74), sku["volume_footer"], font=f_rear_h, fill=ink_bot)

    left_half = panel.crop((0, 0, pw // 2, ph))
    right_half = panel.crop((pw // 2, 0, pw, ph))

    base = img.convert("RGBA")
    base.paste(left_half, (tw - pw // 2, 0), left_half)
    base.paste(right_half, (0, 0), right_half)
    return base.convert("RGB")


PRODUCTS_CFG = [
    {
        "id": "original",
        "file": "media_1797091604402_3700915d.jpg",
        "rear_file": "media_1797091987594_841edadf.jpg",
        "y0": 0.105,
        "y1": 0.968,
        "trim_bot": 1.0,
        "cx_shift": 0.015,
        "filter_red": True,
        "is_edition": False,
        "is_4k": True,
    },
    {
        "id": "sugarfree",
        "file": "media_1797091604388_29a658d7.jpg",
        "y0": 0.025,
        "y1": 0.972,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": True,
        "is_edition": False,
        "meta": {
            "name": "Red Bull Sugarfree",
            "flavour_line": "With Taurine · Lightly Carbonated",
            "side_split": ((16, 154, 214), (212, 222, 232), "classic"),
            "facts": [
                ("VISIBLE CAN SIZE", "591 mL / 250 mL"),
                ("CALORIES (20 FL OZ)", "30 CALORIES"),
                ("CALORIES (250 ML)", "~8 kcal"),
                ("SUGARS", "0 g"),
                ("CAFFEINE (250 ML)", "75–80 mg"),
                ("TAURINE (250 ML)", "1,000 mg"),
            ],
            "ingredients_text": "Carbonated Water, Citric Acid, Taurine, Sodium Carbonates, Magnesium Carbonate, Acesulfame K, Aspartame, Caffeine, Niacin, Pantothenic Acid, Vitamin B6, Vitamin B12",
            "volume_footer": "VITALIZES BODY AND MIND.®",
        },
    },
    {
        "id": "zero",
        "file": "media_1797091604407_1cc1d5ed.jpg",
        "y0": 0.022,
        "y1": 0.965,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": True,
        "is_edition": False,
        "meta": {
            "name": "Red Bull Zero",
            "flavour_line": "With Monk Fruit Extract · Zero Sugar",
            "side_split": ((112, 168, 214), (212, 218, 226), "classic"),
            "facts": [
                ("VISIBLE CAN SIZE", "250 mL (8.4 FL OZ)"),
                ("SUGARS", "0 g"),
                ("CALORIES (250 ML)", "~5–8 kcal"),
                ("CAFFEINE", "80 mg"),
                ("TAURINE", "1,000 mg"),
            ],
            "ingredients_text": "Carbonated Water, Citric Acid, Taurine, Sodium Citrate, Monk Fruit Extract / Zero-Sugar Sweeteners, Caffeine, Niacinamide, Pantothenic Acid, Vitamin B6, Vitamin B12",
            "volume_footer": "ZERO SUGAR · 250 mL (8.4 FL OZ)",
        },
    },
    {
        "id": "summer-juneberry",
        "file": "media_1797091604403_c1b08270.jpg",
        "y0": 0.022,
        "y1": 0.968,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": True,
        "meta": {
            "name": "The Summer Edition",
            "flavour_line": "Juneberry · Amélanche",
            "facts": [
                ("SERVING SIZE", "250 mL (8.4 FL OZ)"),
                ("ENERGY", "110 kcal"),
                ("CARBOHYDRATES", "28 g (Sugars 27 g)"),
                ("CAFFEINE", "80 mg"),
                ("TAURINE", "1,000 mg"),
            ],
            "ingredients_text": "Carbonated Water, Sugar, Glucose, Citric Acid, Taurine, Sodium Citrate, Natural & Artificial Flavors, Caffeine, Niacinamide, Vitamin B6, Calcium Pantothenate, Blue 1, Vitamin B12",
            "volume_footer": "250 mL (8.4 FL OZ) · JUNEBERRY",
        },
    },
    {
        "id": "peach-white",
        "file": "media_1797091604407_46dcdce0.jpg",
        "y0": 0.024,
        "y1": 0.972,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": True,
        "meta": {
            "name": "The Peach Edition",
            "flavour_line": "White Peach (Artificially Flavored)",
            "facts": [
                ("VISIBLE CAN SIZE", "250 mL (8.4 FL OZ)"),
                ("CALORIES PER CAN", "110 CALORIES"),
                ("CARBOHYDRATES", "27 g"),
                ("CAFFEINE", "80 mg"),
                ("TAURINE", "1,000 mg"),
            ],
            "ingredients_text": "Carbonated Water, Sugar, Glucose, Citric Acid, Taurine, Sodium Citrate, Natural & Artificial White Peach Flavors, Caffeine, Niacinamide, Vitamin B6, Calcium Pantothenate, Vitamin B12",
            "volume_footer": "250 mL (8.4 FL OZ) · WHITE PEACH",
        },
    },
    {
        "id": "yellow-tropical",
        "file": "media_1797091604407_c12ffc30.jpg",
        "y0": 0.024,
        "y1": 0.968,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": True,
        "meta": {
            "name": "The Yellow Edition",
            "flavour_line": "Tropical (Artificially Flavored)",
            "facts": [
                ("VISIBLE CAN SIZE", "250 mL (8.4 FL OZ)"),
                ("CALORIES PER CAN", "120 CALORIES"),
                ("CARBOHYDRATES", "27.5 g (Sugars 27 g)"),
                ("CAFFEINE", "80 mg"),
                ("TAURINE", "1,000 mg"),
            ],
            "ingredients_text": "Carbonated Water, Sucrose, Glucose, Citric Acid, Taurine, Sodium Carbonates, Magnesium Carbonate, Caffeine, Niacin, Pantothenic Acid, Vitamin B6, Vitamin B12, Tropical Flavors",
            "volume_footer": "250 mL (8.4 FL OZ) · TROPICAL",
        },
    },
    {
        "id": "amber-strawberry-apricot",
        "file": "media_1797091604408_c85adae1.jpg",
        "y0": 0.024,
        "y1": 0.970,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": True,
        "meta": {
            "name": "The Amber Edition",
            "flavour_line": "Strawberry Apricot (Artificially Flavored)",
            "facts": [
                ("VISIBLE CAN SIZE", "355 mL (12 FL OZ)"),
                ("CALORIES (12 FL OZ)", "160 CALORIES"),
                ("CALORIES (250 ML)", "114 kcal"),
                ("CAFFEINE (250 ML)", "80 mg"),
                ("TAURINE (250 ML)", "1,000 mg"),
            ],
            "ingredients_text": "Carbonated Water, Sucrose, Glucose, Citric Acid, Taurine, Sodium Citrates, Caffeine, Niacin, Pantothenic Acid, Vitamin B6, Vitamin B12, Strawberry & Apricot Flavors",
            "volume_footer": "355 mL (12 FL OZ) · STRAWBERRY APRICOT",
        },
    },
    {
        "id": "green-kiwi-apple",
        "file": "media_1797091604411_be99e2dd.jpg",
        "y0": 0.022,
        "y1": 0.972,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": True,
        "meta": {
            "name": "The Green Edition",
            "flavour_line": "Kiwi Apple (Artificially Flavored)",
            "facts": [
                ("VISIBLE CAN SIZE", "355 mL (12 FL OZ)"),
                ("CALORIES PER CAN", "160 CALORIES"),
                ("TAURINE (0.4%)", "1,000 mg / 250 mL"),
                ("CAFFEINE", "80 mg / 250 mL"),
            ],
            "ingredients_text": "Carbonated Water, Sucrose, Glucose, Citric Acid, Taurine, Sodium Citrate, Natural & Artificial Kiwi Apple Flavors, Caffeine, Niacinamide, Vitamin B6, Pantothenic Acid, Vitamin B12",
            "volume_footer": "355 mL (12 FL OZ) · KIWI APPLE",
        },
    },
    {
        "id": "red-cranberry",
        "file": "media_1797091604314_de1a0524.jpg",
        "y0": 0.022,
        "y1": 0.972,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": True,
        "meta": {
            "name": "The Red Edition",
            "flavour_line": "Cranberry (Artificially Flavored)",
            "facts": [
                ("VISIBLE CAN SIZE", "355 mL (12 FL OZ)"),
                ("CALORIES PER CAN", "160 CALORIES"),
                ("TAURINE (0.4%)", "1,000 mg / 250 mL"),
                ("CAFFEINE", "80 mg / 250 mL"),
            ],
            "ingredients_text": "Carbonated Water, Sucrose, Glucose, Citric Acid, Taurine, Sodium Citrate, Natural & Artificial Cranberry Flavors, Caffeine, Niacinamide, Vitamin B6, Pantothenic Acid, Vitamin B12",
            "volume_footer": "355 mL (12 FL OZ) · CRANBERRY",
        },
    },
    {
        "id": "organics-cola",
        "file": "media_1797091942769_2dc3aeff.webp",
        "y0": 0.025,
        "y1": 0.968,
        "trim_bot": 0.785,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": False,
        "meta": {
            "name": "The Organics by Red Bull",
            "flavour_line": "Simply Cola · Strong & Natural",
            "side_split": ((22, 50, 90), (210, 218, 226), "organics"),
            "facts": [
                ("FORMAT", "250 mL (Certified Organic Soda)"),
                ("ENERGY", "95 kcal / 250 mL"),
                ("SUGARS", "22 g (Organic Sugar)"),
                ("CAFFEINE", "~32 mg (Organic Coffee Bean)"),
                ("TAURINE", "None (Non-Energy Botanical Cola)"),
            ],
            "ingredients_text": "Carbonated Water, Organic Sugar, Organic Caramel Sugar Syrup, Organic Lemon Juice Concentrate, Natural Extracts (Kola Nut, Ginger, Cinnamon, Licorice, Galangal, Mint, Orange), Organic Caffeine",
            "volume_footer": "STRONG & NATURAL · SIMPLY COLA",
        },
    },
    {
        "id": "white-coconut",
        "file": "media_1797091942787_7b0534b4.webp",
        "y0": 0.022,
        "y1": 0.972,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": True,
        "meta": {
            "name": "The White Edition",
            "flavour_line": "Coconut & Berry",
            "facts": [
                ("SERVING SIZE", "250 mL (8.4 FL OZ)"),
                ("ENERGY", "115 kcal"),
                ("CARBOHYDRATES", "27 g (Sugars 27 g)"),
                ("CAFFEINE", "80 mg"),
                ("TAURINE", "1,000 mg"),
            ],
            "ingredients_text": "Carbonated Water, Sucrose, Glucose, Citric Acid, Taurine, Sodium Citrates, Caffeine, Niacin, Pantothenic Acid, Vitamin B6, Vitamin B12, Coconut & Berry Flavors",
            "volume_footer": "250 mL · COCONUT & BERRY",
        },
    },
    {
        "id": "blue-blueberry",
        "file": "media_1797158003037_f406458c.jpg",
        "y0": 0.032,
        "y1": 0.968,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": False,
        "is_edition": True,
        "meta": {
            "name": "The Blue Edition",
            "flavour_line": "Blueberry · Artificially Flavored",
            "facts": [
                ("SERVING SIZE", "355 mL (12 FL OZ)"),
                ("ENERGY", "160 kcal"),
                ("CARBOHYDRATES", "39 g (Sugars 37 g)"),
                ("CAFFEINE", "114 mg"),
                ("TAURINE", "1,420 mg"),
            ],
            "ingredients_text": "Carbonated Water, Sucrose, Glucose, Citric Acid, Taurine, Sodium Citrates, Caffeine, Niacinamide, Pantothenic Acid, Vitamin B6, Vitamin B12, Blueberry Flavors",
            "volume_footer": "355 mL (12 FL OZ) · BLUEBERRY",
        },
    },
    {
        "id": "energy-shot",
        "file": "media_1797091942788_412c9809.jpg",
        "y0": 0.255,
        "y1": 0.970,
        "trim_bot": 1.0,
        "cx_shift": 0.0,
        "filter_red": True,
        "is_edition": False,
        "is_shot": True,
        "low_res_denoise": True,
        "meta": {
            "name": "Red Bull Energy Shot",
            "flavour_line": "Ohne Kohlensäure · Mit Taurin",
            "side_split": ((18, 48, 146), (210, 216, 224), "classic"),
            "facts": [
                ("FORMAT", "60 mL (2 FL OZ) Concentrated Shot"),
                ("ENERGY", "27 kcal"),
                ("CARBOHYDRATES", "6.5 g (Sugars 6.5 g)"),
                ("CAFFEINE", "80 mg"),
                ("TAURINE", "1,000 mg"),
            ],
            "ingredients_text": "Water, Sucrose, Glucose, Taurine, Acidity Regulators, Caffeine (80 mg / 60 mL), Niacin, Pantothenic Acid, Vitamin B6, Vitamin B12, Flavours, Caramel & Riboflavin",
            "volume_footer": "60 mL · BELEBT GEIST UND KÖRPER",
            "is_shot": True,
        },
    },
]

rear_photo = Image.open(os.path.join(UPLOAD_DIR, "media_1797091987594_841edadf.jpg"))

for cfg in PRODUCTS_CFG:
    src_im = Image.open(os.path.join(UPLOAD_DIR, cfg["file"])).convert("RGBA")
    cutout = extract_clean_cutout(src_im, trim_bottom_frac=cfg["trim_bot"])
    save_studio_render(
        cutout,
        os.path.join(OUT_RENDERS, f"{cfg['id']}.png"),
        is_shot=cfg.get("is_shot", False),
    )

    if cfg.get("low_res_denoise"):
        # Mild deblocking smooth blend before Lanczos unwrap for small sources
        rgb_part = cutout.convert("RGB").filter(ImageFilter.GaussianBlur(0.45))
        cutout = Image.merge("RGBA", (*rgb_part.split(), cutout.getchannel("A")))

    tw, th = (4096, 2048) if cfg.get("is_4k") else (TEX_W, TEX_H)
    front_strip, u0, u1 = unwrap_front_cylindrical(
        cutout,
        cfg["y0"],
        cfg["y1"],
        front_half_u=0.198,
        x_center_shift=cfg["cx_shift"],
        tex_w=tw,
        tex_h=th,
    )
    rear_im = rear_photo if "rear_file" in cfg else None
    tex_360 = build_seamless_360_canvas(
        front_strip,
        u0,
        u1,
        rear_img=rear_im,
        sku_meta=cfg.get("meta"),
        filter_red_text=cfg.get("filter_red", False),
        is_edition=cfg.get("is_edition", False),
        tex_w=tw,
        tex_h=th,
    )
    tex_360 = tex_360.filter(ImageFilter.UnsharpMask(radius=0.8, percent=120, threshold=2))
    tex_360.save(os.path.join(OUT_CANS, f"{cfg['id']}.png"), "PNG", optimize=True)
    print(f"Built {cfg['id']} -> {tw}x{th}")
