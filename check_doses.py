"""Confirm that every CITP record is still reachable through the grouped picker."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else Path("Mouse lifespan.html").resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 t=b.new_page(viewport={'width':1091,'height':1026})
 errors=[]
 t.on('pageerror',lambda err:errors.append(str(err)))
 t.goto(url+'#worms')
 t.wait_for_selector('#wormType')
 t.select_option('#sourceFilter','all')
 t.select_option('#wormType','citp')
 result=t.evaluate("""()=>{
 const ids=new Set(),rows=()=>[...document.querySelectorAll('#runlist input')]
 const first=rows().map(el=>el.value)
 for(const id of first){
  rows().find(el=>el.value===id).click()
  const strains=[...document.querySelectorAll('[data-strain] option')].map(el=>el.value)
  for(const strain of strains.length?strains:[null]){
   if(strain){
    const s=document.querySelector('[data-strain]')
    s.value=strain
    s.dispatchEvent(new Event('change',{bubbles:true}))
   }
   for(const el of document.querySelectorAll('.dose'))ids.add(el.dataset.id)
  }
 }
 return {rows:first.length,count:ids.size,missing:comparisons.worms.filter(w=>!ids.has(w.id)).map(w=>w.id)}
}""")
 assert result==dict(rows=56,count=249,missing=[]),result
 assert not errors,errors
 print('Verified all 249 CITP curves across the 56 compound and species combinations.')
 b.close()
