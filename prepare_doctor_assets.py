import shutil
from PIL import Image

# 1. Copy the 4 high-res generated portraits
shutil.copyfile(
    r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_ananya_sharma_1787669344544.jpg',
    r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\doctor-ananya-sharma.jpg'
)
shutil.copyfile(
    r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_kunal_verma_1787669358920.jpg',
    r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\doctor-kunal-verma.jpg'
)
shutil.copyfile(
    r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_priya_nair_1787669390756.jpg',
    r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\doctor-priya-nair.jpg'
)
shutil.copyfile(
    r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_amit_patel_1787669407352.jpg',
    r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\doctor-amit-patel.jpg'
)

# 2. Crop cards 5, 6, 7, 8 cleanly with precision from reference image
img_path = r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787669282949.png'
img = Image.open(img_path).convert('RGB')

# Row 2 inner image boundaries:
# Card 5: Dr. Neha Mehta -> x: [32, 166], y: [503, 580]
# Card 6: Dr. Rohan Das -> x: [193, 326], y: [503, 580]
# Card 7: Dr. Simran Kaur -> x: [353, 487], y: [503, 580]
# Card 8: Dr. Vivek Rao -> x: [514, 648], y: [503, 580]

row2 = [
    ("doctor-neha-mehta", (32, 503, 166, 580)),
    ("doctor-rohan-das", (193, 503, 326, 580)),
    ("doctor-simran-kaur", (353, 503, 487, 580)),
    ("doctor-vivek-rao", (514, 503, 648, 580)),
]

for name, box in row2:
    cropped = img.crop(box)
    hires = cropped.resize((cropped.width * 4, cropped.height * 4), Image.Resampling.LANCZOS)
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    hires.save(out_file, 'JPEG', quality=95)
    print(f'Prepared {name}.jpg ({hires.size})')

print('All 8 doctor portraits prepared successfully!')
