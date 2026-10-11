import os
from PIL import Image
import numpy as np

public_dir = "frontend/public"

# Clean AI Robot Image to be 100% transparent around the robot
ai_path = os.path.join(public_dir, "feature-card-ai.jpg")
if os.path.exists(ai_path):
    img = Image.open(ai_path).convert("RGBA")
    data = np.array(img, dtype=np.float32)
    r, g, b, a = data[:, :, 0], data[:, :, 1], data[:, :, 2], data[:, :, 3]
    
    # Calculate saturation / color variance
    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)
    diff = max_c - min_c
    brightness = (r + g + b) / 3.0
    
    # Background in this studio render is near neutral light grey/white (brightness > 215, diff < 20)
    # The robot itself has blue accents (high diff) and white body parts with blue shading or dark visor
    # Only clear the background areas:
    # We can detect the outer background using flood fill or distance threshold
    is_bg = (brightness > 215) & (diff < 18)
    
    alpha = np.where(is_bg, 0.0, 255.0).astype(np.float32)
    
    # Smooth edges slightly
    data[:, :, 3] = alpha
    result = Image.fromarray(data.astype(np.uint8))
    result.save(os.path.join(public_dir, "feature-card-ai-clean.png"), "PNG")
    print("Clean AI PNG saved successfully!")

# Clean Family Image: Remove the white background behind the family so they are on transparent PNG!
family_path = os.path.join(public_dir, "feature-card-family.jpg")
if os.path.exists(family_path):
    img = Image.open(family_path).convert("RGBA")
    data = np.array(img, dtype=np.float32)
    r, g, b, a = data[:, :, 0], data[:, :, 1], data[:, :, 2], data[:, :, 3]
    
    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)
    diff = max_c - min_c
    brightness = (r + g + b) / 3.0
    
    # Background is pure white/light grey (brightness > 230, diff < 15)
    is_bg = (brightness > 230) & (diff < 15)
    
    # Create smooth gradient fade on the left 35% of the photo
    w, h = img.size
    alpha = np.where(is_bg, 0.0, 255.0).astype(np.float32)
    
    fade_w = int(w * 0.35)
    for x in range(fade_w):
        factor = (x / float(fade_w)) ** 2.0
        alpha[:, x] *= factor
        
    data[:, :, 3] = alpha
    result = Image.fromarray(data.astype(np.uint8))
    result.save(os.path.join(public_dir, "feature-card-family-clean.png"), "PNG")
    print("Clean Family PNG saved successfully!")
