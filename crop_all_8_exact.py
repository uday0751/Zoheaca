from PIL import Image

img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path).convert('RGB')

# Exact coordinates of the 8 doctor portraits in 689x1024
doctors = [
    # Row 1
    ("doctor-ananya-sharma", (42, 303, 156, 392)),
    ("doctor-kunal-verma", (203, 303, 317, 392)),
    ("doctor-priya-nair", (364, 303, 478, 392)),
    ("doctor-amit-patel", (525, 303, 639, 392)),
    
    # Row 2
    ("doctor-neha-mehta", (42, 517, 156, 606)),
    ("doctor-rohan-das", (203, 517, 317, 606)),
    ("doctor-simran-kaur", (364, 517, 478, 606)),
    ("doctor-vivek-rao", (525, 517, 639, 606)),
]

for name, box in doctors:
    cropped = img.crop(box)
    # Upscale 4x with Lanczos for crystal clear quality
    hires = cropped.resize((cropped.width * 4, cropped.height * 4), Image.Resampling.LANCZOS)
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    hires.save(out_file, 'JPEG', quality=98)
    print(f'Successfully generated {name}.jpg ({hires.size})')

print('All 8 exact doctor assets saved successfully!')
