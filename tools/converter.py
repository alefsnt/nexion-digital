import docx
import re
import sys

md_path = r"C:\Users\alefp\.gemini\antigravity\brain\cfb9f3d1-3772-4bb4-bfae-82ff0f4f67ff\dossie_arte_nexion_gradiente.md"
docx_path = r"C:\Users\alefp\Documents\antigravity\elegant-bardeen\Dossie_Arte_Completo_Nexion.docx"

doc = docx.Document()

with open(md_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

for line in lines:
    line = line.strip()
    if not line:
        continue
    
    if line.startswith('# ') or line.startswith('## ') or line.startswith('### ') or line.startswith('#### '):
        level = line.count('#')
        text = line.replace('#', '').strip()
        doc.add_heading(text, level=level if level <= 9 else 9)
    elif line.startswith('- ') or line.startswith('* '):
        text = line[2:]
        text = text.replace('**', '')
        doc.add_paragraph(text, style='List Bullet')
    elif line.startswith('> '):
        text = line[2:].replace('**', '')
        p = doc.add_paragraph(text)
        p.style = 'Intense Quote'
    elif line == '---':
        pass
    else:
        text = line.replace('**', '')
        doc.add_paragraph(text)

doc.save(docx_path)
print(f"File saved to {docx_path}")
