import os
from PIL import Image

src_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787663219299.jpg"
public_dir = "frontend/public"

img = Image.open(src_path)
w, h = img.size

# In media_1787663219299.jpg, the strip of 6 logos is centered around y=410 to 475 (approx 0.505 to 0.57)
strip_y1 = int(h * 0.495)
strip_y2 = int(h * 0.575)

# Full brand logo crops (mark + wordmark)
logos = {
    "brand-logo-max.png": (int(w * 0.082), strip_y1, int(w * 0.165), strip_y2),
    "brand-logo-apollo.png": (int(w * 0.23), strip_y1, int(w * 0.305), strip_y2),
    "brand-logo-fortis.png": (int(w * 0.37), strip_y1, int(w * 0.455), strip_y2),
    "brand-logo-manipal.png": (int(w * 0.51), strip_y1, int(w * 0.60), strip_y2),
    "brand-logo-drlal.png": (int(w * 0.652), strip_y1, int(w * 0.738), strip_y2),
    "brand-logo-metropolis.png": (int(w * 0.792), strip_y1, int(w * 0.885), strip_y2),
}

for name, box in logos.items():
    cropped = img.crop(box)
    cw, ch = cropped.size
    cropped_hires = cropped.resize((cw * 3, ch * 3), Image.LANCZOS)
    cropped_hires.save(os.path.join(public_dir, name), "PNG")
    print(f"Saved {name} with size {cropped_hires.size}")
