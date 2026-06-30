import codecs, re
with codecs.open('index.html', 'r', 'utf-8') as f:
    html = f.read()

# Replace the giant script block
new_html = re.sub(r'<script>\s*const MEEPLES = \{.*?\s*</script>', '<script src="script.js?v=14"></script>', html, flags=re.DOTALL)

with codecs.open('index.html', 'w', 'utf-8') as f:
    f.write(new_html)

print('Restored index.html successfully')
