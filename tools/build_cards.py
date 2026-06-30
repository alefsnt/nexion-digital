import re
import os
from PIL import Image, ImageDraw, ImageFont
import textwrap

# 1. Use System Fonts
cinzel_path = "C:\\Windows\\Fonts\\arialbd.ttf"
inter_path = "C:\\Windows\\Fonts\\arial.ttf"

# 2. Extract data from script.js
with open("script.js", "r", encoding="utf-8") as f:
    js_content = f.read()

chars_data = {}
char_blocks = js_content.split("id: '")
for block in char_blocks[1:]:
    char_id = block.split("'", 1)[0]
    if char_id not in ['torven', 'elion', 'orien', 'aurenya', 'tessara', 'nerion']:
        continue
    passivaNome_match = re.search(r"passivaNome:\s*'([^']+)'", block)
    passivaDesc_match = re.search(r"passivaDesc:\s*'([^']+)'", block)
    chars_data[char_id] = {
        'id': char_id,
        'passiva': {
            'nome': passivaNome_match.group(1) if passivaNome_match else "Passiva",
            'desc': passivaDesc_match.group(1) if passivaDesc_match else ""
        },
        'ativas': []
    }

deck_fn = js_content.split("const gerarDeckPersonagem = (id) => {")[1].split("return s.sort")[0]
for id_block in deck_fn.split("id === '")[1:]:
    char_id = id_block.split("'")[0]
    skills_raw = re.findall(r"\{nome:\s*'([^']+)',\s*custoStr:\s*'([^']+)',\s*acao:\s*\d+,\s*req:\s*\{.*?\},\s*efeito:\s*'([^']+)'", id_block)
    if char_id in chars_data:
        chars_data[char_id]['ativas'] = [{'nome': s[0], 'custoStr': s[1], 'efeito': s[2]} for s in skills_raw]

else_block = deck_fn.split("else { s = [")[1]
skills_raw_nerion = re.findall(r"\{nome:\s*'([^']+)',\s*custoStr:\s*'([^']+)',\s*acao:\s*\d+,\s*req:\s*\{.*?\},\s*efeito:\s*'([^']+)'", else_block)
if 'nerion' in chars_data:
    chars_data['nerion']['ativas'] = [{'nome': s[0], 'custoStr': s[1], 'efeito': s[2]} for s in skills_raw_nerion]

characters = list(chars_data.values())

# 3. Generate Cards
os.makedirs("assets/cards", exist_ok=True)
base_img_path = "assets/skill_card_v2.png"

try:
    base_img = Image.open(base_img_path).convert("RGBA")
    base_img = base_img.resize((500, 700), Image.Resampling.LANCZOS)
except Exception as e:
    print(f"Error loading base image: {e}")
    exit(1)

font_type = ImageFont.truetype(cinzel_path, 20)
font_title = ImageFont.truetype(cinzel_path, 32)
font_desc = ImageFont.truetype(inter_path, 24)
font_cost = ImageFont.truetype(inter_path, 28)

def draw_text_centered(draw, text, font, y_pos, color, shadow_color=(0,0,0,255), width=500):
    w = draw.textlength(text, font=font)
    x_pos = (width - w) / 2
    draw.text((x_pos+2, y_pos+2), text, font=font, fill=shadow_color)
    draw.text((x_pos, y_pos), text, font=font, fill=color)

def create_card(is_passive, title, desc, cost, out_filename):
    img = base_img.copy()
    draw = ImageDraw.Draw(img)
    
    type_text = "HABILIDADE PASSIVA" if is_passive else "HABILIDADE ATIVA"
    type_color = (244, 114, 182, 255) if is_passive else (103, 232, 249, 255)
    
    draw.rounded_rectangle([110, 45, 390, 75], radius=15, fill=(0,0,0,150), outline=(255,255,255,50), width=2)
    draw_text_centered(draw, type_text, font_type, 50, type_color)
    
    title_y = 110
    lines_title = textwrap.wrap(title, width=20)
    for line in lines_title:
        draw_text_centered(draw, line, font_title, title_y, (251, 191, 36, 255))
        title_y += 35
        
    draw.line([50, title_y + 10, 450, title_y + 10], fill=(251, 191, 36, 80), width=2)
    
    desc_y = title_y + 40
    draw.rounded_rectangle([30, desc_y-20, 470, 550], radius=16, fill=(0,0,0,160), outline=(255,255,255,15), width=2)
    
    lines_desc = textwrap.wrap(desc, width=32)
    for line in lines_desc:
        draw_text_centered(draw, line, font_desc, desc_y, (248, 250, 252, 255))
        desc_y += 32
        
    if not is_passive:
        cost_y = 610
        draw.rounded_rectangle([75, cost_y-10, 425, cost_y+40], radius=12, fill=(0,0,0,200), outline=(255,255,255,50), width=2)
        cost_text = f"Custo: {cost}"
        draw_text_centered(draw, cost_text, font_cost, cost_y-5, (255, 255, 255, 255))
        
    img.save(out_filename)
    print(f"Saved {out_filename}")

for char in characters:
    char_id = char['id']
    print(f"Generating cards for {char_id}...")
    
    pass_name = char['passiva']['nome']
    pass_desc = char['passiva']['desc']
    out_pass = f"assets/cards/{char_id}_passiva.png"
    create_card(True, pass_name, pass_desc, "", out_pass)
    
    for i, act in enumerate(char['ativas']):
        act_name = act['nome']
        act_desc = act['efeito']
        act_cost = act['custoStr']
        
        safe_name = act_name.lower().replace(' ', '_').replace('ã','a').replace('á','a').replace('â','a').replace('ç','c').replace('í','i').replace('ó','o').replace('ô','o').replace('é','e').replace('ê','e').replace('ú','u')
        out_act = f"assets/cards/{char_id}_{safe_name}.png"
        create_card(False, act_name, act_desc, act_cost, out_act)
        
print("All cards generated successfully!")
