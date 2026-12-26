# -*- coding: utf-8 -*-
"""Génère les icônes PWA SVG et PNG (sans dépendance externe, zlib/struct uniquement)."""

from pathlib import Path
import struct
import zlib
import math

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

ICON_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1b3a30"/>
      <stop offset="60%" stop-color="#1f5c4a"/>
      <stop offset="100%" stop-color="#2b5b84"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <path d="M56 392 L176 232 L252 318 L340 184 L456 392 Z" fill="#ffffff" opacity="0.22"/>
  <path d="M300 245 L340 184 L380 245 L354 236 L340 250 L326 236 Z" fill="#ffffff" opacity="0.88"/>
  <g transform="translate(106, 98) scale(12.5)" fill="none" stroke="#f7f5f0" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
    <path d="M16 7h.01" />
    <path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20" />
    <path d="m20 7 2 .5-2 .5" />
    <path d="M10 18v3" />
    <path d="M14 17.75V21" />
    <path d="M7 18a6 6 0 0 0 3.84-10.61" />
  </g>
</svg>
"""


def write_png(path: Path, size: int) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    raw_rows = bytearray()
    for y in range(size):
        raw_rows.append(0)  # filter type 0
        ny = y / size
        for x in range(size):
            nx = x / size
            # Gradient forest pine -> glacier
            t = min(1.0, max(0.0, (nx + ny) * 0.52))
            r = int(27 + (43 - 27) * t)
            g = int(58 + (91 - 58) * t)
            b = int(48 + (132 - 48) * t)

            # Simple crisp mountain peak silhouette
            peak1 = 0.78 - 0.34 * max(0.0, 1.0 - abs(nx - 0.36) / 0.25)
            peak2 = 0.78 - 0.44 * max(0.0, 1.0 - abs(nx - 0.63) / 0.28)
            m_y = min(peak1, peak2)
            if ny >= m_y and ny <= 0.80 and 0.10 <= nx <= 0.90:
                if ny < peak2 + 0.10 and abs(nx - 0.63) < 0.08:
                    r, g, b = 242, 246, 249
                else:
                    r = int(r * 0.55 + 245 * 0.45)
                    g = int(g * 0.55 + 245 * 0.45)
                    b = int(b * 0.55 + 245 * 0.45)

            # Subtle golden soaring bird arc (V-shape wings)
            dx = nx - 0.40
            dy = ny - 0.30
            if abs(dx) < 0.18:
                wing_y = -0.055 * math.sin(min(1.0, abs(dx) / 0.18) * math.pi)
                if abs(dy - wing_y) < 0.022 * (1.0 - abs(dx) / 0.22):
                    r, g, b = 247, 245, 240

            raw_rows.extend((r, g, b, 255))

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), 6)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    path.write_bytes(png)


(OUT / "icon.svg").write_text(ICON_SVG, encoding="utf-8")
write_png(OUT / "icon-192.png", 192)
write_png(OUT / "icon-512.png", 512)
write_png(OUT / "apple-touch-icon.png", 180)
print("Generated PWA icons in", OUT)
