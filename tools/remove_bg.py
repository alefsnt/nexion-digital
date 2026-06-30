from rembg import remove
from PIL import Image
import sys

input_path = sys.argv[1]
output_path = sys.argv[2]

input_image = Image.open(input_path)
output_image = remove(input_image)

# O token gerado pode não ficar perfeitamente cortado no círculo,
# mas o rembg já é muito bom. Para o uso no jogo 2D, basta ter bordas transparentes.
output_image.save(output_path)
print("Background removed successfully!")
