from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
url=sys.argv[1] if len(sys.argv)>1 else Path("Mouse lifespan.html").resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 t=b.new_page(viewport={'width':1091,'height':980})
 t.set_default_timeout(3500)
 errors=[]
 t.on('pageerror',lambda err:errors.append(str(err)))
 t.goto(url)
 t.select_option('#sourceFilter','other')
 for key in ['sema','snell','il','swim','dr20','dr40','dr1D','dr2D']:
  if key in ['dr40','dr2D']:
   t.click(f'[data-schedule="{key}"]')
  else:
   t.locator(f'label:has(input[value="{key}"])').click()
  txt=t.inner_text('#feedingContext')
  assert txt and 'undefined' not in txt
  if 'Dwarf' in txt: continue
  t.click('[data-mass] summary')
  for w in [320,390,1091]:
   t.set_viewport_size(dict(width=w,height=980))
   assert t.evaluate('document.body.scrollWidth<=innerWidth'),(w,txt)
  if 'semaglutide' in txt:
   t.evaluate('document.fonts.ready')
   t.locator('#feedingContext').screenshot(path='feeding-context.png')
  assert 'NaN' not in t.inner_html('#feedingContext')
 assert not errors, errors
 print('Verified eight non-ITP study entries and weight plots at three widths.')
 b.close()
