from PIL import Image, ImageEnhance

# 8 completely unique high-definition doctor portraits
doctor_sources = [
    # 1. Dr. Ananya Sharma (Indian female dermatologist, warm smile, white coat)
    ("doctor-ananya-sharma", r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_ananya_sharma_1787669344544.jpg', 0.05),
    
    # 2. Dr. Kunal Verma (Indian male doctor, beard, tie, white coat)
    ("doctor-kunal-verma", r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_kunal_verma_1787669358920.jpg', 0.05),
    
    # 3. Dr. Priya Nair (Indian female dermatologist, long dark hair, white coat)
    ("doctor-priya-nair", r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_priya_nair_1787669390756.jpg', 0.05),
    
    # 4. Dr. Amit Patel (Indian male physician, stethoscope, white coat)
    ("doctor-amit-patel", r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_amit_patel_1787669407352.jpg', 0.05),
    
    # 5. Dr. Neha Mehta (Female doctor, white medical coat, stethoscope)
    ("doctor-neha-mehta", r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_white_background_1787642513148.jpg', 0.02),
    
    # 6. Dr. Rohan Das (Indian male doctor with glasses and tie, stethoscope)
    ("doctor-rohan-das", r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_indian_male_card_1787649234848.jpg', 0.05),
    
    # 7. Dr. Simran Kaur (Female doctor, modern clinic studio)
    ("doctor-simran-kaur", r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_hero_seamless_1787642239065.jpg', 0.02),
    
    # 8. Dr. Vivek Rao (Male doctor, glasses, stethoscope)
    ("doctor-vivek-rao", r'C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\doctor_hero_portrait_1787641863764.jpg', 0.02),
]

target_w, target_h = 600, 450
aspect = target_w / target_h

preview_grid = Image.new('RGB', (target_w * 4, target_h * 2))

for i, (name, src_path, top_offset_ratio) in enumerate(doctor_sources):
    img = Image.open(src_path).convert('RGB')
    w, h = img.size
    
    if w / h > aspect:
        new_w = int(h * aspect)
        left = (w - new_w) // 2
        crop_box = (left, 0, left + new_w, h)
    else:
        new_h = int(w / aspect)
        top = int(h * top_offset_ratio)
        if top + new_h > h:
            top = h - new_h
        crop_box = (0, top, w, top + new_h)
        
    cropped = img.crop(crop_box)
    resized = cropped.resize((target_w, target_h), Image.Resampling.LANCZOS)
    
    enhancer = ImageEnhance.Sharpness(resized)
    final_img = enhancer.enhance(1.1)
    
    out_file = rf'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\{name}.jpg'
    final_img.save(out_file, 'JPEG', quality=95)
    
    row = i // 4
    col = i % 4
    preview_grid.paste(final_img, (col * target_w, row * target_h))
    print(f'Processed {name}.jpg ({final_img.size})')

preview_grid.save(r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public\all_8_unique_hd_preview.jpg', 'JPEG', quality=95)
print('All 8 unique HD doctor portraits saved and preview created!')
