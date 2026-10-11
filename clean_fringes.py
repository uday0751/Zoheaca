import os
from PIL import Image, ImageFilter
import numpy as np

img_path = "frontend/public/cta-banner-family-perfect.png"
if os.path.exists(img_path):
    img = Image.open(img_path).convert("RGBA")
    w, h = img.size
    data = np.array(img, dtype=np.uint8)
    
    # Check bottom 15 rows for any isolated stray pixels and clean them
    # If a pixel in the bottom rows doesn't have enough opaque neighbors, clear it
    alpha = data[:, :, 3]
    
    # Remove any stray speckles near the bottom
    for y in range(h - 8, h):
        for x in range(w):
            # If it's isolated or faint, make it 0
            if alpha[y, x] < 200:
                alpha[y, x] = 0
                
    # Also clean left/right outer 5% fringes
    for y in range(h):
        for x in range(int(w * 0.1)):
            if alpha[y, x] < 220:
                alpha[y, x] = 0
        for x in range(int(w * 0.9), w):
            if alpha[y, x] < 220:
                alpha[y, x] = 0
                
    data[:, :, 3] = alpha
    
    clean_img = Image.fromarray(data)
    clean_img.save("frontend/public/cta-banner-family-perfect.png", "PNG")
    print("Cleaned fringes from CTA family image successfully!")
