import os
from PIL import Image, ImageDraw
import numpy as np

img_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\cta_family_clean_1787664551003.jpg"
out_path = "frontend/public/cta-banner-family-perfect.png"

img = Image.open(img_path).convert("RGBA")
w, h = img.size
np_img = np.array(img)

# The checkerboard background has high frequency alternating pixels of (204,204,204) and (255,255,255).
# Let's detect the checkerboard by starting from the borders and traversing inward.
# Any pixel reachable from (x=0 or x=w-1 or y=0) that has (R == G == B and R >= 195) is background.

from collections import deque

visited = np.zeros((h, w), dtype=bool)
is_bg = np.zeros((h, w), dtype=bool)

r = np_img[:, :, 0]
g = np_img[:, :, 1]
b = np_img[:, :, 2]

# Condition for checkerboard square: neutral grey/white (difference between r,g,b <= 3 and r >= 190)
is_neutral_light = (np.abs(r.astype(int) - g.astype(int)) <= 3) & \
                   (np.abs(r.astype(int) - b.astype(int)) <= 3) & \
                   (r >= 185)

queue = deque()

# Add all outer boundary neutral light pixels
for x in range(w):
    if is_neutral_light[0, x]:
        queue.append((0, x))
        visited[0, x] = True
    if is_neutral_light[h-1, x]:
        queue.append((h-1, x))
        visited[h-1, x] = True

for y in range(h):
    if is_neutral_light[y, 0] and not visited[y, 0]:
        queue.append((y, 0))
        visited[y, 0] = True
    if is_neutral_light[y, w-1] and not visited[y, w-1]:
        queue.append((y, w-1))
        visited[y, w-1] = True

# BFS flood fill only background
while queue:
    cy, cx = queue.popleft()
    is_bg[cy, cx] = True
    
    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        ny, nx = cy + dy, cx + dx
        if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
            if is_neutral_light[ny, nx]:
                visited[ny, nx] = True
                queue.append((ny, nx))

# Keep the people (including their white shirts) fully solid (alpha = 255)
alpha = np.where(is_bg, 0, 255).astype(np.uint8)

np_img[:, :, 3] = alpha
result = Image.fromarray(np_img)
result.save(out_path, "PNG")
print("Clean solid white shirts + transparent background saved successfully!")
