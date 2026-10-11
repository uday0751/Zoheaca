import cv2
import numpy as np
from PIL import Image

src_path = '/Users/aloksinghtomar/.gemini/antigravity-ide/brain/8a572a75-8b96-4229-8199-a3922417ec5c/.user_uploaded/media_1788416755215.jpg'
img = cv2.imread(src_path)
h, w = img.shape[:2]
print(f"Loaded image: {w}x{h}")

# The reference image is 1024x682.
# Let's find the doctor's bounding box:
# Hair top ~ 125, Chin ~ 360, Left shoulder ~ 510, Right shoulder ~ 900, Bottom arms ~ 550
# Let's crop from y: 110 to 570, x: 500 to 920
crop = img[110:560, 510:915]
ch, cw = crop.shape[:2]

# Let's apply GrabCut on the crop to isolate the doctor
mask = np.zeros((ch, cw), np.uint8)
bgdModel = np.zeros((1, 65), np.float64)
fgdModel = np.zeros((1, 65), np.float64)

rect = (10, 10, cw - 20, ch - 20)
cv2.grabCut(crop, mask, rect, bgdModel, fgdModel, 6, cv2.GC_INIT_WITH_RECT)

mask2 = np.where((mask == 2) | (mask == 0), 0, 1).astype('uint8')
# Smooth mask edges
mask2_blur = cv2.GaussianBlur((mask2 * 255).astype(np.uint8), (5, 5), 0)

rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
rgba = np.dstack((rgb, mask2_blur))

out_img = Image.fromarray(rgba)
# Resize to high-res with Lanczos
out_img_2x = out_img.resize((cw * 2, ch * 2), Image.Resampling.LANCZOS)
out_path = '/Users/aloksinghtomar/Downloads/zoheaca-saas-main/frontend/public/doctor-hero-modern.png'
out_img_2x.save(out_path, 'PNG')
print(f"Saved high-res doctor PNG ({out_img_2x.width}x{out_img_2x.height}) to {out_path}")
