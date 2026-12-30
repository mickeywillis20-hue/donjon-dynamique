#!/usr/bin/env python3
"""Genere les icones PNG de Donjon Dynamique (sans dependance : zlib + struct seulement).
Style plat, palette limitee : fichiers tres legers, adaptes au hors ligne.
Usage : python3 tools/faire-icones.py"""
import math, os, struct, zlib

# Palette fixe (couleurs plates, style icone d'application)
PALETTE = [
    (0, 0, 0),          # 0 transparent (coins)
    (27, 19, 56),       # 1 fond nuit
    (42, 30, 82),       # 2 halo 1
    (70, 42, 96),       # 3 halo 2
    (110, 58, 92),      # 4 halo 3
    (160, 84, 72),      # 5 halo 4
    (70, 62, 96),       # 6 mur sombre
    (98, 89, 124),      # 7 mur
    (124, 114, 150),    # 8 mur clair
    (44, 36, 68),       # 9 joint de mur
    (58, 50, 84),       # 10 joint / ombre dalle
    (168, 160, 192),    # 11 dalle claire
    (138, 130, 164),    # 12 dalle sombre
    (196, 166, 176),    # 13 dalle claire rechauffee
    (164, 132, 152),    # 14 dalle sombre rechauffee
    (232, 136, 58),     # 15 flamme externe
    (255, 184, 74),     # 16 flamme moyenne
    (255, 240, 176),    # 17 flamme coeur
    (74, 48, 26),       # 18 manche
    (58, 108, 214),     # 19 heros bleu
    (30, 58, 130),      # 20 heros contour
    (221, 227, 240),    # 21 acier
    (160, 170, 196),    # 22 acier sombre
    (20, 24, 40),       # 23 viseur sombre
    (224, 64, 86),      # 24 panache rouge
    (255, 208, 96),     # 25 or
    (196, 140, 40),     # 26 or sombre
]


def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)


def rounded_rect_sdf(x, y, hx, hy, r):
    qx = abs(x) - (hx - r)
    qy = abs(y) - (hy - r)
    ax, ay = max(qx, 0.0), max(qy, 0.0)
    return math.hypot(ax, ay) + min(max(qx, qy), 0.0) - r


def pixel(u, v, maskable):
    cx, cy = u - 0.5, v - 0.5
    if not maskable and rounded_rect_sdf(cx, cy, 0.5, 0.5, 0.17) > 0:
        return 0
    sc = 0.74 if maskable else 1.0
    rx, ry = 0.5, 0.585
    hx, hy = 0.31 * sc, 0.27 * sc
    wall = 0.085 * sc
    tx, ty = rx, ry - hy - wall * 0.45
    d2 = math.hypot(u - tx, v - ty)
    # fond + halo de la torche en anneaux plats
    col = 1
    if d2 < 0.36:
        col = 2
    if d2 < 0.27:
        col = 3
    if d2 < 0.19:
        col = 4
    if d2 < 0.12:
        col = 5
    d_outer = rounded_rect_sdf(u - rx, v - ry, hx + wall, hy + wall, 0.075 * sc)
    d_inner = rounded_rect_sdf(u - rx, v - ry, hx, hy, 0.02 * sc)
    if d_outer <= 0:
        if d_inner > 0:
            # mur en pierre, assises de briques
            row = int((v - (ry - hy - wall)) / (0.032 * sc + 0.0001))
            fy = ((v - (ry - hy - wall)) / (0.032 * sc)) % 1.0
            off = 0.045 * sc if row % 2 else 0.0
            fx = ((u - rx + off) / (0.09 * sc)) % 1.0
            if fy < 0.17 or fx < 0.07:
                col = 9
            elif v < ry - hy - wall * 0.55:
                col = 8
            elif v > ry + hy + wall * 0.45:
                col = 6
            else:
                col = 7
        else:
            # dalles en damier, joint sombre, liseré clair en haut
            tw = 2 * hx / 4.0
            th = 2 * hy / 3.0
            gx = (u - (rx - hx)) / tw
            gy = (v - (ry - hy)) / th
            ix, iy = int(gx), int(gy)
            fx, fy = gx - ix, gy - iy
            warm = d2 < 0.24
            if fx < 0.075 or fy < 0.09:
                col = 10
            elif ((ix + iy) % 2 == 0):
                col = 13 if warm else 11
            else:
                col = 14 if warm else 12
            if not warm and d2 < 0.30 and ((ix + iy) % 2 == 0) and fy > 0.2 and fy < 0.75:
                col = 12
    # torche : manche puis flamme en trois couches
    if abs(u - tx) < 0.022 * sc and 0.0 < (v - ty) < 0.105 * sc:
        col = 18
    fx2 = (u - tx) / (0.072 * sc)
    fy2 = (v - ty) / (0.125 * sc)
    fl = fx2 * fx2 + (fy2 + 0.35) ** 2 * (1.0 + 0.8 * max(0.0, -fy2))
    if fl < 1.0:
        col = 15
    fl2 = (fx2 / 0.68) ** 2 + ((fy2 + 0.38) / 0.72) ** 2 * (1.0 + 0.8 * max(0.0, -fy2))
    if fl2 < 1.0:
        col = 16
    fl3 = (fx2 / 0.36) ** 2 + ((fy2 + 0.30) / 0.45) ** 2
    if fl3 < 1.0:
        col = 17
    # heros : petit chevalier au centre
    px0, py0 = rx - 0.015 * sc, ry + 0.075 * sc
    dh = math.hypot(u - px0, v - py0)
    if dh < 0.082 * sc:
        col = 19
        if dh > 0.066 * sc:
            col = 20
        if v > py0 + 0.025 * sc and abs(u - px0) < 0.03 * sc:
            col = 20
    # epauliere acier a gauche
    if math.hypot(u - (px0 - 0.05 * sc), v - (py0 + 0.015 * sc)) < 0.03 * sc:
        col = 22
    # heaume
    dh2 = math.hypot(u - px0, v - (py0 - 0.045 * sc))
    if dh2 < 0.046 * sc:
        col = 21
        if dh2 > 0.036 * sc and v > py0 - 0.05 * sc:
            col = 22
        if abs(v - (py0 - 0.038 * sc)) < 0.011 * sc and abs(u - px0) < 0.034 * sc:
            col = 23
    # panache rouge
    if math.hypot(u - (px0 - 0.028 * sc), v - (py0 - 0.092 * sc)) < 0.026 * sc:
        col = 24
    # bouclier dore a gauche
    ds = math.hypot(u - (px0 - 0.075 * sc), v - (py0 + 0.02 * sc))
    if ds < 0.038 * sc:
        col = 26 if ds > 0.03 * sc else 25
        if ds < 0.016 * sc:
            col = 19
    return col


def make_icon(size, maskable):
    px = bytearray(size * size)
    i = 0
    for y in range(size):
        v = (y + 0.5) / size
        for x in range(size):
            u = (x + 0.5) / size
            px[i] = pixel(u, v, maskable)
            i += 1
    return px


def write_png_indexed(path, w, h, idx_pixels):
    pal = bytearray()
    for c in PALETTE:
        pal += bytes(c)
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw += idx_pixels[y * w:(y + 1) * w]
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 3, 0, 0, 0)) \
        + chunk(b'PLTE', bytes(pal)) + chunk(b'tRNS', bytes([0] + [255] * (len(PALETTE) - 1))) \
        + chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)


SVG = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#1b1338"/>
  <circle cx="32" cy="17" r="15" fill="#462a60"/>
  <circle cx="32" cy="17" r="10" fill="#6e3a5c"/>
  <rect x="10" y="21" width="44" height="33" rx="7" fill="#625980"/>
  <g fill="#2c2444"><rect x="12" y="25" width="40" height="1.6"/><rect x="12" y="31" width="40" height="1.6"/><rect x="12" y="37" width="40" height="1.6"/><rect x="12" y="43" width="40" height="1.6"/><rect x="12" y="49" width="40" height="1.6"/></g>
  <rect x="15" y="29" width="34" height="23" rx="2" fill="#a8a0c0"/>
  <g fill="#8a82a4"><rect x="15" y="29" width="11.3" height="7.6"/><rect x="37.7" y="29" width="11.3" height="7.6"/><rect x="26.3" y="36.6" width="11.4" height="7.7"/><rect x="15" y="44.3" width="11.3" height="7.7"/><rect x="37.7" y="44.3" width="11.3" height="7.7"/></g>
  <g fill="#c4a6b0"><rect x="26.3" y="29" width="11.4" height="7.6"/><rect x="15" y="36.6" width="11.3" height="7.7"/><rect x="37.7" y="36.6" width="11.3" height="7.7"/><rect x="26.3" y="44.3" width="11.4" height="7.7"/></g>
  <rect x="30.6" y="23" width="2.8" height="8" rx="1.2" fill="#4a3018"/>
  <ellipse cx="32" cy="15.5" rx="4.8" ry="7.8" fill="#e8883a"/>
  <ellipse cx="32" cy="17.2" rx="3.2" ry="5.2" fill="#ffb84a"/>
  <ellipse cx="32" cy="19" rx="1.7" ry="2.8" fill="#fff0b0"/>
  <circle cx="31" cy="45" r="5.2" fill="#1e3a82"/>
  <circle cx="31" cy="45" r="4.2" fill="#3a6cd6"/>
  <circle cx="30.4" cy="38.6" r="3.2" fill="#dde3f0"/>
  <rect x="27.4" y="37.7" width="6" height="1.6" rx="0.8" fill="#141828"/>
  <circle cx="28.6" cy="34.4" r="1.7" fill="#e04056"/>
  <circle cx="25.6" cy="46" r="2.9" fill="#c48c28"/>
  <circle cx="25.6" cy="46" r="2.2" fill="#ffd060"/>
  <circle cx="25.6" cy="46" r="1.1" fill="#3a6cd6"/>
</svg>
'''


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.normpath(os.path.join(here, '..', 'icons'))
    os.makedirs(out, exist_ok=True)
    for name, size, mask in [('icon-192.png', 192, False), ('icon-512.png', 512, False), ('icon-maskable-512.png', 512, True)]:
        px = make_icon(size, mask)
        write_png_indexed(os.path.join(out, name), size, size, px)
        print('ok', name)
    with open(os.path.normpath(os.path.join(here, '..', 'icon.svg')), 'w') as f:
        f.write(SVG)
    print('ok icon.svg')


if __name__ == '__main__':
    main()
