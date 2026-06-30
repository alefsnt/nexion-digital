import sys
from rembg import remove
from PIL import Image

def remove_bg_from_file(input_path, output_path):
    print(f"Removing background from {input_path}")
    input_image = Image.open(input_path)
    output_image = remove(input_image)
    output_image.save(output_path)
    print(f"Saved cleanly isolated image to {output_path}")

if __name__ == "__main__":
    if len(sys.argv) > 2:
        remove_bg_from_file(sys.argv[1], sys.argv[2])
    else:
        print("Usage: python use_rembg.py <input> <output>")
