"""Smoke checks in Chrome. Run from the itp directory with playwright installed."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    page=b.new_page(viewport={'width':1440,'height':920})
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'index.html').resolve().as_uri()+'#weight')
    assert page.locator('.pooled .quad').count()==4
    assert page.locator('.linked').count()==4
    page.evaluate('document.fonts.ready')
    page.screenshot(path='preview.png')
    page.locator('#agentsFigure').screenshot(path='agents.png')
    for key in ['lowest_gain_pct','overall_gain_pct','highest_gain_pct']:
        for desc in [True,False]:
            page.click(f'[data-sort="{key}"]')
            vals=page.evaluate("key=>[...document.querySelectorAll('[data-comp]')].map(el=>data.compounds[el.dataset.comp][key])",key)
            assert len(vals)==14 and vals==sorted(vals,reverse=desc)
    page.reload()
    for i in range(14):
        page.locator('button.comp').nth(i).click()
        page.wait_for_selector('#count')
        count=page.locator('.tile').count()
        exp=page.evaluate(f'data.compounds[{i}].experiments')
        assert count==exp,(i,count,exp)
        page.click('#returnToPlot')
        page.wait_for_selector('button.comp')
    page.click('[data-all-itp]')
    page.wait_for_selector('#count')
    page.fill('#find','acarbose')
    page.click('[data-reset]')
    for sex,n in [('m',93),('f',89)]:
        page.click('[data-sex="'+sex+'"]')
        assert page.locator('.tile .curve').count()==n
        for q in (1,2,3,4,0):
            page.click('[data-q="'+str(q)+'"]')
            assert page.locator('.tile .curve').count()==n-bool(q)
    checked=page.evaluate("""()=>data.rows.map(r=>{
        show(key(r))
        const valid=!!document.querySelector('#inside h2') && document.querySelectorAll('#inside .curve').length===(r.year===2022?0:1+r.q.length) && !document.querySelector('#inside').innerText.match(/NaN|undefined/)
        dialog.close()
        return valid
    }).filter(Boolean).length""")
    assert checked==202
    for width in [1440,1024,768,390,350]:
        page.set_viewport_size({'width':width,'height':860})
        for name in ['feeding','weight','experiments']:
            page.evaluate('topic=>openDetail(topic)',name)
            page.wait_for_selector({'feeding':'a[href*=PMC2538685]','weight':'.comp','experiments':'.tile'}[name])
            assert page.evaluate('document.body.scrollWidth <= innerWidth'),(width,name)
        page.locator('.tile').first.click()
        assert page.evaluate('dialog.scrollWidth<=dialog.clientWidth'),width
        page.click('[data-close]')
    assert not errors,errors
    print('Passed — all 202 detail views, 14 compound links, sex and quartile filters, five widths.')
    b.close()
