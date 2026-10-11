from PIL import Image

img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path).convert('RGB')

doctors = [
    ("doctor-ananya-sharma", (39, 307, 164, 376)),
    ("doctor-kunal-verma", (200, 307, 325, 376)),
    ("doctor-priya-nair", (361, 307, 486, 376)),
    ("doctor-amit-patel", (522, 307, 647, 376)),
    ("doctor-neha-mehta", (39, 519, 164, 588)),
    ("doctor-rohan-das", (200, 519, 325, 588)),
    ("doctor-simran-kaur", (361, 519, 486, 588)),
    ("doctor-vivek-rao", (522, 519, 647, 588)),
]

for name, box in doctors:
    cropped = img.crop(box)
    hires = cropped.resize((cropped.width * 4, cropped.height * 4), Image.Resampling.LANCZOS)
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    hires.save(out_file, 'JPEG', quality=98)
    print(f'Cropped {name}.jpg ({hires.size})')

print('All 8 exact doctor images generated successfully!')
