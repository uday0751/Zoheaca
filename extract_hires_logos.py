import os
from PIL import Image

src_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787663219299.jpg"
public_dir = "frontend/public"

img = Image.open(src_path)
w, h = img.size
print(f"Reference image size: {w}x{h}")

# The logo strip in media_1787663219299.jpg is located between y=500 and y=565 (approx 0.55 to 0.62 of height)
# Let's find the exact logo strip coordinates:
strip_y1 = int(h * 0.505)
strip_y2 = int(h * 0.575)

# Logo coordinates across width:
logos = {
    "brand-logo-max.png": (int(w * 0.08), strip_y1, int(w * 0.17), strip_y2),
    "brand-logo-apollo.png": (int(w * 0.23), strip_y1, int(w * 0.315), strip_y2),
    "brand-logo-fortis.png": (int(w * 0.37), strip_y1, int(w * 0.46), strip_y2),
    "brand-logo-manipal.png": (int(w * 0.51), strip_y1, int(w * 0.605), strip_y2),
    "brand-logo-drlal.png": (int(w * 0.65), strip_y1, int(w * 0.74), strip_y2),
    "brand-logo-metropolis.png": (int(w * 0.79), strip_y1, int(w * 0.89), strip_y2),
}

for name, box in logos.items():
    cropped = img.crop(box)
    # Upscale 2x with Lanczos for ultra crisp display
    cw, ch = cropped.size
    cropped_hires = cropped.resize((cw * 3, ch * 3), Image.LANCZOS)
    cropped_hires.save(os.path.join(public_dir, name), "PNG")
    print(f"Saved {name} with size {cropped_hires.size}")
