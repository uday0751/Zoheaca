import os
from PIL import Image
import numpy as np

src_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787663219299.jpg"
public_dir = "frontend/public"

img = Image.open(src_path)
w, h = img.size

# Search band between y=480 and y=600
y_min = int(h * 0.48)
y_max = int(h * 0.60)

# 6 approximate X centers:
# 1. MAX: ~0.12 * w
# 2. Apollo: ~0.265 * w
# 3. Fortis: ~0.41 * w
# 4. Manipal: ~0.55 * w
# 5. Dr Lal: ~0.695 * w
# 6. Metropolis: ~0.84 * w

regions = [
    ("brand-logo-max.png", int(w * 0.07), int(w * 0.18)),
    ("brand-logo-apollo.png", int(w * 0.21), int(w * 0.32)),
    ("brand-logo-fortis.png", int(w * 0.35), int(w * 0.47)),
    ("brand-logo-manipal.png", int(w * 0.49), int(w * 0.61)),
    ("brand-logo-drlal.png", int(w * 0.63), int(w * 0.75)),
    ("brand-logo-metropolis.png", int(w * 0.77), int(w * 0.90)),
]

np_img = np.array(img)

for filename, x1, x2 in regions:
    sub = np_img[y_min:y_max, x1:x2]
    # Find non-white pixels (diff > 15 or brightness < 240)
    r, g, b = sub[:, :, 0], sub[:, :, 1], sub[:, :, 2]
    is_content = ((r < 235) | (g < 235) | (b < 235))
    
    rows = np.any(is_content, axis=1)
    cols = np.any(is_content, axis=0)
    
    if np.any(rows) and np.any(cols):
        rmin, rmax = np.where(rows)[0][[0, -1]]
        cmin, cmax = np.where(cols)[0][[0, -1]]
        
        # Add padding
        pad = 6
        final_y1 = max(0, y_min + rmin - pad)
        final_y2 = min(h, y_min + rmax + pad)
        final_x1 = max(0, x1 + cmin - pad)
        final_x2 = min(w, x1 + cmax + pad)
        
        crop = img.crop((final_x1, final_y1, final_x2, final_y2))
        cw, ch = crop.size
        # upscale 4x
        hires = crop.resize((cw * 4, ch * 4), Image.LANCZOS)
        hires.save(os.path.join(public_dir, filename), "PNG")
        print(f"Perfect auto-bounded {filename}: size {hires.size} from ({final_x1}, {final_y1}) to ({final_x2}, {final_y2})")
