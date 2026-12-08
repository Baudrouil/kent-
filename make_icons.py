#!/usr/bin/env python3
"""Génère les icônes Kent (PNG, Python pur) : fond marine, lettre K blanche avec une jambe rouge."""
import zlib, struct

NAVY = (11, 27, 58); WHITE = (244, 246, 250); RED = (200, 16, 46)

def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2) ** 0.5

def color_at(x, y):
    # x,y dans [0,1]
    # barre verticale (capsule)
    if seg_dist(x, y, 0.34, 0.27, 0.34, 0.73) <= 0.055: return WHITE
    # bras haut
    if seg_dist(x, y, 0.37, 0.52, 0.66, 0.27) <= 0.055: return WHITE
    # jambe rouge
    if seg_dist(x, y, 0.45, 0.48, 0.68, 0.73) <= 0.055: return RED
    return NAVY

def render(size, ss=3):
    rows = []
    for j in range(size):
        row = bytearray([0])
        for i in range(size):
            r = g = b = 0
            for sj in range(ss):
                for si in range(ss):
                    c = color_at((i + (si + .5) / ss) / size, (j + (sj + .5) / ss) / size)
                    r += c[0]; g += c[1]; b += c[2]
            n = ss * ss
            row += bytes((r // n, g // n, b // n))
        rows.append(bytes(row))
    return b''.join(rows)

def png(size, path):
    raw = render(size)
    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) \
        + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    open(path, 'wb').write(data)

png(192, 'icon-192.png'); png(512, 'icon-512.png'); png(180, 'apple-touch-icon.png')
print('Icônes générées.')
