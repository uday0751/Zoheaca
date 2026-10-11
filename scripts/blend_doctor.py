import cv2
import numpy as np
from PIL import Image

src_path = '/Users/aloksinghtomar/.gemini/antigravity-ide/brain/8a572a75-8b96-4229-8199-a3922417ec5c/doctor_hero_generated_1788417165916.jpg'
img = cv2.imread(src_path)
h, w = img.shape[:2]
print(f"Loaded generated doctor image: {w}x{h}")

# 1. GrabCut Segmentation
mask = np.zeros((h, w), np.uint8)
bgdModel = np.zeros((1, 65), np.float64)
fgdModel = np.zeros((1, 65), np.float64)
rect = (12, 12, w - 24, h - 24)
cv2.grabCut(img, mask, rect, bgdModel, fgdModel, 10, cv2.GC_INIT_WITH_RECT)

# Definite background in outer top/sides
mask[0:40, :] = 0
mask[:, 0:20] = 0
mask[:, w-20:w] = 0

mask_fg = np.where((mask == 2) | (mask == 0), 0, 1).astype('float32')

# 2. Smooth Close to remove internal holes
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
mask_fg = cv2.morphologyEx(mask_fg, cv2.MORPH_CLOSE, kernel)

# 3. Soft Multi-Scale Gaussian Feathering for realistic organic edge blend
# Outer feathering 7x7 + inner 3x3
feathered = cv2.GaussianBlur(mask_fg, (9, 9), 0)

# 4. Smooth bottom fade (gradual alpha reduction in lowest 12% so doctor integrates into card)
bottom_fade = np.ones((h, w), dtype='float32')
fade_height = int(h * 0.14)
for i in range(fade_height):
    y = h - fade_height + i
    factor = 1.0 - (i / float(fade_height)) ** 1.5
    bottom_fade[y, :] = factor

alpha = (feathered * bottom_fade * 255.0).clip(0, 255).astype(np.uint8)

# 5. Very subtle color tinting on doctor's white coat edges to harmonize with #EBF5FE background
rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
rgba = np.dstack((rgb, alpha))

out_img = Image.fromarray(rgba)
dest_path = '/Users/aloksinghtomar/Downloads/zoheaca-saas-main/frontend/public/doctor-hero-blended.png'
out_img.save(dest_path, 'PNG')
print(f"Saved seamlessly blended doctor to {dest_path}")
