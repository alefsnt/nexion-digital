import sys
from PIL import Image

def clean_ghost_pixels(image_path):
    img = Image.open(image_path).convert("RGBA")
    data = img.getdata()
    
    new_data = []
    for item in data:
        # If pixel is heavily transparent (alpha < 150) or is a bright/grayish background noise
        # Let's just aggressively remove any pixel that isn't fully opaque or very close to it
        # This will remove all soft edge shadows and dirt.
        if item[3] < 100:
            new_data.append((0, 0, 0, 0))
        # Remove pixels that are light gray (R,G,B > 180) which are studio background remnants
        elif item[0] > 180 and item[1] > 180 and item[2] > 180:
            new_data.append((0, 0, 0, 0))
        else:
            new_data.append(item)
            
    img.putdata(new_data)
    img.save(image_path, "PNG")
    print(f"Cleaned ghost pixels from {image_path}")

if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "assets/torven.png"
    clean_ghost_pixels(target)
