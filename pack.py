"""Embed the plots, styles and summary CSV in one offline page."""
from pathlib import Path
from base64 import b64encode
base=Path(__file__).resolve().parent
page=(base/'index.html').read_text()
for f in ('style.css','runs.css','swiss.css'):
    page=page.replace(f'<link rel="stylesheet" href="{f}">',f'<style data-css="{f}">'+(base/f).read_text()+'</style>')
for f in ('animals-data.js','studies-data.js','worm-data.js','worm.js','comparisons.js','runs.js','app.js','data.js','outside-data.js','outside.js'):
    page=page.replace(f'<script src="{f}"></script>','<script>'+(base/f).read_text()+'</script>')
for f in ('studies.csv','outside.csv','medians.csv'):
    mime='text/csv;charset=utf-8'
    page=page.replace('"'+f+'"','"data:'+mime+';base64,'+b64encode((base/f).read_bytes()).decode()+'"')
(base/'Mouse lifespan.html').write_text(page)
