import cv2
from PIL import Image

img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path)
w, h = img.size
print('Reference image size:', w, h)

# Coordinates of the 8 doctor cards portrait area in 689x1024
# Row 1 portraits: y from ~292 to ~372
# Row 2 portraits: y from ~504 to ~584
# Col 1: x from ~41 to ~156
# Col 2: x from ~202 to ~317
# Col 3: x from ~363 to ~478
# Col 4: x from ~524 to ~639

doctors = [
    ("doctor-ananya-sharma", (41, 292, 156, 372)),
    ("doctor-kunal-verma", (202, 292, 317, 372)),
    ("doctor-priya-nair", (363, 292, 478, 372)),
    ("doctor-amit-patel", (524, 292, 639, 372)),
    ("doctor-neha-mehta", (41, 504, 156, 584)),
    ("doctor-rohan-das", (202, 504, 317, 584)),
    ("doctor-simran-kaur", (363, 504, 478, 584)),
    ("doctor-vivek-rao", (524, 504, 639, 584)),
]

for name, box in doctors:
    cropped = img.crop(box).convert('RGB')
    # Upscale 3x with high-quality Lanczos resampling
    hires = cropped.resize((cropped.width * 3, cropped.height * 3), Image.Resampling.LANCZOS)
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    hires.save(out_file, 'JPEG', quality=95)
    print(f'Saved {name}.jpg ({hires.size})')
