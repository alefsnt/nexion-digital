import sys
from PIL import Image

def crop_and_pad(image_path, pad=30):
    img = Image.open(image_path).convert("RGBA")
    alpha = img.split()[-1]
    alpha_mask = alpha.point(lambda p: p > 10 and 255)
    bbox = alpha_mask.getbbox()
    
    if bbox:
        # Crop tightly first
        cropped = img.crop(bbox)
        
        # Create new image with padding
        new_width = cropped.width + (pad * 2)
        new_height = cropped.height + (pad * 2)
        padded_img = Image.new("RGBA", (new_width, new_height), (0, 0, 0, 0))
        
        # Paste cropped image into center
        padded_img.paste(cropped, (pad, pad))
        padded_img.save(image_path, "PNG")
        print(f"Processed {image_path}. New size: {new_width}x{new_height}")
    else:
        print(f"Skipped {image_path}: No bounding box found.")

if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "assets/torven.png"
    crop_and_pad(target)
