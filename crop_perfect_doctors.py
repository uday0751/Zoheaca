from PIL import Image

img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path).convert('RGB')

# Exact inner portrait boxes with no border bleeding
doctors = [
    # Row 1 (y: 312 to 382)
    ("doctor-ananya-sharma", (42, 312, 163, 382)),
    ("doctor-kunal-verma", (203, 312, 324, 382)),
    ("doctor-priya-nair", (364, 312, 485, 382)),
    ("doctor-amit-patel", (525, 312, 646, 382)),
    
    # Row 2 (y: 526 to 596)
    ("doctor-neha-mehta", (42, 526, 163, 596)),
    ("doctor-rohan-das", (203, 526, 324, 596)),
    ("doctor-simran-kaur", (364, 526, 485, 596)),
    ("doctor-vivek-rao", (525, 526, 646, 596)),
]

for name, box in doctors:
    cropped = img.crop(box)
    hires = cropped.resize((cropped.width * 4, cropped.height * 4), Image.Resampling.LANCZOS)
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    hires.save(out_file, 'JPEG', quality=98)
    print(f'Generated {name}.jpg ({hires.size})')

print('All 8 perfect doctor portraits cropped successfully!')
