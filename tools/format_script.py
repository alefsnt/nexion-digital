import re
import os

filepath = '../script.js'

with open(filepath, 'r', encoding='utf-8') as f:
    lines = f.readlines()

def make_banner(num, title):
    b = "        /* " + "="*70 + "\n"
    b += f"           [{num}] {title.upper()}\n"
    b += "        " + "="*70 + " */\n"
    return b

new_lines = []
skip = 0
toc = []

for i, line in enumerate(lines):
    if skip > 0:
        skip -= 1
        continue

    # Detect old banner top border
    if line.strip() == '// ==========================================':
        if i + 1 < len(lines):
            match = re.match(r'^\s*//\s*([0-9]+(?:\.[0-9]+)?)\.\s*(.*)', lines[i+1])
            if match:
                num = match.group(1)
                title = match.group(2).strip()
                toc.append((num, title))
                new_lines.append(make_banner(num, title))
                skip = 1
                if i + 2 < len(lines) and lines[i+2].strip() == '// ==========================================':
                    skip = 2
                continue
    
    new_lines.append(line)

# Create TOC block
toc_str = "        /* \n"
toc_str += "         * ======================================================================\n"
toc_str += "         * SUMÁRIO DO ARQUIVO (ARQUITETURA DE CÓDIGO)\n"
toc_str += "         * ======================================================================\n"
for num, title in toc:
    toc_str += f"         * {num}. {title}\n"
toc_str += "         * ======================================================================\n"
toc_str += "         */\n\n"

# Insert TOC right after the first line if it's not already there
# But wait, script.js might start with something specific. Let's just put it at the very top.
final_lines = [toc_str] + new_lines

with open(filepath, 'w', encoding='utf-8') as f:
    f.writelines(final_lines)

print("Formatting complete! Added TOC and Banners.")
