import os
from PIL import Image
import numpy as np

src_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787663219299.jpg"
public_dir = "frontend/public"

img = Image.open(src_path)
w, h = img.size
np_img = np.array(img)

# Exact marks (just the emblem without text, or full compact mark)
marks = {
    # Apollo emblem mark (the blue figure + golden flame)
    "brand-mark-apollo.png": (240, 428, 274, 465),
    # MAX shield mark (the blue shield + green star)
    "brand-mark-max.png": (87, 442, 110, 474),
    # Fortis hands mark (the green figure + red line)
    "brand-mark-fortis.png": (377, 432, 407, 467),
    # Dr Lal compact mark
    "brand-mark-drlal.png": (665, 438, 755, 473),
}

for filename, (x1, y1, x2, y2) in marks.items():
    crop = img.crop((x1, y1, x2, y2))
    cw, ch = crop.size
    hires = crop.resize((cw * 6, ch * 6), Image.LANCZOS)
    
    # Remove white bg for Apollo, MAX, Fortis
    if "drlal" not in filename:
        rgba = hires.convert("RGBA")
        data = np.array(rgba)
        r_c, g_c, b_c = data[:, :, 0], data[:, :, 1], data[:, :, 2]
        is_bg = (r_c > 230) & (g_c > 230) & (b_c > 230)
        data[:, :, 3] = np.where(is_bg, 0, 255).astype(np.uint8)
        hires = Image.fromarray(data)
        
    hires.save(os.path.join(public_dir, filename), "PNG")
    print(f"Saved mark {filename} (size {hires.size})")
