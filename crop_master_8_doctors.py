from PIL import Image, ImageEnhance

img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path).convert('RGB')

# Exact rectangular image slot of each card from reference screenshot
cards = [
    ("doctor-ananya-sharma", (32, 292, 166, 372)),
    ("doctor-kunal-verma", (193, 292, 327, 372)),
    ("doctor-priya-nair", (354, 292, 488, 372)),
    ("doctor-amit-patel", (515, 292, 649, 372)),
    ("doctor-neha-mehta", (32, 504, 166, 584)),
    ("doctor-rohan-das", (193, 504, 327, 584)),
    ("doctor-simran-kaur", (354, 504, 488, 584)),
    ("doctor-vivek-rao", (515, 504, 649, 584)),
]

for name, box in cards:
    cropped = img.crop(box)
    
    # 4x Lanczos upsampling
    hires = cropped.resize((cropped.width * 4, cropped.height * 4), Image.Resampling.LANCZOS)
    
    # Mild contrast and sharpness enhancement
    enhancer = ImageEnhance.Sharpness(hires)
    enhanced = enhancer.enhance(1.25)
    
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    enhanced.save(out_file, 'JPEG', quality=98)
    print(f'Master crop saved for {name}.jpg ({enhanced.size})')

print('All 8 master doctor portraits exported!')
