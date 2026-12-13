"""Check each animal schedule and its ledger, controls, selectors and mobile layout."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url=Path(sys.argv[1] if len(sys.argv)>1 else 'Mouse lifespan.html').resolve().as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':1230,'height':940})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(3500)
    page.goto(url)
    page.wait_for_selector('#runGraph svg')
    data=page.evaluate('animalStudies')
    def switch(prefix):
        page.click('#'+prefix+'View')
        page.wait_for_selector('#'+prefix+'View[aria-pressed=true]')
    def text(sel):
        return page.locator(sel).inner_text()
    def count(sel):
        return page.locator(sel).count()
    for model in ['macaques','dogs','flies']:
        switch(model[:-1] if model!='flies' else 'fly')
        assert not count('#runlist input[type=checkbox]')
        assert count('#runlist label')==len(set(d['title'] for d in data if d['model']==model))
        for d in (r for r in data if r['model']==model):
            page.fill('#runSearch',d['id'])
            row=page.locator('#runlist input[value="'+d['id']+'"]')
            if not row.count():
                page.evaluate("v=>location.hash=v",model+'?show='+d['id'])
                page.wait_for_selector('#runlist input[value="'+d['id']+'"]:checked',state='attached')
            else:
                row.locator('..').click()
            assert d['title'] in text('#readings')
            for a in d['arms'].values():
                t=a['full'][1]
                assert str(t['n']) in text('#readings')
                if model!='flies':assert f"{t['m']:.2f} yr" in text('#readings')
            assert ('Age in years' if model!='flies' else 'Adult age in days') in text('#runGraph')
            assert ('NaN' not in page.inner_html('#runGraph'))
            assert count('[data-path]')==len(d['arms'])*(1 if d.get('observed') else 2)
            assert bool(count('.treatmentStart'))!=bool(d.get('observed'))
            if 'mass' in d:
                page.locator('[data-mass="'+d['id']+'"] summary').click()
                assert 'kg' in text('[data-mass="'+d['id']+'"]')
        page.fill('#runSearch','')
    page.click('[data-schedule=fly-met-43]')
    assert 'before day 43' in text('#runNotes') and count('[data-path]')==4
    page.click('#splitPanels')
    assert count('#runGraph svg')==2
    page.click('#splitPanels')
    page.locator('#runlist input[value=fly-met-43]').wait_for(state='attached')
    page.evaluate("location.hash='flies?show=fly4'")
    page.click('.compareGenes a:nth-child(2)')
    page.wait_for_selector('[data-schedule=fly26][aria-pressed=true]')
    assert count('[data-path]')==4
    assert 'Mutant vehicle' in text('#readings')
    switch('macaque')
    page.click('#multiRuns')
    page.click('#cohorts [data-schedule=uw]')
    assert count('[data-path]')==8
    page.click('#splitPanels')
    assert count('#runGraph svg')==2
    page.click('#withControl')
    assert count('[data-path]')==4
    page.click('[data-mode=m]')
    assert count('[data-path]')==2 and 'Female' in text('#readings')
    switch('dog')
    page.click('[data-schedule=dap0]')
    page.click('[data-mass=salt] summary')
    assert count('.ageBar')==24 and '50,787' in text('#feedingContext')
    page.click('[data-mode=f]')
    assert count('.ageBar')==12 and count('[data-path]')==1
    page.click('.geneIndex summary')
    page.click('.geneIndex>a:first-of-type')
    page.wait_for_selector('#wormView[aria-pressed=true]')
    assert 'daf-2' in text('#readings')
    for width in [360,390,768,1024]:
        page.set_viewport_size({'width':width,'height':844})
        for view in ['fly','dog','macaque','mouse','worm']:
            switch(view)
            page.wait_for_timeout(55)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(view,width)
    assert not errors,errors
    print('Passed',len(data),'animal schedules, linked gene comparisons, split panels, controls and four widths.')
    browser.close()
