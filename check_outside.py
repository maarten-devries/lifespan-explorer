from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
url=sys.argv[1] if len(sys.argv)>1 else Path("Mouse lifespan.html").resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 page=b.new_page(viewport={'width':1440,'height':974})
 errors=[]
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.goto(url+'#outside')
 page.set_default_timeout(4000)
 page.wait_for_selector('#chosen .studyplot')
 page.evaluate('document.fonts.ready')
 page.screenshot(path='outside.png')
 page.locator('#chosen').screenshot(path='itp-weight.png')
 for i in range(24):
  page.select_option('#reference',index=i)
  assert page.locator('#refstats .trace').count()==(4 if 1<=i<=6 else 3)
 for j in range(9):
  page.locator('.pickrow[data-study]').nth(j).click()
  assert page.locator('#chosen .studyplot').count()==2
  assert 'undefined' not in page.locator('#chosen').inner_text()
  assert page.locator('.pickrow[aria-pressed=true]').nth(0).inner_text().split('\n')[0] in page.locator('#chosen h2').inner_text()
 assert page.locator('a[href$="00876-4#Fig2"]').count()>=1
 for w in [1024,768,390,350]:
  page.set_viewport_size({'width':w,'height':875})
  page.evaluate('scrollTo(0,0)')
  page.select_option('#reference',index=0)
  if w==390:page.screenshot(path='outside-mob.png')
  assert page.evaluate('document.body.scrollWidth <=innerWidth'),w
 assert not errors,errors
 print('Passed 24 reference groups, 9 study pairs, original figure, 5 widths.')
 b.close()
