import cv2
import numpy as np
from PIL import Image

src_path = '/Users/aloksinghtomar/.gemini/antigravity-ide/brain/8a572a75-8b96-4229-8199-a3922417ec5c/doctor_hero_generated_1788417165916.jpg'
img = cv2.imread(src_path)
h, w = img.shape[:2]
print(f"Original generated image dimensions: {w}x{h}")

# The background is clean studio white/off-white (RGB ~240-255).
# Let's perform precise foreground segmentation using GrabCut and color segmentation
mask = np.zeros((h, w), np.uint8)
bgdModel = np.zeros((1, 65), np.float64)
fgdModel = np.zeros((1, 65), np.float64)

# Bounding box: doctor occupies almost everything except outer border
rect = (15, 15, w - 30, h - 30)
cv2.grabCut(img, mask, rect, bgdModel, fgdModel, 8, cv2.GC_INIT_WITH_RECT)

# Mark definite background wherever pixel is very bright white in outer margins
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
# Outer background corners are pure white
mask[0:80, 0:80] = 0
mask[0:80, w-80:w] = 0

mask_fg = np.where((mask == 2) | (mask == 0), 0, 1).astype('uint8')

# Morphological smoothing
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
mask_fg = cv2.morphologyEx(mask_fg, cv2.MORPH_CLOSE, kernel)

# Soft feathered alpha mask for natural anti-aliased hair and coat edges
mask_alpha = cv2.GaussianBlur((mask_fg * 255).astype(np.uint8), (5, 5), 0)

# Convert to RGBA
rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
rgba = np.dstack((rgb, mask_alpha))

out_img = Image.fromarray(rgba)
dest_path = '/Users/aloksinghtomar/Downloads/zoheaca-saas-main/frontend/public/doctor-hero-modern.png'
out_img.save(dest_path, 'PNG')
print(f"Saved transparent doctor to {dest_path}")
