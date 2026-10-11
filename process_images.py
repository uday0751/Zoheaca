import os
from PIL import Image, ImageFilter, ImageOps
import numpy as np

public_dir = "frontend/public"

# 1. Process AI Robot Image (Card 2) - Remove white/light-grey background to create transparent PNG
ai_path = os.path.join(public_dir, "feature-card-ai.jpg")
if os.path.exists(ai_path):
    img = Image.open(ai_path).convert("RGBA")
    data = np.array(img, dtype=np.float32)
    
    # Calculate difference from white/light-grey background
    r, g, b, a = data[:, :, 0], data[:, :, 1], data[:, :, 2], data[:, :, 3]
    
    # Background brightness
    brightness = (r + g + b) / 3.0
    
    # Alpha mask based on distance from white (245-255)
    # If brightness is > 240 and color variance is low (gray/white background)
    var = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(b - r))
    
    # Identify background pixels
    is_bg = (brightness > 235) & (var < 15)
    
    # Smooth alpha transition
    alpha = 255.0 * np.ones_like(brightness)
    # Near edges where brightness is 220-245 and var is low
    bg_factor = np.clip((brightness - 225) / 25.0, 0.0, 1.0) * (var < 20).astype(np.float32)
    alpha = 255.0 * (1.0 - bg_factor)
    alpha[is_bg] = 0.0
    
    data[:, :, 3] = alpha
    result = Image.fromarray(data.astype(np.uint8))
    result.save(os.path.join(public_dir, "feature-card-ai-transparent.png"), "PNG")
    print("AI robot transparent PNG created successfully!")

# 2. Process Family Image (Card 3) - Create feathered smooth fade on left edge
family_path = os.path.join(public_dir, "feature-card-family.jpg")
if os.path.exists(family_path):
    img = Image.open(family_path).convert("RGBA")
    w, h = img.size
    
    # Create an alpha gradient on the left edge so it dissolves seamlessly into the card
    alpha_mask = np.ones((h, w), dtype=np.float32) * 255.0
    
    # Left 25% fades from 0 to 255 smoothly
    fade_w = int(w * 0.3)
    for x in range(fade_w):
        factor = (x / float(fade_w)) ** 1.5
        alpha_mask[:, x] = 255.0 * factor
        
    data = np.array(img, dtype=np.float32)
    data[:, :, 3] = alpha_mask
    result = Image.fromarray(data.astype(np.uint8))
    result.save(os.path.join(public_dir, "feature-card-family-blend.png"), "PNG")
    print("Family photo blend PNG created successfully!")

# 3. Process CTA Banner Family Image - Feather left, top, bottom edges to blend into blue banner
cta_path = os.path.join(public_dir, "cta-banner-family.jpg")
if os.path.exists(cta_path):
    img = Image.open(cta_path).convert("RGBA")
    w, h = img.size
    alpha_mask = np.ones((h, w), dtype=np.float32) * 255.0
    
    # Left fade
    fade_w = int(w * 0.2)
    for x in range(fade_w):
        factor = (x / float(fade_w)) ** 1.5
        alpha_mask[:, x] *= factor
        
    # Top fade
    fade_h = int(h * 0.12)
    for y in range(fade_h):
        factor = (y / float(fade_h)) ** 1.5
        alpha_mask[y, :] *= factor
        
    # Bottom fade
    for y in range(h - fade_h, h):
        factor = ((h - 1 - y) / float(fade_h)) ** 1.5
        alpha_mask[y, :] *= factor
        
    data = np.array(img, dtype=np.float32)
    data[:, :, 3] = alpha_mask
    result = Image.fromarray(data.astype(np.uint8))
    result.save(os.path.join(public_dir, "cta-banner-family-blend.png"), "PNG")
    print("CTA banner family blend PNG created successfully!")
