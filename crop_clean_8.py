from PIL import Image, ImageEnhance

img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path).convert('RGB')

# Pure doctor portrait area inside card padding
doctors = [
    ("doctor-ananya-sharma", (43, 314, 155, 390)),
    ("doctor-kunal-verma", (204, 314, 316, 390)),
    ("doctor-priya-nair", (365, 314, 477, 390)),
    ("doctor-amit-patel", (526, 314, 638, 390)),
    ("doctor-neha-mehta", (43, 528, 155, 604)),
    ("doctor-rohan-das", (204, 528, 316, 604)),
    ("doctor-simran-kaur", (365, 528, 477, 604)),
    ("doctor-vivek-rao", (526, 528, 638, 604)),
]

for name, box in doctors:
    cropped = img.crop(box)
    
    # 4x super-resolution with Lanczos
    hires = cropped.resize((cropped.width * 4, cropped.height * 4), Image.Resampling.LANCZOS)
    
    enhancer = ImageEnhance.Sharpness(hires)
    enhanced = enhancer.enhance(1.2)
    
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    enhanced.save(out_file, 'JPEG', quality=98)
    print(f'Exported clean portrait {name}.jpg ({enhanced.size})')

print('All 8 pure doctor portraits ready!')
