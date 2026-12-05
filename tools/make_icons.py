#!/usr/bin/env python3
"""Generate the aip icon set: black tile with a white line-art parcel."""

from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 64
SS = 16  # supersampling factor
STROKE = 4.0
BG = (0, 0, 0)
FG = (255, 255, 255)
RADIUS = 14.0
MASKABLE_SCALE = 0.82

# Isometric cube: top face A-B-C-D, three vertical edges, two bottom edges.
A = (32.0, 11.0)
B = (52.0, 22.0)
C = (32.0, 33.0)
D = (12.0, 22.0)
D2 = (12.0, 42.0)
C2 = (32.0, 53.0)
B2 = (52.0, 42.0)

TAPE = (((A[0] + D[0]) / 2, (A[1] + D[1]) / 2), ((B[0] + C[0]) / 2, (B[1] + C[1]) / 2))

STROKES = [
    [A, B, C, D, A],
    [D, D2],
    [C, C2],
    [B, B2],
    [D2, C2],
    [B2, C2],
    list(TAPE),
]

SVG = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" role="img" aria-label="aip package">
  <rect width="{SIZE}" height="{SIZE}" rx="{RADIUS:g}" fill="#000000"/>
  <g fill="none" stroke="#ffffff" stroke-width="{STROKE:g}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M{A[0]:g} {A[1]:g} L{B[0]:g} {B[1]:g} L{C[0]:g} {C[1]:g} L{D[0]:g} {D[1]:g} Z"/>
    <path d="M{D[0]:g} {D[1]:g} V{D2[1]:g} M{C[0]:g} {C[1]:g} V{C2[1]:g} M{B[0]:g} {B[1]:g} V{B2[1]:g}"/>
    <path d="M{D2[0]:g} {D2[1]:g} L{C2[0]:g} {C2[1]:g} L{B2[0]:g} {B2[1]:g}"/>
    <path d="M{TAPE[0][0]:g} {TAPE[0][1]:g} L{TAPE[1][0]:g} {TAPE[1][1]:g}"/>
  </g>
</svg>
"""


def render(px: int, rounded: bool = True, scale: float = 1.0) -> Image.Image:
    k = (px / SIZE) * SS
    img = Image.new("RGBA", (px * SS, px * SS), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    if rounded:
        draw.rounded_rectangle([0, 0, SIZE * k - 1, SIZE * k - 1], radius=RADIUS * k, fill=BG)
    else:
        draw.rectangle([0, 0, SIZE * k, SIZE * k], fill=BG)
    width = max(1, round(STROKE * k))
    mid = SIZE / 2

    def pt(x: float, y: float) -> tuple[float, float]:
        if scale != 1.0:
            x = mid + (x - mid) * scale
            y = mid + (y - mid) * scale
        return x * k, y * k

    for points in STROKES:
        pts = [pt(x, y) for x, y in points]
        draw.line(pts, fill=FG, width=width, joint="curve")
        r = width / 2
        for x, y in pts:
            draw.ellipse([x - r, y - r, x + r, y + r], fill=FG)
    return img.resize((px, px), Image.LANCZOS)


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    (root / "favicon.svg").write_text(SVG, encoding="utf-8")
    for name, px in (("favicon-32.png", 32), ("favicon-192.png", 192), ("apple-touch-icon.png", 180)):
        render(px).save(root / name)
    render(192).save(root / "icon-192.png")
    render(512).save(root / "icon-512.png")
    render(512, rounded=False, scale=MASKABLE_SCALE).save(root / "icon-maskable-512.png")
    render(256).save(root / "favicon.ico", sizes=[(32, 32), (48, 48), (64, 64), (256, 256)])
    print("icons written to", root)


if __name__ == "__main__":
    main()
