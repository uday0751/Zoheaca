import os
from PIL import Image
import numpy as np

img_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\cta_family_clean_1787664551003.jpg"
out_path = "frontend/public/cta-banner-family-perfect.png"

img = Image.open(img_path).convert("RGBA")
data = np.array(img, dtype=np.float32)
r, g, b, a = data[:, :, 0], data[:, :, 1], data[:, :, 2], data[:, :, 3]

# The checkerboard pattern consists of light gray (approx 190-210) and white (approx 245-255) with 0 saturation (r==g==b)
max_c = np.maximum(np.maximum(r, g), b)
min_c = np.minimum(np.minimum(r, g), b)
diff = max_c - min_c

# Checkerboard pixels have very low diff (< 10) and are outside the people
# Let's also check flood fill from corners or simple threshold
# Left-top, right-top, left-bottom, right-bottom corners are all background
is_bg = (diff < 8) & ((r > 180) | (r < 30))

# Create true alpha mask
alpha = np.where(is_bg, 0.0, 255.0).astype(np.float32)

# Also let's ensure the people's white shirts (which might have diff < 8 and r > 180) are NOT removed:
# The white shirt is in the center-right area, surrounded by the person's skin/dark hair/navy shirt.
# We can do flood fill / connected component from the image borders for background detection!

from scipy import ndimage

# Create a binary background candidate mask from outer borders
border_mask = np.zeros_like(is_bg)
border_mask[0, :] = is_bg[0, :]
border_mask[-1, :] = is_bg[-1, :]
border_mask[:, 0] = is_bg[:, 0]
border_mask[:, -1] = is_bg[:, -1]

# Connected component labeling
labeled_array, num_features = ndimage.label(is_bg)
border_labels = np.unique(np.concatenate([
    labeled_array[0, :], labeled_array[-1, :],
    labeled_array[:, 0], labeled_array[:, -1]
]))
border_labels = border_labels[border_labels != 0]

# Only labels touching the border are real background!
real_bg = np.isin(labeled_array, border_labels)

alpha = np.where(real_bg, 0.0, 255.0).astype(np.uint8)

data[:, :, 3] = alpha
result = Image.fromarray(data.astype(np.uint8))
result.save(out_path, "PNG")
print("Clean transparent CTA family saved to", out_path)
