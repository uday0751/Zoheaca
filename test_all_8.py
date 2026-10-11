from PIL import Image, ImageEnhance

img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path).convert('RGB')

# Exact inner doctor photo rectangle only (no card text, no buttons)
cards = [
    ("doctor-ananya-sharma", (34, 300, 163, 365)),
    ("doctor-kunal-verma", (195, 300, 324, 365)),
    ("doctor-priya-nair", (356, 300, 485, 365)),
    ("doctor-amit-patel", (517, 300, 646, 365)),
    ("doctor-neha-mehta", (34, 512, 163, 577)),
    ("doctor-rohan-das", (195, 512, 324, 577)),
    ("doctor-simran-kaur", (356, 512, 485, 577)),
    ("doctor-vivek-rao", (517, 512, 646, 577)),
]

debug_canvas = Image.new('RGB', (129 * 4, 65 * 2))

for idx, (name, box) in enumerate(cards):
    crop = img.crop(box)
    
    row = idx // 4
    col = idx % 4
    debug_canvas.paste(crop, (col * 129, row * 65))
    
    # 4x Lanczos upsampling
    hires = crop.resize((516, 260), Image.Resampling.LANCZOS)
    enhancer = ImageEnhance.Sharpness(hires)
    enhanced = enhancer.enhance(1.2)
    
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    enhanced.save(out_file, 'JPEG', quality=98)
    print(f'Saved exact {name}.jpg')

debug_canvas.save(r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\debug_grid_exact_8.jpg')
print('Debug grid exact saved!')
