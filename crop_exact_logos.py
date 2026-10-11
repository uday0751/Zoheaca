import os
from PIL import Image
import numpy as np

src_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787663219299.jpg"
public_dir = "frontend/public"

img = Image.open(src_path)
w, h = img.size

# Exact strip coordinates
# Y-range from top of the logo mark to bottom of the subtitle text
y1 = int(h * 0.508)
y2 = int(h * 0.572)

logos = {
    "brand-logo-max.png": (int(w * 0.084), y1, int(w * 0.165), y2),
    "brand-logo-apollo.png": (int(w * 0.233), y1, int(w * 0.308), y2),
    "brand-logo-fortis.png": (int(w * 0.370), y1, int(w * 0.450), y2),
    "brand-logo-manipal.png": (int(w * 0.512), y1, int(w * 0.598), y2),
    "brand-logo-drlal.png": (int(w * 0.655), y1, int(w * 0.735), y2),
    "brand-logo-metropolis.png": (int(w * 0.793), y1, int(w * 0.885), y2),
}

for name, box in logos.items():
    cropped = img.crop(box)
    cw, ch = cropped.size
    # 4x upscale for sharpness
    cropped_hires = cropped.resize((cw * 4, ch * 4), Image.LANCZOS)
    cropped_hires.save(os.path.join(public_dir, name), "PNG")
    print(f"Saved {name} with size {cropped_hires.size}")
