"""Generate crisp BetterChess icons (16, 32, 48, 128 px) with 4x supersampling."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

S = 1024
CX = CY = S // 2

out_dir = Path(__file__).resolve().parent.parent / "public" / "icons"
out_dir.mkdir(parents=True, exist_ok=True)

# 1. Dark obsidian squircle with subtle vertical gradient
base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
grad = Image.new("RGBA", (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(grad)
top_rgb = (12, 13, 24)
bot_rgb = (24, 26, 48)
for y in range(S):
    t = y / (S - 1)
    r = int(top_rgb[0] * (1 - t) + bot_rgb[0] * t)
    g = int(top_rgb[1] * (1 - t) + bot_rgb[1] * t)
    b = int(top_rgb[2] * (1 - t) + bot_rgb[2] * t)
    gd.line([(0, y), (S, y)], fill=(r, g, b, 255))

pad = 40
radius = 220
mask = Image.new("L", (S, S), 0)
md = ImageDraw.Draw(mask)
md.rounded_rectangle([pad, pad, S - pad, S - pad], radius=radius, fill=255)
base = Image.composite(grad, base, mask)

# 2. Violet & electric blue ambient glow
glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
gld = ImageDraw.Draw(glow)
gld.ellipse([CX - 300, CY - 260, CX + 220, CY + 260], fill=(139, 92, 246, 85))
gld.ellipse([CX - 180, CY - 140, CX + 300, CY + 300], fill=(59, 130, 246, 75))
glow = glow.filter(ImageFilter.GaussianBlur(95))
glow_clipped = Image.new("RGBA", (S, S), (0, 0, 0, 0))
glow_clipped = Image.composite(glow, glow_clipped, mask)
base = Image.alpha_composite(base, glow_clipped)

# 3. Crisp inner border
border_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
bd = ImageDraw.Draw(border_layer)
bd.rounded_rectangle(
    [pad + 6, pad + 6, S - pad - 6, S - pad - 6],
    radius=radius - 6,
    outline=(109, 92, 214, 185),
    width=14,
)
base = Image.alpha_composite(base, border_layer)

# 4. Bold minimalist Crown / Knight-King emblem (reads sharply even at 16px)
emblem_mask = Image.new("L", (S, S), 0)
ed = ImageDraw.Draw(emblem_mask)

# Crown silhouette
crown_pts = [
    (256, 650),
    (216, 370),
    (386, 480),
    (512, 260),
    (638, 480),
    (808, 370),
    (768, 650),
]
ed.polygon(crown_pts, fill=255)

# Three crisp jewel circles at crown peaks
for jx, jy, jr in ((216, 355, 36), (512, 245, 44), (808, 355, 36)):
    ed.ellipse([jx - jr, jy - jr, jx + jr, jy + jr], fill=255)

# Bold rounded base bar
ed.rounded_rectangle([244, 688, 780, 778], radius=34, fill=255)

# Subtle 2x2 chess-checkered cutout inside base bar? Keep solid for 16px clarity,
# add a sleek bright diamond cutout in the center of the crown instead.
diamond = [(512, 465), (566, 535), (512, 605), (458, 535)]
ed.polygon(diamond, fill=0)

emblem_grad = Image.new("RGBA", (S, S), (0, 0, 0, 0))
egd = ImageDraw.Draw(emblem_grad)
c1 = (167, 139, 250)  # Soft violet
c2 = (59, 130, 246)   # Electric blue
for y in range(S):
    t = y / (S - 1)
    r = int(c1[0] * (1 - t) + c2[0] * t)
    g = int(c1[1] * (1 - t) + c2[1] * t)
    b = int(c1[2] * (1 - t) + c2[2] * t)
    egd.line([(0, y), (S, y)], fill=(r, g, b, 255))

emblem_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
emblem_layer = Image.composite(emblem_grad, emblem_layer, emblem_mask)
base = Image.alpha_composite(base, emblem_layer)

for size in (16, 32, 48, 128):
    resized = base.resize((size, size), Image.Resampling.LANCZOS)
    resized.save(out_dir / f"icon{size}.png", format="PNG")

print("BETTERCHESS_ICONS_OK")
