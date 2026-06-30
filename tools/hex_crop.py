from PIL import Image, ImageDraw
import sys
import os

def create_hex_mask(size):
    # Baseado no clip-path CSS: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
    mask = Image.new('L', size, 0)
    draw = ImageDraw.Draw(mask)
    w, h = size
    points = [
        (0.25 * w, 0),
        (0.75 * w, 0),
        (w, 0.5 * h),
        (0.75 * w, h),
        (0.25 * w, h),
        (0, 0.5 * h)
    ]
    draw.polygon(points, fill=255)
    return mask

def hex_crop(input_path, output_path):
    if not os.path.exists(input_path):
        print(f"Erro: Arquivo '{input_path}' não encontrado.")
        return

    try:
        img = Image.open(input_path).convert("RGBA")
        
        # Aplica a máscara no canal alpha
        mask = create_hex_mask(img.size)
        img.putalpha(mask)
        
        img.save(output_path)
        print(f"Sucesso! Imagem recortada e salva em: {output_path}")
    except Exception as e:
        print(f"Erro ao processar imagem: {e}")

if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Uso: python hex_crop.py <imagem_entrada> <imagem_saida>")
    else:
        hex_crop(sys.argv[1], sys.argv[2])
