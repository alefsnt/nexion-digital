from PIL import Image, ImageDraw
import sys

input_path = sys.argv[1]
output_path = sys.argv[2]

img = Image.open(input_path).convert("RGBA")
width, height = img.size
cx, cy = width // 2, height // 2

pixels = img.load()

# Encontrar o raio real do token procurando o fundo branco
# Vamos escanear do centro para a direita até achar um pixel que seja muito claro (branco do fundo)
# Ignoramos brilhos internos, então esperamos um pouco de tolerância, 
# mas o branco do fundo da imagem de corte é puro (255,255,255) ou próximo
token_radius = min(cx, cy)
for x in range(cx, width):
    r, g, b, a = pixels[x, cy]
    # Se for bem branco, assumimos que é o fundo fora do token
    if r > 240 and g > 240 and b > 240:
        token_radius = x - cx
        break

# Remover uns 5 pixels extras por segurança para não sobrar nenhuma rebarba branca
token_radius -= 5

if token_radius <= 0:
    token_radius = min(cx, cy) - 10 # fallback se der erro

print(f"Detected token radius: {token_radius} px out of {cx} px center.")

# Criar máscara circular perfeita (com anti-aliasing rudimentar usando resize)
mask_size = width * 2
mask_cx, mask_cy = mask_size // 2, mask_size // 2
mask_radius = token_radius * 2

mask = Image.new('L', (mask_size, mask_size), 0)
draw = ImageDraw.Draw(mask)
draw.ellipse((mask_cx - mask_radius, mask_cy - mask_radius, mask_cx + mask_radius, mask_cy + mask_radius), fill=255)

# Downscale para ter borda suave (anti-aliasing)
mask = mask.resize((width, height), Image.LANCZOS)

# Aplicar a máscara
result = Image.new('RGBA', (width, height), (0,0,0,0))
result.paste(img, (0, 0), mask)

# Recortar o excesso transparente
bbox = result.getbbox()
if bbox:
    result = result.crop(bbox)

result.save(output_path)
print("Smart crop completed.")
