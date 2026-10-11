import cv2
import numpy as np
from PIL import Image

# Open original full reference image
img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787668461994.jpg'
bgr = cv2.imread(img_path)

# Crop doctor region with extra margin
# Reference 1024x768
# Doctor is between x=[360, 664], y=[300, 580]
x1, y1, x2, y2 = 365, 305, 660, 580
crop = bgr[y1:y2, x1:x2]
h, w = crop.shape[:2]

# Run GrabCut on crop
mask = np.zeros((h, w), np.uint8)
bgdModel = np.zeros((1, 65), np.float64)
fgdModel = np.zeros((1, 65), np.float64)

# Define rectangle inside crop where doctor is located
rect = (8, 8, w - 16, h - 16)
cv2.grabCut(crop, mask, rect, bgdModel, fgdModel, 8, cv2.GC_INIT_WITH_RECT)

# Foreground mask
mask2 = np.where((mask == 2) | (mask == 0), 0, 1).astype('uint8')

# Refine edges
mask2_blur = cv2.GaussianBlur((mask2 * 255).astype(np.uint8), (5, 5), 0)

# Convert BGR to RGBA
rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
rgba = np.dstack((rgb, mask2_blur))

out_img = Image.fromarray(rgba)

# Upscale smoothly with Lanczos for crystal crisp clarity
out_img_hires = out_img.resize((out_img.width * 2, out_img.height * 2), Image.Resampling.LANCZOS)
out_path = r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\hero-doctor-transparent.png'
out_img_hires.save(out_path, 'PNG')
print('Hero doctor transparent PNG generated at:', out_path)
