from PIL import Image, ImageEnhance, ImageFilter

img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path).convert('RGB')

# Exact inner bounds capturing head, neck, stethoscope, and full chest
doctors = [
    # Row 1 (y: 318 to 395)
    ("doctor-ananya-sharma", (42, 318, 163, 395)),
    ("doctor-kunal-verma", (203, 318, 324, 395)),
    ("doctor-priya-nair", (364, 318, 485, 395)),
    ("doctor-amit-patel", (525, 318, 646, 395)),
    
    # Row 2 (y: 536 to 613)
    ("doctor-neha-mehta", (42, 536, 163, 613)),
    ("doctor-rohan-das", (203, 536, 324, 613)),
    ("doctor-simran-kaur", (364, 536, 485, 613)),
    ("doctor-vivek-rao", (525, 536, 646, 613)),
]

for name, box in doctors:
    cropped = img.crop(box)
    
    # Upsample with Lanczos 4x
    hires = cropped.resize((cropped.width * 4, cropped.height * 4), Image.Resampling.LANCZOS)
    
    # Subtle professional clarity boost
    enhancer = ImageEnhance.Sharpness(hires)
    sharpened = enhancer.enhance(1.2)
    
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    sharpened.save(out_file, 'JPEG', quality=98)
    print(f'Cropped and enhanced {name}.jpg ({sharpened.size})')

print('All 8 doctors successfully processed!')
