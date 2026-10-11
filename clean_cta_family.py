import os
from PIL import Image
import numpy as np

public_dir = "frontend/public"
cta_path = os.path.join(public_dir, "cta-banner-family.jpg")

if os.path.exists(cta_path):
    img = Image.open(cta_path).convert("RGBA")
    data = np.array(img, dtype=np.float32)
    r, g, b, a = data[:, :, 0], data[:, :, 1], data[:, :, 2], data[:, :, 3]
    
    # In cta-banner-family.jpg, background is solid blue (b is dominant: b > 140, b > r + 35, b > g + 10)
    is_blue_bg = (b > 130) & (b > r + 30) & (r < 140)
    
    # Feather edges where it's transitioning
    alpha = np.where(is_blue_bg, 0.0, 255.0).astype(np.float32)
    
    data[:, :, 3] = alpha
    result = Image.fromarray(data.astype(np.uint8))
    result.save(os.path.join(public_dir, "cta-banner-family-cutout.png"), "PNG")
    print("CTA family cutout PNG created successfully!")
