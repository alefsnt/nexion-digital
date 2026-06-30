import codecs

with codecs.open('index.html', 'r', 'utf-8') as f:
    html = f.read()

with codecs.open('script.js', 'r', 'utf-8') as f:
    js = f.read()

new_html = html.replace('<script src="script.js?v=14"></script>', '<script>\n' + js + '\n</script>')

with codecs.open('index.html', 'w', 'utf-8') as f:
    f.write(new_html)

print('Inlined successfully.')
