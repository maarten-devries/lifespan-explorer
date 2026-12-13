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
    assert len(studies)>=41
    by_id={r['id']:r for r in studies}
    for s in 'mf':
        def control(key):return by_id[key]['arms'][s]['full'][0]
        assert control('trf8')==control('trf12')
        assert control('gk-combo')==control('gk-tram')==control('gk-rapa')
    assert [a['m'] for a in by_id['trf8']['arms']['m']['full']]==[818,916]
    assert [a['m'] for a in by_id['valine']['arms']['m']['full']]==[777,959]
    assert by_id['valine']['arms']['f']['full'][1]['c']==10
    assert by_id['oskm']['marker']==[56,'8 wk']
    assert by_id['oskm']['arms']['p']['control']!=by_id['dox-only']['arms']['p']['control']
    assert [a['n'] for a in by_id['oskm']['arms']['p']['full']]==[18,15]
    assert [(a['n'],a['m']) for a in by_id['attac-b6']['arms']['m']['full']]==[(31,624),(25,843)]
    for title,default_id,variants in [('Partial reprogramming','oskm',2),('Senescent cell clearance','attac-mix',4)]:
        entry=t.locator('#runlist label').filter(has_text=title)
        assert entry.count()==1
        entry.click()
        assert by_id[default_id]['info'] in t.inner_text('#readings')
        assert t.locator('[data-schedule]').count()==variants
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
            mark=t.locator('.treatmentStart').first
            if r['marker'][0] is None:
                assert mark.get_attribute('data-day') is None and 'Weaning' in mark.text_content()
            else:
                assert int(mark.get_attribute('data-day'))==r['marker'][0]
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
