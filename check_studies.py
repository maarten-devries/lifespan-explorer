"""Check the new source-specific schedules, control assignments and plot markers."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else Path('Mouse lifespan.html').resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    t=b.new_page(viewport={'width':1150,'height':900})
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(4000)
    t.goto(url)
    t.wait_for_selector('#runGraph svg')
    studies=t.evaluate('additionalStudies')
    assert len(studies)>=18
    for worm in (False,True):
        if worm:
            t.click('#wormView')
            t.wait_for_selector('#wormType')
        for r in studies:
            if ('w' in r['arms'])!=worm:continue
            t.fill('#runSearch',r['id'])
            t.locator('#runlist label').first.click()
            selector=f'.dose[data-id="{r["id"]}"]' if worm else f'[data-schedule="{r["id"]}"]'
            if t.locator(selector).count():t.click(selector)
            txt=t.inner_text('#readings')
            assert r['info'] in txt,(r['id'],txt)
            for a in r['arms'].values():
                assert a['control'] in txt,(a['control'],txt)
                for arm in a['full']:assert str(arm['m'])+' d' in txt,(arm['m'],txt)
            assert int(t.locator('.treatmentStart').first.get_attribute('data-day'))==r['marker'][0]
            assert t.locator('[data-path]').count()==2*len(r['arms'])
            assert not any(x in t.inner_text('#main') for x in ['undefined','NaN'])
            if r.get('mass'):
                t.locator('[data-mass]').first.evaluate('(el)=>el.open=true')
                assert t.locator('#feedingContext .studyplot').count()==len(r['mass'])
            for width in (350,1150):
                t.set_viewport_size({'width':width,'height':900})
                assert t.evaluate('document.body.scrollWidth<=innerWidth'),r['id']
    assert not errors,errors
    print('Verified',len(studies),'comparisons, table values, treatment markers and weight views')
    b.close()
