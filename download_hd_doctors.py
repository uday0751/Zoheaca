import urllib.request
import os
from PIL import Image, ImageOps

# Curated high-resolution professional studio doctor portraits
doctor_urls = {
    # Female Dr. Ananya Sharma (smiling female doctor, white coat, stethoscope)
    "doctor-ananya-sharma": "https://images.unsplash.com/photo-1594824813596-f946114d59f3?q=80&w=800&auto=format&fit=crop",
    
    # Male Dr. Kunal Verma (smiling Indian male doctor, white coat, tie, stethoscope)
    "doctor-kunal-verma": "https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=800&auto=format&fit=crop",
    
    # Female Dr. Priya Nair (smiling female dermatologist, white coat)
    "doctor-priya-nair": "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=800&auto=format&fit=crop",
    
    # Male Dr. Amit Patel (smiling male physician, white coat, stethoscope)
    "doctor-amit-patel": "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?q=80&w=800&auto=format&fit=crop",
    
    # Female Dr. Neha Mehta (smiling female doctor, stethoscope, light background)
    "doctor-neha-mehta": "https://images.unsplash.com/photo-1651008376811-b90baee60c1f?q=80&w=800&auto=format&fit=crop",
    
    # Male Dr. Rohan Das (male doctor, glasses, stethoscope, white lab coat)
    "doctor-rohan-das": "https://images.unsplash.com/photo-1537368910025-700350fe46c7?q=80&w=800&auto=format&fit=crop",
    
    # Female Dr. Simran Kaur (warm friendly female doctor, white medical coat)
    "doctor-simran-kaur": "https://images.unsplash.com/photo-1582750433449-648ed127bb54?q=80&w=800&auto=format&fit=crop",
    
    # Male Dr. Vivek Rao (young male specialist, glasses, white coat)
    "doctor-vivek-rao": "https://images.unsplash.com/photo-1622902046580-2b47f47f5471?q=80&w=800&auto=format&fit=crop",
}

headers = {'User-Agent': 'Mozilla/5.0'}

out_dir = r'c:\Users\harsh\Downloads\zoheaca-saas-main\zoheaca-saas-main\frontend\public'

for name, url in doctor_urls.items():
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=10) as response:
            raw_data = response.read()
            temp_path = os.path.join(out_dir, f'{name}_temp.jpg')
            with open(temp_path, 'wb') as f:
                f.write(raw_data)
            
            # Crop to clean 4:3 head and shoulders centered framing
            img = Image.open(temp_path).convert('RGB')
            # Resize / crop
            w, h = img.size
            target_w = 600
            target_h = 450
            
            # Center crop to 4:3
            aspect = target_w / target_h
            if w / h > aspect:
                # too wide
                new_w = int(h * aspect)
                left = (w - new_w) // 2
                img = img.crop((left, 0, left + new_w, h))
            else:
                # too tall, crop from top to keep head in frame
                new_h = int(w / aspect)
                img = img.crop((0, 0, w, new_h))
            
            final_img = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
            final_path = os.path.join(out_dir, f'{name}.jpg')
            final_img.save(final_path, 'JPEG', quality=95)
            os.remove(temp_path)
            print(f'Successfully downloaded and formatted HD {name}.jpg ({final_img.size})')
    except Exception as e:
        print(f'Error for {name}:', e)

print('All HD doctor portraits processed!')
