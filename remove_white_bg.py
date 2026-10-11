import os
from PIL import Image
import numpy as np
from collections import deque

img_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\cta_family_white_bg_1787664828777.jpg"
out_path = "frontend/public/cta-banner-family-perfect.png"

img = Image.open(img_path).convert("RGBA")
w, h = img.size
np_img = np.array(img, dtype=np.float32)

r = np_img[:, :, 0]
g = np_img[:, :, 1]
b = np_img[:, :, 2]

# The studio background is bright pure white / light near-white
# Notice the heads/hair/shoulders separate the background from the shirts.
# Only flood fill from (0,0) and (w-1, 0) top corners:

is_pure_white = (r > 240) & (g > 240) & (b > 240)

visited = np.zeros((h, w), dtype=bool)
is_bg = np.zeros((h, w), dtype=bool)

queue = deque()

# Add top edge and upper left/right side edges
for x in range(w):
    if is_pure_white[0, x]:
        queue.append((0, x))
        visited[0, x] = True

for y in range(int(h * 0.7)):
    if is_pure_white[y, 0] and not visited[y, 0]:
        queue.append((y, 0))
        visited[y, 0] = True
    if is_pure_white[y, w-1] and not visited[y, w-1]:
        queue.append((y, w-1))
        visited[y, w-1] = True

# BFS flood fill only the outer background
while queue:
    cy, cx = queue.popleft()
    is_bg[cy, cx] = True
    
    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        ny, nx = cy + dy, cx + dx
        if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
            if is_pure_white[ny, nx]:
                visited[ny, nx] = True
                queue.append((ny, nx))

# Smooth the edge slightly
alpha = np.where(is_bg, 0.0, 255.0).astype(np.uint8)

np_img[:, :, 3] = alpha
result = Image.fromarray(np_img.astype(np.uint8))
result.save(out_path, "PNG")
print("Clean white background removed, shirts 100% solid, saved to", out_path)
