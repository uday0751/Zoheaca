import os
from PIL import Image

src_path = r"C:\Users\harsh\.gemini\antigravity-ide\brain\80a53ec0-e59c-4ad5-b2f3-8efc51c314a7\.user_uploaded\media_1787665772832.png"
public_dir = "frontend/public"

if os.path.exists(src_path):
    img = Image.open(src_path)
    w, h = img.size
    print(f"Source strip dimensions: {w}x{h}")
    
    # In media_1787665772832.png, the 6 logos are arranged horizontally from left to right:
    # 1. MAX Healthcare (~0.00 to 0.16)
    # 2. Apollo Hospitals (~0.18 to 0.32)
    # 3. Fortis Healthcare (~0.34 to 0.48)
    # 4. Manipal Hospitals (~0.50 to 0.64)
    # 5. Dr Lal PathLabs (~0.66 to 0.79)
    # 6. METROPOLIS (~0.81 to 1.00)
    
    crops = {
        "brand-logo-max.png": (int(w * 0.005), 0, int(w * 0.165), h),
        "brand-logo-apollo.png": (int(w * 0.185), 0, int(w * 0.33), h),
        "brand-logo-fortis.png": (int(w * 0.35), 0, int(w * 0.485), h),
        "brand-logo-manipal.png": (int(w * 0.505), 0, int(w * 0.65), h),
        "brand-logo-drlal.png": (int(w * 0.665), 0, int(w * 0.80), h),
        "brand-logo-metropolis.png": (int(w * 0.81), 0, int(w * 0.995), h),
    }
    
    for filename, box in crops.items():
        cropped = img.crop(box)
        # Trim white borders if needed
        # Convert to RGBA and save
        cropped = cropped.convert("RGBA")
        out_file = os.path.join(public_dir, filename)
        cropped.save(out_file, "PNG")
        print(f"Saved {filename} with size {cropped.size}")
