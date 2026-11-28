#!/usr/bin/env python3
"""Generate crisp PWA icons for Omnibus."""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"


def render_icon(size: int) -> Image.Image:
    # Supersample 4x for clean anti-aliased edges
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (15, 23, 42, 255))  # #0f172a Slate 900
    draw = ImageDraw.Draw(img)

    # Subtle radial-like layered circles in background
    draw.ellipse(
        [int(s * 0.08), int(s * 0.08), int(s * 0.92), int(s * 0.92)],
        fill=(22, 33, 56, 255),
    )

    # Outer golden ring ("O" for Omnibus + sun/lantern feel)
    pad = int(s * 0.19)
    ring_w = max(4, int(s * 0.085))
    draw.ellipse(
        [pad, pad, s - pad, s - pad],
        outline=(245, 158, 11, 255),  # Amber 500
        width=ring_w,
    )

    # Inner vermilion tone-arc / rising accent (sắc tone mark homage)
    dot_r = int(s * 0.065)
    cx, cy = int(s * 0.5), int(s * 0.54)
    draw.ellipse(
        [cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r],
        fill=(239, 68, 68, 255),  # Red 500
    )

    # Rising tone slash above center dot
    x1, y1 = int(s * 0.43), int(s * 0.39)
    x2, y2 = int(s * 0.60), int(s * 0.27)
    draw.line([(x1, y1), (x2, y2)], fill=(251, 191, 36, 255), width=max(4, int(s * 0.065)))
    # Round line caps
    cap_r = max(2, int(s * 0.032))
    draw.ellipse([x1 - cap_r, y1 - cap_r, x1 + cap_r, y1 + cap_r], fill=(251, 191, 36, 255))
    draw.ellipse([x2 - cap_r, y2 - cap_r, x2 + cap_r, y2 + cap_r], fill=(251, 191, 36, 255))

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    targets = {
        "icon-512.png": 512,
        "icon-192.png": 192,
        "apple-touch-icon.png": 180,
        "favicon.png": 64,
    }
    for name, size in targets.items():
        render_icon(size).save(PUBLIC_DIR / name, format="PNG")
        print(f"Created {name} ({size}x{size})")


if __name__ == "__main__":
    main()
