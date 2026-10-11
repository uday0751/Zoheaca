import cv2
import numpy as np
from PIL import Image

# Open original full reference image
img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787668461994.jpg'
bgr = cv2.imread(img_path)

# Absolute crop coordinates around doctor
# Top of hair is y=310, shoulders span x=380 to 644, bottom ends at y=575
x1, y1, x2, y2 = 375, 305, 649, 575
crop = bgr[y1:y2, x1:x2]
h, w = crop.shape[:2]

# Run GrabCut
mask = np.zeros((h, w), np.uint8)
bgdModel = np.zeros((1, 65), np.float64)
fgdModel = np.zeros((1, 65), np.float64)

# Hair starts around y=10
rect = (5, 8, w - 10, h - 8)
cv2.grabCut(crop, mask, rect, bgdModel, fgdModel, 8, cv2.GC_INIT_WITH_RECT)

mask2 = np.where((mask == 2) | (mask == 0), 0, 1).astype('uint8')

# Ensure bottom rows are fully preserved
mask2[-8:, :] = np.where(mask2[-8:, :] > 0, 1, 0)

# Smooth edges slightly
mask2_blur = cv2.GaussianBlur((mask2 * 255).astype(np.uint8), (3, 3), 0)

rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
rgba = np.dstack((rgb, mask2_blur))

out_img = Image.fromarray(rgba)
# 2x super-sampling with Lanczos
out_img_hires = out_img.resize((out_img.width * 2, out_img.height * 2), Image.Resampling.LANCZOS)
out_path = r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\hero-doctor-transparent.png'
out_img_hires.save(out_path, 'PNG')
print('Hero doctor transparent PNG successfully generated! Size:', out_img_hires.size)
