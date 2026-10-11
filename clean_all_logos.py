import os
from PIL import Image
import numpy as np

src_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787663219299.jpg"
public_dir = "frontend/public"

img = Image.open(src_path)
w, h = img.size
np_img = np.array(img)

# Exact Y band for the logos: 426 to 482
y_min = 426
y_max = 482

regions = [
    ("brand-logo-max.png", 83, 170),
    ("brand-logo-apollo.png", 233, 313),
    ("brand-logo-fortis.png", 375, 465),
    ("brand-logo-manipal.png", 521, 612),
    ("brand-logo-drlal.png", 664, 758),
    ("brand-logo-metropolis.png", 810, 906),
]

for filename, x1, x2 in regions:
    sub = np_img[y_min:y_max, x1:x2]
    r, g, b = sub[:, :, 0], sub[:, :, 1], sub[:, :, 2]
    is_content = ((r < 238) | (g < 238) | (b < 238))
    
    rows = np.any(is_content, axis=1)
    cols = np.any(is_content, axis=0)
    
    if np.any(rows) and np.any(cols):
        rmin, rmax = np.where(rows)[0][[0, -1]]
        cmin, cmax = np.where(cols)[0][[0, -1]]
        
        pad = 4
        final_y1 = max(0, y_min + rmin - pad)
        final_y2 = min(h, y_min + rmax + pad)
        final_x1 = max(0, x1 + cmin - pad)
        final_x2 = min(w, x1 + cmax + pad)
        
        crop = img.crop((final_x1, final_y1, final_x2, final_y2))
        cw, ch = crop.size
        
        hires = crop.resize((cw * 4, ch * 4), Image.LANCZOS)
        
        # Also convert pure white/off-white background to transparent (except Dr Lal yellow box)
        if "drlal" not in filename:
            rgba = hires.convert("RGBA")
            data = np.array(rgba)
            r_c, g_c, b_c = data[:, :, 0], data[:, :, 1], data[:, :, 2]
            is_bg = (r_c > 238) & (g_c > 238) & (b_c > 238)
            data[:, :, 3] = np.where(is_bg, 0, 255).astype(np.uint8)
            hires = Image.fromarray(data)
            
        hires.save(os.path.join(public_dir, filename), "PNG")
        print(f"Saved transparent clean {filename} (size {hires.size})")
