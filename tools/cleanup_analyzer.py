import re

with open('../script.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

in_comment_block = False
comment_block_start = 0
comment_block_lines = []

for i, line in enumerate(lines):
    line_s = line.strip()
    if line_s.startswith('//') and not line_s.startswith('// =') and not line_s.startswith('// -'):
        if not in_comment_block:
            in_comment_block = True
            comment_block_start = i
            comment_block_lines = []
        comment_block_lines.append(line_s)
    else:
        if in_comment_block:
            if len(comment_block_lines) > 2:
                print(f"Long comment block at line {comment_block_start+1} to {i}:")
                for c in comment_block_lines[:3]:
                    print(c)
                print("...")
                print()
            in_comment_block = False

print("Done analyzing.")
