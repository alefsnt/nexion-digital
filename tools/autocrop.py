import sys
try:
    from PIL import Image
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "Pillow"])
    from PIL import Image

def crop_transparent(image_path):
    img = Image.open(image_path).convert("RGBA")
    # Get alpha channel
    alpha = img.split()[-1]
    # Point evaluation: anything < 10 becomes 0, else 255
    alpha_mask = alpha.point(lambda p: p > 10 and 255)
    bbox = alpha_mask.getbbox()
    if bbox:
        img = img.crop(bbox)
        img.save(image_path, "PNG")
        print(f"Cropped to bbox: {bbox}")
    else:
        print("Image is entirely transparent or bounding box not found.")

if __name__ == "__main__":
    import sys
    target = sys.argv[1] if len(sys.argv) > 1 else "assets/torven.png"
    crop_transparent(target)
