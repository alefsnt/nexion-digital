from PIL import Image, ImageFilter
import sys

input_path = sys.argv[1]
output_path = sys.argv[2]

try:
    img = Image.open(input_path).convert("RGBA")
    r, g, b, a = img.split()
    
    # Aplicar um filtro de mínimo (MinFilter) na máscara alfa (transparência)
    # Isso vai encolher a borda do recorte, removendo qualquer auréola branca (halo) deixada pelo rembg
    
    # Encolhendo alguns pixels
    for _ in range(5):
        a = a.filter(ImageFilter.MinFilter(3))
        
    # Suavizando a borda depois de encolher para não ficar serrilhada
    a = a.filter(ImageFilter.GaussianBlur(1))

    img = Image.merge("RGBA", (r, g, b, a))
    img.save(output_path)
    print("Edge trimmed successfully!")
except Exception as e:
    print(f"Error: {e}")
