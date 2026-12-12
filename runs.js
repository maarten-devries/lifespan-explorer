// One selectable schedule can have two independently measured survival curves.
const runs = (() => {
 const palette=['var(--t)','#19668b','#26805a','#864790','#b4780c','#3844a1','#ac3760','#127e80']
 const initialMouse='2017-RaAc_9'
 const featured=[initialMouse,'sema','2015-rapa_hi_continuous','snell','dr20','il','swim']
 const snellSource='https://pmc.ncbi.nlm.nih.gov/articles/PMC34422/#F1'
 const seriesName=s=>s==='p'?'Pooled':s==='w'?'Worms':sexLabel(s)
 let wormSort='gain',wormType='all',mouseSort='featured',rankSex='m'
 const sortOptions=`<option value="gain">Median gain % ↓</option><option value="gainAsc">Median gain % ↑</option><option value="days">Days gained ↓</option><option value="daysAsc">Days gained ↑</option><option value="name">Name A–Z</option>`
 const source=r=>r.worm?.kind||(r.worm?.author?r.worm.genetic?'Mutant':'Drug':r.worm?'CITP':r.itp?'ITP':'Non-ITP')
 const states=new Map()
 // Group for display only. Each tested schedule keeps its original arms and controls.
 const variants=new Map(),preferredSchedule=new Map()
 const mouseTitle=r=>r.groupTitle||r.title
 function register(r,key){
  r.family=key
  if(!variants.has(key))variants.set(key,[])
  variants.get(key).push(r)
 }
 function mouseGroups(items){
  for(const r of items.values()){
   if(r.itp){
    const arm=Object.values(r.arms)[0]
    const regimen=r.title.match(/^(Rapamycin|Fisetin) \((.+)\)$/)
    r.groupTitle=regimen?.[1]||r.title
    if(arm.code.startsWith('AKG_')){
     r.groupTitle='α-Ketoglutarate'
     r.variant='ITP · '+arm.start+' mo'
     r.search='alpha ketoglutarate AKG'
    }
    r.start=arm.start
    r.dose=(isMix(arm)?'1000 + 14.7':arm.dose)+' ppm'
    r.cohort=arm.year
    r.regimen=regimen?.[2]||''
   }else if(r.author&&!r.worm){
    r.groupTitle=r.title
    r.start=r.marker[0]/30.4375
   }else if(r.src==='dr'){
    const fasting=r.id.endsWith('D')
    r.groupTitle=fasting?'Intermittent fasting':'Caloric restriction'
    r.start=6
    r.dose=fasting?r.id[2]+' day'+(r.id==='dr1D'?'':'s')+'/week':r.id.slice(2)+'%'
    r.cohort=2024
   }else continue
   register(r,'mouse/'+r.groupTitle)
  }
  for(const [key,rows] of variants){
   if(!key.startsWith('mouse/'))continue
   rows.sort((a,b)=>a.start-b.start||parseFloat(a.dose)-parseFloat(b.dose)||a.cohort-b.cohort||
    (a.regimen||'').localeCompare(b.regimen||''))
   const first=rows.find(r=>featured.includes(r.id))||rows.find(r=>r.itp||r.id==='hahn-in')||rows[0]
   preferredSchedule.set(key,first.id)
  }
 }
 function mouseRows(rows){
  const groups=new Map()
  for(const r of rows){
   const key=r.family||r.id
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(r)
  }
  return [...groups.values()].map(matches=>{
   if(matches.length===1)return matches[0]
   const active=matches.filter(r=>chosen.has(r.id))
   const visibleSex=mode.length===1?mode:rankSex
   const eligible=matches.filter(r=>r.arms[visibleSex])
   const pool=active.length?active:eligible.length?eligible:matches
   return pool.find(r=>preferredSchedule.get(r.family)===r.id)||seriesFor(pool[0]).find(r=>pool.includes(r))
  })
 }

 const concentration=r=>parseFloat(r.worm.dose)*(r.worm.dose.endsWith(' mM')?1000:1)
 const preferred=s=>/^(N2|AF16|JU1630)/.test(s)?0:1
 const variantOrder=(a,b)=>a.variant?0:preferred(a.worm.strain)-preferred(b.worm.strain)||
  a.worm.strain.localeCompare(b.worm.strain)||concentration(a)-concentration(b)
 function seriesFor(r){
  return variants.get(r.family)||[r]
 }
 function distinctDrugs(rows){
  const groups=new Map()
  for(const r of rows){
   const key=r.family||r.id
   const prev=groups.get(key)
   if(!prev||Number(chosen.has(r.id))>Number(chosen.has(prev.id))||
     (chosen.has(r.id)===chosen.has(prev.id)&&r.family&&variantOrder(r,prev)<0))groups.set(key,r)
  }
  return [...groups.values()]
 }
 function describeGroup(r){
  const rows=seriesFor(r)
  if(r.variant)return r.author+' · '+rows.length+(r.worm.kind==='Drug'?' doses':' comparisons')
  const n=new Set(rows.map(x=>x.worm.dose)).size
  const m=new Set(rows.map(x=>x.worm.strain)).size
  return [n+' dose'+(n===1?'':'s'),m+' strain'+(m===1?'':'s')].join(' · ')
 }
 let worm=false, multi=false, chosen=new Map()
 function changeModel(next){
  if(next===worm)return
  states.set(worm,{chosen,mode,quart,controls,align,query,scope,multi})
  worm=next
  const state=states.get(worm)
  if(state)({chosen,mode,quart,controls,align,query,scope,multi}=state)
  else {
   chosen=new Map()
   add(worm?'double':initialMouse)
   mode='both';quart=0;controls=true;align=false;query='';scope=worm?'C. elegans':'all';multi=false
  }
  age=null
 }
 let align=false, catalog, mode='both', quart=0, controls=true, scope='all', query='', age=null, observer
 function schedules(){
  const items=new Map()
  for(const w of comparisons.worms){
   const info=[w.species,w.strain,w.dose].join(' · ')
   items.set(w.id,{id:w.id,title:w.title,info,src:w.group,worm:w,link:'https://doi.org/'+w.source,
    arms:{w:{full:w.pair,q:[],control:w.ctrl+' control'}}})
  }
  for(const r of items.values())register(r,r.worm.species+'/'+r.title)
  variants.forEach(group=>group.sort(variantOrder))
  for(const w of wormStudies.rows){
   const info=[w.species,w.author,w.id==='azt'?'N2 · 50 μM':w.figure].join(' · ')
   items.set(w.id,{id:w.id,title:w.title,info,src:w.group,worm:w,link:w.link,
    arms:{w:{full:w.pair,q:[],control:w.ctrl}}})
  }
  items.set('snell',{id:'snell',title:'Snell dwarf mutation',info:'2001 · C3H/HeJ × DW/J F₁ · Pit1',src:'snell',
    link:snellSource,arms:{p:{full:comparisons.snell,q:[],control:'Non-dwarf siblings'}}})
  for(const r of data.rows){
   if(!r.full[0].p)continue
   const id=r.year+'-'+r.code
   if(!items.has(id))items.set(id,{id,title:label(r),info:meta(r),arms:{},itp:true})
   items.get(id).arms[r.sex]=r
  }
  for(const [code,title,sex,start,strain,control] of outsideRows){
   const id=code.replace(/[FM]$/,''), src=id.startsWith('dr')?'dr':id
   const year={dr:2024,sema:2026,swim:2025,il:2024}[src]
   if(!items.has(id))items.set(id,{id,title:title.replace('calorie restriction','caloric restriction'),info:year+' · '+strain+' · '+start,arms:{},src,link:studyURL[src]})
   items.get(id).arms[sex[0].toLowerCase()]={code,control,full:external[code].pair,q:comparisons.cr[id]||[]}
  }
  for(const study of additionalStudies){
   const r={...study,src:study.id}
   if(study.arms.w){
    const {full,control}=study.arms.w
    r.worm={...study,species:'C. elegans',pair:full,ctrl:control,library:study.group,
     strain:study.kind==='Drug'?'N2':study.title,dose:study.variant}
    register(r,'paper/'+study.group)
   }
   items.set(r.id,r)
  }
  mouseGroups(items)
  const pin=[...featured,'rapamycin-50-N2_PD1073','acarbose-500-N2_PD1073','metformin-50000-N2_PD1073','thioflavin_t-50-N2']
  const rank=r=>pin.includes(r.id)?pin.indexOf(r.id):100
  return new Map([...items].sort(([,a],[,b])=>rank(a)-rank(b)||mouseTitle(a).localeCompare(mouseTitle(b))||a.info.localeCompare(b.info)))
 }
 function add(id){
  let n=0
  while([...chosen.values()].includes(n))n++
  chosen.set(id,n)
 }
 const color=n=>palette[n]||'hsl('+Math.round(n*137.51%360)+' 55% 37%)'
 const sexIcons=[['m','Male','<circle cx="10" cy="14" r="6.5"/><path d="M14.6 9.4 21 3m-7 0h7v7"/>'],
  ['f','Female','<circle cx="12" cy="8.5" r="6.3"/><path d="M12 15v7m-4-3.6h8"/>']]
 function mount(page=worm?'worms':'runs',ids=[]){
  if(!catalog){catalog=schedules();add(initialMouse)}
  changeModel(page==='worms')
  const linked=[...new Set(ids)].filter(id=>catalog.has(id)&&!!catalog.get(id).worm===worm)
  if(linked.length){
   chosen.clear()
   for(const id of linked)add(id)
   mode='both';quart=0;align=false;controls=true;query='';scope='all';multi=linked.length>1
   if(worm)wormType='all'
  }
  main.innerHTML=`<div class="runpage ${worm?'worms':'mice'}">
   <div class="runhead"><h1>${worm?'Worm':'Mouse'} <em>lifespan</em></h1>
    <div id="species" role="group" aria-label="Model organism"><button aria-pressed="${!worm}" id="mouseView">Mice</button><button aria-pressed="${worm}" id="wormView">Worms</button></div>
   </div>
   <div class="runlayout">
    <aside id="picker">
     <div class="runbar searchBar">
      <input type="search" id="runSearch" placeholder="${worm?'Gene, compound or strain':'Compound, dose or year'}" aria-label="Search runs">
      <button id="multiRuns" aria-label="Select multiple runs" title="Select multiple runs" aria-pressed="${multi}"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 6 2.4 2.4L9 3.6M2 16l2.4 2.4L9 13.6M13 6h9m-9 10h9"/></svg></button>
      <button id="finishRuns">Done</button>
     </div>
     ${worm?`<div id="wormFilters"><select id="wormType" aria-label="Intervention type"><option value="all">All interventions</option><option value="mutant">Genetics</option><option value="drug">Compounds</option><option value="citp">CITP only</option><option value="library">Selected papers</option></select><select id="wormSort" aria-label="Sort worm runs">${sortOptions}</select></div>`:`<div id="mouseFilters"><select id="mouseSort" aria-label="Sort mouse runs"><option value="featured">Featured first</option>${sortOptions}</select><select id="rankSex" aria-label="Rank by sex"><option value="m">Males</option><option value="f">Females</option></select></div>`}
     <div class="runfilters"><select id="sourceFilter" aria-label="Filter run list">${worm?'<option value="all">All species</option><option>C. elegans</option><option>C. briggsae</option><option>C. tropicalis</option>':'<option value="all">All studies</option><option value="itp">ITP only</option><option value="other">Other studies</option>'}<option value="selected">Selected only</option></select><button id="clearRuns" ${multi?'':'hidden'}>Clear</button><span id="totalRuns"></span></div>
     <small id="sortBasis" hidden></small>
     <div id="runlist"></div>
     <small>${worm?'Each gain uses the strain and dose shown here and its own control. ≈ marks figure estimates.':'<button id="seeAgents">14 single agents by weight ↓</button> · <a href="#experiments">ITP grid</a>'}</small>
    </aside>
    <section class="runviz">
     <button id="editRuns" aria-controls="picker"></button>
     <div class="runbar runsettings">
      ${worm?'<strong>Caenorhabditis</strong><span id="wormCaption"></span>':''}
      <div id="sexViews" role="group" aria-label="Display sexes">${sexIcons.map(([id,t,icon])=>`<button type="button" aria-label="${t}" title="${t}" data-mode="${id}"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></button>`).join('')}
       <label id="splitChoice"><input type="checkbox" id="splitPanels">Split panels</label></div>
      <label>6-month weight <select id="runWeight"><option value="0">All mice</option>${names.map((t,i)=>`<option value="${i+1}">Q${i+1} · ${t}</option>`).join('')}</select></label>
     </div>
     <div id="dosePanel"></div>
     <div class="runbar runscale"><strong>Survival</strong><span id="sexKey"></span><label class="controlKey"><input type="checkbox" id="withControl"> Controls</label></div>
     <div id="runGraph"></div>
     <label id="alignLabel" hidden><input type="checkbox" id="alignStart"> Compare females alive at day 600</label>
     <div id="runNotes" aria-live="polite"></div>
     <div id="readings"></div>
     <div id="feedingContext"></div>
     ${worm?`<details class="wormSource"><summary>How the worm runs were matched</summary><p>Mutants use their study’s wild-type controls. Published traces are approximate. The table uses the first day at or below 50% survival unless the paper reports the median directly. Mean effects are shown separately. C numbers label control sets unique to the current selection.</p><p>Each CITP curve pools individual records from the same strain, dose and study across experiments with a matching vehicle arm. C numbers identify shared controls. The Kaplan–Meier calculation retains censored animals. These descriptive medians can differ from the CITP’s adjusted estimates. Run titles link to the studies.</p><p>Data from the <a href="https://citpaging.org/portal/info">CITP Data Portal</a>, supported by NIA Division of Aging Biology grants U01 AG045844, U01 AG045864, U01 AG045829 and U24 AG056052. <a href="https://citpaging.org/static/downloads/citp_all_lifespan.zip">Download the original records ↓</a></p></details>`:''}
    </section>
   </div></div>${worm?'':agentsFigure()}`
  $('#mouseView').onclick=()=>{if(worm)location.hash='runs'}
  $('#wormView').onclick=()=>{if(!worm)location.hash='worms'}
  if(worm){
   $('#dosePanel').onclick=changeDose
   $('#dosePanel').onchange=changeStrain
   $('#wormType').value=wormType
   $('#wormType').onchange=e=>{wormType=e.target.value;list()}
   $('#wormSort').value=wormSort
   $('#wormSort').onchange=e=>{wormSort=e.target.value;list()}
  }else{
   $('#dosePanel').onclick=changeSchedule
   $('#seeAgents').onclick=()=>{
    $('#picker').classList.remove('editing')
    $('#agentsFigure').scrollIntoView()
   }
   $('#mouseSort').value=mouseSort
   $('#mouseSort').onchange=e=>{mouseSort=e.target.value;list()}
   $('#rankSex').onchange=e=>{rankSex=e.target.value;list()}
  }
  syncSelection()
  $('#multiRuns').onclick=()=>{
   multi=!multi
   if(!multi&&chosen.size>1){
    const id=[...chosen.keys()].at(-1)
    chosen.clear();add(id)
   }
   syncSelection()
   refresh()
  }
  $('#runSearch').value=query
  $('#sourceFilter').value=scope
  $('#clearRuns').onclick=()=>{chosen.clear();age=null;if(!worm||scope==='selected')scope=worm?'C. elegans':'all';query='';$('#sourceFilter').value=scope;$('#runSearch').value='';refresh()}
  $('#readings').onclick=e=>{
   const id=e.target.dataset.drop
   if(id){chosen.delete(id);refresh()}
  }
  $('#runSearch').oninput=e=>{query=e.target.value;list()}
  $('#sourceFilter').onchange=e=>{scope=e.target.value;list()}
  $('#sexViews').onclick=e=>{
   const id=e.target.closest('[data-mode]')?.dataset.mode
   if(!id||mode===id)return
   mode=mode.length>1?(id==='m'?'f':'m'):'both'
   refresh()
  }
  $('#splitPanels').onchange=e=>{mode=e.target.checked?'split':'both';paint()}
  $('#runWeight').onchange=e=>{quart=+e.target.value;refresh()}
  $('#alignStart').onchange=e=>{align=e.target.checked;paint()}
  $('#withControl').onchange=e=>{controls=e.target.checked;refresh()}
  $('#runlist').onchange=e=>{
   const id=e.target.value
   const run=catalog.get(id)
   if(!worm&&run.family&&!chosen.has(id))preferredSchedule.set(run.family,id)
   if(!multi){
    chosen.clear();add(id)
    if(!worm){
     if(!Object.values(run.arms)[0].q.length)quart=0
     if(run.arms.p||mode.length===1&&!run.arms[mode])mode='both'
    }
    if($('#picker').classList.contains('editing'))$('#finishRuns').click()
   }else if(chosen.has(id))seriesFor(catalog.get(id)).forEach(r=>chosen.delete(r.id))
   else add(id)
   if(worm||scope==='selected'||!multi||seriesFor(run).length>1)refresh()
   else {styleList();paint()}
  }
  $('#editRuns').onclick=()=>{$('#picker').classList.add('editing');$('#runSearch').focus()}
  $('#finishRuns').onclick=()=>{$('#picker').classList.remove('editing');$('#editRuns').focus()}
  refresh()
  if(linked.length){
   const list=$('#runlist'),row=list.querySelector('input:checked')?.parentElement
   if(row)list.scrollTop+=row.getBoundingClientRect().top-list.getBoundingClientRect().top
  }
  if(observer)observer.disconnect()
  let width=$('#runGraph').clientWidth
  observer=new ResizeObserver(([entry])=>{
   if(entry.target.isConnected&&width!==entry.target.clientWidth){width=entry.target.clientWidth;paint()}
  })
  observer.observe($('#runGraph'))
 }
 function syncSelection(){
  $('#multiRuns').title=multi?'Switch to single selection':'Select multiple runs'
  $('#multiRuns').setAttribute('aria-pressed',multi)
  $('#clearRuns').hidden=!multi
 }
 function mouseDescription(run,ranked){
  const rows=seriesFor(run)
  const count=key=>new Set(rows.map(r=>r[key])).size
  const active=rows.filter(r=>chosen.has(r.id))
  if(run.variant)return source(run)+' · '+run.info
  if(ranked||query.trim()||active.length===1){
   const extra=run.regimen?' · '+run.regimen:''
   return source(run)+' · '+(run.itp?run.info+extra:run.dose+' · '+run.info)
  }
  if(active.length>1)return source(run)+' · '+active.length+' of '+rows.length+' schedules selected'
  const labels=[source(run)]
  if(count('dose')>1)labels.push(count('dose')+(run.itp?' doses':' levels'))
  else labels.push(run.dose)
  if(count('start')>1)labels.push(count('start')+' start ages')
  else labels.push('start '+run.start+' mo')
  if(count('dose')===1&&count('start')===1)labels.push(rows.length+' schedules')
  return labels.join(' · ')
 }
 function changeSchedule(e){
  const btn=e.target.closest('[data-schedule]')
  if(!btn)return
  const r=catalog.get(btn.dataset.schedule)
  if(query.trim()&&!matchesSearch(r,query.trim().split(/\s+/).map(norm))){
   query='';$('#runSearch').value=''
  }
  if(multi&&chosen.has(r.id)){
   chosen.delete(r.id)
  }else{
   if(!multi){
    chosen.clear()
    if(r.arms.p||mode.length===1&&!r.arms[mode])mode='both'
    if(!Object.values(r.arms)[0].q.length)quart=0
   }
   preferredSchedule.set(r.family,r.id)
   add(r.id)
  }
  refresh()
  const selectedRow=$('#runlist input:checked')
  if(!multi&&selectedRow){
   const list=$('#runlist'),label=selectedRow.parentElement
   const box=list.getBoundingClientRect(),row=label.getBoundingClientRect()
   if(row.top<box.top||row.bottom>box.bottom)list.scrollTop+=row.top-box.top
  }
  const target=$('#dosePanel').querySelector(`[data-schedule="${r.id}"][data-field="${btn.dataset.field}"]`)
  if(target)target.focus({preventScroll:true})
 }
 function mousePanel(selected){
  const panel=$('#dosePanel')
  const groups=mouseRows(selected).filter(r=>seriesFor(r).length>1)
  panel.innerHTML=groups.map(current=>{
   const rows=seriesFor(current)
   const options=(field,label,choices,text)=>{
    const buttons=choices.map(r=>{
     const on=chosen.has(r.id)
     return `<button data-field="${field}" data-schedule="${r.id}" aria-pressed="${on}" style="--series:${on?color(chosen.get(r.id)):'var(--ink)'}">${text(r)}</button>`
    }).join('')
    return `<div class="scheduleOptions" role="group" aria-label="${label}"><span>${label}</span>${buttons}</div>`
   }
   if(current.variant){
    const choices=rows.filter(r=>chosen.has(r.id)||(scope==='itp'?r.itp:scope==='other'?!r.itp:true))
    const caption=current.author||'ITP'
    return `<section class="scheduleSet" aria-label="${current.title}"><div class="scheduleName"><strong>${current.groupTitle}</strong><small>${caption}</small></div>${options('schedule',multi?'Compare':'Study',choices,r=>r.variant)}</section>`
   }
   const unique=(all,key)=>[...new Set(all.map(r=>r[key]))]
   const starts=unique(rows,'start')
   const doseLabel=current.itp?'Dose':current.id.endsWith('D')?'Fast':'Restriction'
   let controls=''
   if(multi){
    controls=options('schedule','Compare',rows,r=>{
     const info=[]
     if(unique(rows,'dose').length>1)info.push(r.dose)
     if(starts.length>1)info.push('Start '+r.start+' mo')
     if(r.regimen)info.push(r.regimen)
     if(unique(rows,'cohort').length>1)info.push(r.cohort)
     return info.join(' · ')
    })
   }else{
    // Keep the same dose across start ages when the paper tested it.
    const atStart=rows.filter(r=>r.start===current.start)
    const atDose=atStart.filter(r=>r.dose===current.dose)
    if(starts.length>1){
     const choices=starts.map(start=>{
      const available=rows.filter(r=>r.start===start)
      return start===current.start?current:available.find(r=>r.dose===current.dose)||available[0]
     })
     controls+=options('start','Start',choices,r=>r.start+' mo')
    }
    if(unique(rows,'dose').length>1){
     const choices=unique(atStart,'dose').map(dose=>dose===current.dose?current:atStart.find(r=>r.dose===dose))
     controls+=options('dose',doseLabel,choices,r=>r.dose)
    }
    if(atDose.length>1){
     const regimen=unique(atDose,'regimen').length>1
     controls+=options('study',regimen?'Schedule':'Cohort',atDose,r=>regimen?r.regimen:r.cohort)
    }
   }
   const fixed=[]
   if(unique(rows,'dose').length===1)fixed.push(current.dose)
   if(starts.length===1)fixed.push('start '+current.start+' mo')
   if(!multi||unique(rows,'cohort').length===1)fixed.push((current.itp?'ITP ':'')+current.cohort)
   return `<section class="scheduleSet" aria-label="${current.groupTitle}"><div class="scheduleName"><strong>${current.groupTitle}</strong><small>${fixed.join(' · ')}</small></div>${controls}</section>`
  }).join('')
 }
 function changeStrain(e){
  const current=catalog.get(e.target.dataset.strain)
  if(!current)return
  const rows=seriesFor(current)
  const next=rows.filter(r=>r.worm.strain===e.target.value)
  const active=rows.filter(r=>chosen.has(r.id))
  const keep=next.filter(r=>active.some(a=>a.worm.dose===r.worm.dose))
  rows.forEach(r=>chosen.delete(r.id))
  for(const r of keep.length?keep:[next[0]])add(r.id)
  refresh()
 }
 function changeDose(e){
  const button=e.target.closest('button')
  if(!button)return
  const r=catalog.get(button.dataset.id),rows=seriesFor(r)
  if(query.trim()&&!matchesSearch(r,query.trim().split(/\s+/).map(norm))){
   query='';$('#runSearch').value=''
  }
  const action=button.dataset.action
  if(action==='doses'||action==='strains'){
   const batch=rows.filter(a=>action==='doses'?a.worm.strain===r.worm.strain:a.worm.dose===r.worm.dose)
   rows.forEach(a=>chosen.delete(a.id))
   batch.forEach(a=>add(a.id))
   multi=true
   syncSelection()
  }else if(multi){
   if(chosen.has(r.id))chosen.delete(r.id)
   else add(r.id)
  }else{
   chosen.clear();add(r.id)
  }
  refresh()
 }
 function dosePanel(groups){
  const panel=$('#dosePanel')
  panel.innerHTML=groups.filter(r=>r.family).map(r=>{
   const rows=seriesFor(r)
   const strains=[...new Set(rows.map(a=>a.worm.strain))]
   const active=strains.filter(s=>rows.some(a=>a.worm.strain===s&&chosen.has(a.id)))
   const label=r.variant?r.author:groups.length>1?r.title+' · '+r.worm.species:''
   const strainPicker=strains.length>1?`<select data-strain="${r.id}" aria-label="Strain for ${r.title}">
     ${active.length>1?'<option disabled selected>Multiple strains</option>':''}
     ${strains.map(s=>`<option ${active.length===1&&active[0]===s?'selected':''}>${s}</option>`).join('')}
     </select><button data-id="${r.id}" data-action="strains">All strains</button>`:strains[0]
   const strips=active.map(s=>{
    const doses=rows.filter(a=>a.worm.strain===s)
    const buttons=doses.map(a=>{
     const on=chosen.has(a.id)
     return `<button class="dose" data-id="${a.id}" aria-pressed="${on}" style="--dose:${on?color(chosen.get(a.id)):'var(--ink)'}"><span>${a.worm.dose}</span><b>${pct(a.worm.pair)}</b></button>`
    }).join('')
    return `<div class="doseStrip">${active.length>1?`<strong>${s}</strong>`:''}${buttons}${doses.length>1?`<button data-action="doses" data-id="${doses[0].id}">${r.variant&&r.worm.kind!=='Drug'?'Show all':'All doses'}</button>`:''}</div>`
   }).join('')
   return `<div class="doses"><div class="doseHeader">${label?`<b>${label}</b>`:''}${strainPicker}<small>Median change vs. control</small></div>${strips}</div>`
  }).join('')
 }
 function refresh(){
  const y=$('#runlist').scrollTop
  list()
  $('#runlist').scrollTop=y
  paint()
 }
 function matchesSearch(r,words){
   const text=norm([mouseTitle(r),r.title,r.dose||'',r.info,r.id,r.author||'',r.search||'',r.author?r.worm?.kind||'':r.itp?'ITP UM-HET3':r.worm?r.worm.author?(r.worm.genetic?'mutation genetic ':'compound drug '):'CITP':r.id==='snell'?'Flurkey Pou1f1 genetic':descriptions[r.src][0],r.id==='dr20'||r.id==='dr40'?'calorie restriction CR dietary restriction':''].join(' '))
   return words.every(w=>text.includes(w))
 }
 function list(){
  const words=query.trim().toLowerCase().split(/\s+/).map(norm)
  let items=[...catalog.values()].filter(r=>{
   if(!!r.worm!==worm||worm&&scope.startsWith('C.')&&scope!==r.worm.species)return false
   if(worm&&(wormType==='mutant'&&!r.worm.genetic||wormType==='drug'&&(r.worm.genetic||r.worm.kind&&r.worm.kind!=='Drug')||wormType==='citp'&&r.worm.author||wormType==='library'&&!r.worm.library))return false
   if(scope==='selected'&&!chosen.has(r.id)||scope==='other'&&r.itp||scope==='itp'&&!r.itp)return false
   return matchesSearch(r,words)
  })
  items=worm?distinctDrugs(items):mouseRows(items)
  const sort=worm?wormSort:mouseSort
  const ranked=/^(gain|days)/.test(sort), days=sort.startsWith('days')
  const sexKey=worm?'w':mode.length===1?mode:rankSex
  const group=worm?0:quart
  if(!worm){
   $('#rankSex').hidden=!ranked
   $('#rankSex').disabled=mode.length===1
   $('#rankSex').value=sexKey
   $('#sortBasis').hidden=!ranked
   $('#sortBasis').textContent='Displayed schedule vs. its control · '+(group?'weight Q'+group:'full study arms')+'. Missing results last.'
  }
  const scores=new Map()
  if(sort==='name')items.sort((a,b)=>mouseTitle(a).localeCompare(mouseTitle(b)))
  if(ranked||worm){
   for(const r of items){
    const arm=r.arms[sexKey]
    const pair=group?arm?.q[group-1]:arm?.full
    if(!pair||!Number.isFinite(pair[0]?.m)||!Number.isFinite(pair[1]?.m)||pair[0].m<=0)continue
    const value=days?pair[1].m-pair[0].m:gain(pair)
    const approx=pair.some(a=>a.approx&&!a.reported)
    const label=(approx?'≈':'')+sign(value,days&&Number.isInteger(value)||approx?0:1)+(days?' d':'%')
    scores.set(r,{value,label})
   }
   const direction=sort.endsWith('Asc')?1:-1
   if(ranked)items.sort((a,b)=>{
    const x=scores.get(a),y=scores.get(b)
    if(!x||!y)return Number(!x)-Number(!y)
    return direction*(x.value-y.value)
   })
  }
  $('#runlist').scrollTop=0
  $('#totalRuns').textContent=items.length+(worm?' run':' intervention')+(items.length===1?'':'s')
  $('#runlist').innerHTML=items.map(r=>{
   const sex=r.worm?'':r.arms.p?'Sexes pooled':r.arms.f&&r.arms.m?'':r.arms.f?'Female only':'Male only'
   const byline=r.worm&&r.family?describeGroup(r):r.author?r.author:r.worm?.author?r.worm.pair[0].approx?'Figure trace'+(r.id==='azt'?' · reported medians':''):'Individual records':r.arms.p?'Flurkey et al. · Fig. 1':r.itp?'':descriptions[r.src][0].split(' · ')[0]
   const grouped=!worm&&seriesFor(r).length>1
   const detail=grouped?mouseDescription(r,ranked):source(r)+' · '+r.info
   return `<label><input type="${multi?'checkbox':'radio'}" name="run" value="${r.id}"><span>${worm||ranked?`<b class="effectSize">${scores.get(r)?.label??'—'}</b>`:''}<strong>${mouseTitle(r)}</strong>
    <small>${detail}</small>${sex&&(!grouped||ranked)||!r.itp?`<small class="sourceName">${[byline,sex].filter(Boolean).join(' · ')}</small>`:''}</span></label>`
  }).join('')||'<p>No matching runs</p>'
  styleList()
 }
 function styleList(){
  $('#runlist').querySelectorAll('input').forEach(el=>{
   el.checked=chosen.has(el.value)
   el.parentNode.style.setProperty('--swatch',el.checked?color(chosen.get(el.value)):'var(--ink)')
  })
 }
 // Deduplicate only controls with the same cohort, sites, sex and survival data.
 function collect(aligned){
  const lines=[],refs=new Map(),missing=[]
  for(const [id,i] of chosen){
   const run=catalog.get(id)
   if(run.arms.p&&mode!=='both'){missing.push((run.id==='snell'?'Snell dwarf':run.title)+' pools both sexes. Select both icons and turn off Split panels to see it');continue}
   const sexes=worm?['w']:run.arms.p?['p']:['m','f'].filter(s=>mode.length>1||mode===s)
   if(!sexes.some(s=>run.arms[s])){missing.push(run.title+' has no '+sexLabel(mode).toLowerCase()+' curve');continue}
   if(quart&&!Object.values(run.arms)[0].q.length){missing.push(run.title+' lacks linked weight quartiles');continue}
   for(const s of sexes){
    const r=run.arms[s]
    if(!r)continue
    const pair=aligned&&run.itp?[external.itp[refKey(r.code)],external.itp[r.code]]:quart?r.q[quart-1]:r.full
    const sites=quart?r.qsites:r.sites
    const k=JSON.stringify([r.year||run.reference||run.src,s,sites,pair[0]])
    if(!refs.has(k)){
     const group=[...new Set([...refs.values()].map(v=>v.family))]
     const family=[r.year||run.reference||run.src,sites].join('/')
     const ix=group.includes(family)?group.indexOf(family):group.length
     const info=worm?run.info.split(' · ').slice(0,2).join(' · '):run.itp?`ITP ${r.year} · ${sites.join(', ')}`:run.info.split(' · ').slice(0,2).join(' · ')
     refs.set(k,{s,family,labs:run.worm?.labs,ref:'C'+(ix+1),title:r.control||'Control',info,arm:pair[0],count:0,
      ink:['var(--c)','#786343','#766c83','#41615d'][ix]||color(ix+13)})
    }
    const ctrl=refs.get(k)
    ctrl.count++
    lines.push({run,s,r,labs:run.worm?.labs,pair,ctrl,title:run.title,info:run.info,arm:pair[1],ink:color(i),ref:ctrl.ref})
   }
  }
  const all=controls?[...lines,...refs.values()]:lines
  all.forEach((line,i)=>line.index=i)
  return {all,lines,missing,refs:[...refs.values()]}
 }
 function paint(){
  $('#editRuns').textContent='Choose interventions'
  $('#withControl').checked=controls
  $('#runWeight').value=quart
  $('#runWeight').disabled=!quart&&chosen.size>0&&![...chosen.keys()].some(id=>Object.values(catalog.get(id).arms).some(a=>a.q.length))
  document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',mode.length>1||el.dataset.mode===mode))
  $('#splitPanels').checked=mode==='split'
  $('#splitChoice').hidden=mode.length===1
  $('#sexKey').innerHTML=mode==='both'?'<span>Male</span><span>Female</span>':mode==='split'?'':sexLabel(mode)+' mice'
  // Exact day-600 risk sets are available for six ITP schedules with late starts.
  const selected=[...chosen.keys()].map(k=>catalog.get(k))
  if(!worm)mousePanel(selected)
  const eligible=mode==='f'&&!quart&&chosen.has('sema')&&chosen.size>1&&selected.every(r=>
   r.id==='sema'||(r.itp&&r.arms.f?.start===20&&external.itp[r.arms.f.code]))
  const aligned=align&&eligible
  $('#alignLabel').hidden=!eligible
  $('#alignStart').checked=aligned
  const {all,lines,missing,refs}=collect(aligned)
  if(mode==='both'){
   const shown=new Set(lines.map(l=>l.s))
   $('#sexKey').innerHTML=worm?'':Array.from(shown).sort().reverse().map(s=>`<span class="sex-${s}">${seriesName(s)}</span>`).join('')
  }
  const notes=[]
  if(missing.length)notes.push('Off plot · '+[...new Set(missing)].join('. ')+'.')
  if(refs.some(r=>r.count>1))notes.push(worm?'Matching C numbers indicate shared controls.':'Matching C numbers indicate shared controls within each sex.')
  else if(refs.length>1&&new Set(refs.map(r=>r.ref)).size>1)notes.push('C numbers link each run to its own control group.')
  if(worm){
   const groups=distinctDrugs(selected)
   const species=[...new Set(selected.map(r=>r.worm.species))]
   $('.worms .runsettings strong').textContent=species.length===1?species[0]:'Caenorhabditis'
   $('#wormCaption').textContent=groups.length===1?groups[0].title:groups.length+' interventions'
   dosePanel(groups)
   notes.push(...wormNotes(lines.map(l=>l.run.worm)))
  }else if(lines.some(l=>!l.run.itp)){
   if(lines.some(l=>l.run.id==='snell'))notes.push('Snell dwarf and sibling curves are approximate, read from <a href="'+snellSource+'">Flurkey et al., Fig. 1 ↗</a>.')
   notes.push(aligned?'Survival starts at day 600. ITP start ages use 30.44 days per month. The strains differ.':'Curves begin at study entry. Strains and entry ages can differ. Compare each run with its own control.')
   if(lines.some(l=>l.run.id==='sema'))notes.push('<a href="#outside">Check the saline controls ↗</a>')
  }
  if(!worm&&lines.some(l=>l.run.author)){
   notes.push('Additional mouse curves are figure estimates. ≈ marks an estimated median or gain.')
  }
  if(quart){
   if(lines.some(l=>l.run.itp))notes.push('ITP mice ate freely. Weight ranks are relative to each arm and site among six-month survivors. Sites count equally.')
   if(lines.some(l=>l.run.src==='dr'))notes.push('Diet groups use the nearest weight within 45 days of day 180, ranked separately by ration. These weights were recorded before day 180.')
   if(lines.some(l=>l.r.start<=6))notes.push('Treatment starting by six months may already have affected weight.')
  }
  $('#runNotes').innerHTML=notes.join(' ')
  $('#readings').innerHTML=all.length?ledger(all):''
  const openMass=new Set([...document.querySelectorAll('[data-mass][open]')].map(el=>el.dataset.mass))
  $('#feedingContext').innerHTML=worm?'':feedingContext(lines)
  document.querySelectorAll('[data-mass]').forEach(el=>el.open=openMass.has(el.dataset.mass))
  const plot=$('#runGraph')
  plot.className=mode==='split'?'dual':''
  plot.innerHTML=''
  if(!all.length){
   plot.innerHTML='<p class="emptyPlot">'+(chosen.size?'Change the sex or weight filter to see these runs.':'Select a run to plot its survival curve.')+'</p>'
   return
  }
  const min=aligned?600:!worm&&all.every(l=>l.arm.p[0]>=700)?600:0
  const max=worm?(chosen.has('mg44')?280:lines.some(l=>l.arm.p.at(-2)>60)?120:60):Math.max(...all.map(l=>l.arm.p.at(-2)))>1600?1800:1600
  const panels=mode==='split'?['m','f']:['both']
  const render=panels.map(s=>panel(plot,s,s==='both'?all:all.filter(l=>l.s===s),min,max))
  const focusDay=worm?max===280?150:max===120?60:20:900
  const move=day=>{
   age=day
   const values=all.map(l=>surviving(l.arm.p,day??focusDay))
   render.forEach(draw=>draw(values,day))
   $('#dayHead').textContent='Day '+(day??focusDay)
   values.forEach((v,i)=>{
    const cell=$('#val'+i)
    cell.dataset.age=$('#dayHead').textContent
    cell.textContent=v==null?'–':all[i].arm.approx?'≈'+Math.round(v/1000)+'%':(v/1000).toFixed(1)+'%'
   })
  }
  for(const svg of plot.querySelectorAll('svg')){
   svg.onpointermove=svg.onpointerdown=e=>{
    const bounds=svg.getBoundingClientRect()
    const d=min+Math.round((e.clientX-bounds.left-43)/(bounds.width-60)*(max-min))
    move(Math.max(min,Math.min(max,d)))
   }
   svg.onpointerleave=e=>{if(e.pointerType==='mouse')move(null)}
   svg.onkeydown=e=>{
    if(e.key==='Escape')move(null)
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
     e.preventDefault()
     move(Math.max(min,Math.min(max,(age??focusDay)+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?(worm?5:50):1))))
    }
   }
  }
  move(age!=null&&age>=min&&age<=max?age:null)
  for(const row of document.querySelectorAll('[data-trace]')){
   const l=all[row.dataset.trace]
   const highlight=active=>{
    for(const p of plot.querySelectorAll('[data-path]')){
     const other=all[p.dataset.path]
     p.style.opacity=!active||l===other||l.ctrl===other||other.ctrl===l?1:.12
    }
   }
   row.onmouseenter=row.onfocusin=()=>highlight(true)
   row.onmouseleave=row.onfocusout=()=>highlight(false)
  }
 }


 function ledger(all){
  return `<table><thead><tr><th>Run</th><th>${worm?'Labs':'Sex'}</th><th>${worm?'Worms':'Mice'}</th>${quart?'<th>Mean g</th>':''}<th>Median</th><th>vs. control</th><th id="dayHead" title="Percent surviving at this age. Move over the chart to change the day."></th></tr></thead><tbody>`+
   all.map((l,i)=>{
    const title=l.run?l.run.itp?`<button data-key="${key(l.r)}">${l.title}</button>`:
      `<a href="${l.run.link}" target="_blank" rel="noopener">${l.title} ↗</a>`:l.title
    return `<tr data-trace="${i}"><td><div class="traceTitle"><i style="color:${l.ink}" class="${l.s==='p'?'dots':dashed(l)?'dashes':''}"></i><div>
     ${title} <span class="refCode">${l.ref}</span><small>${l.run?source(l.run)+' · ':''}${l.info}</small></div>${multi&&l.run?`<button class="dropRun" data-drop="${l.run.id}" aria-label="Remove ${l.run.title} from all views" title="Remove run">×</button>`:''}</div></td>
     <td>${worm?l.labs||'—':seriesName(l.s)}</td><td>${l.arm.n}</td>${quart?`<td>${l.arm.g}</td>`:''}
     <td><b>${l.arm.approx&&!l.arm.reported?'≈':''}${Math.round(l.arm.m)} d</b></td>
     <td>${l.run?`${l.arm.approx&&!l.arm.reported?'≈'+sign(gain(l.pair),0)+'%':pct(l.pair)}<small>${l.arm.approx&&!l.arm.reported?'≈':''}${delta(l.pair)}</small>`:'—'}</td>
     <td id="val${i}"></td></tr>`
   }).join('')+'</tbody></table>'
 }
 function surviving(p,day){
  if(day==null||day<p[0])return null
  if(day>p.at(-2))return p.at(-1)===0?0:null
  let low=0,high=p.length/2
  while(high-low>1){
   const mid=(high+low)>>1
   if(p[mid*2]<=day)low=mid
   else high=mid
  }
  return p[low*2+1]
 }
 const dashed=l=>mode==='both'&&l.s==='f'
 function startOf(l){
  if(l.run.marker)return l.run.marker
  if(worm)return [0,l.run.worm.genetic?'Inherited':l.run.id==='azt'?'L4 stage':'Adult assay']
  if(l.s==='p')return [0,'Inherited']
  if(l.run.itp)return [l.r.start*30.4375,l.r.start+' mo']
  const d=l.arm.p[0]
  return [d,l.run.src==='dr'?'6 mo':l.run.src==='swim'?'1 mo':l.run.src==='il'?'75 wk':'600 d']
 }
 // Group overlapping starts. Each marker stays at its true age even when
 // the label must move to a different row or hug the left edge.
 function starts(lines,x,w,min){
  const times=new Map()
  for(const l of lines.filter(l=>l.run)){
   const [day,caption]=startOf(l)
   if(!times.has(day))times.set(day,{day,caption,inks:new Set()})
   if(worm&&times.get(day).caption!==caption)times.get(day).caption='Study origin'
   times.get(day).inks.add(l.ink)
  }
  const ends=[]
  const marks=[...times.values()].sort((a,b)=>a.day-b.day)
  for(const m of marks){
   const before=m.day<min
   m.label=(before?'← ':'')+(['Inherited','Adult assay','L4 stage','Study origin'].includes(m.caption)?m.caption:'Start · '+m.caption)
   m.cx=x(Math.max(m.day,min))
   m.left=Math.min(m.cx+5,w-102)
   let row=0
   while(ends[row]>m.left)row++
   ends[row]=m.left+94
   m.row=row
   m.color=m.inks.size===1?[...m.inks][0]:'#524e45'
  }
  return {marks,rows:ends.length}
 }
 function panel(root,sex,lines,min,max){
  const el=document.createElement('div')
  root.append(el)
  if(sex!=='both')el.innerHTML='<h3>'+sexLabel(sex)+'s</h3>'
  if(!lines.length){
   el.innerHTML+='<p class="emptyPlot">No '+sexLabel(sex).toLowerCase()+' data for these runs</p>'
   return ()=>{}
  }
  const w=el.clientWidth,x=d=>43+(d-min)/(max-min)*(w-60)
  const {marks,rows}=starts(lines,x,w,min)
  const top=14+rows*19,h=(w<510?270:340)+rows*19,b=h-42
  const y=v=>b-v/100000*(b-top)
  const tick=(a,c,v,align='middle')=>`<text x="${a}" y="${c}" text-anchor="${align}">${v}</text>`
  let html=''
  for(let v of [0,25,50,75,100]){
   const t=y(v*1000)
   html+=`<path d="M43 ${t}H${w-17}" stroke="${v===50?'var(--sub)':'var(--line)'}" ${v===50?'stroke-dasharray="3 3"':''}/>`+tick(34,t+4,v+'%','end')
  }
  const step=worm?max/(w<520?4:max===280?7:12):w<520?(max-min)/4:200
  for(let d=min;d<=max;d+=step){
   html+=`<path d="M${x(d)} ${top}V${b}" stroke="transparent"/>`+tick(x(d),b+19,d)
  }
  html+=tick(x((min+max)/2),h-2,worm?(lines.some(l=>l.run?.id==='azt'||l.run?.marker?.[1]==='L4 stage')?'Days from study origin':'Adult age in days'):'Age in days')
  for(const {cx,day,left,label,row,color} of marks){
   const yy=top-15-(rows-1-row)*19
   html+=`<g class="treatmentStart" data-day="${day}" fill="${color}">
    <text x="${left}" y="${yy}" font-weight="500">${label}</text>
    <path d="M${cx} ${yy-7}V${top-4}" stroke="${color}"/>
    <path d="M${cx-4} ${top-7}h8l-4 6Z"/>
    ${day>=min?`<path d="M${cx} ${top}V${b}" stroke="${color}" stroke-dasharray="2 4" opacity=".72"/>`:''}</g>`
  }
  for(const l of [...lines].reverse()){
   const p=l.arm.p
   let path=`M${x(p[0])} ${y(p[1])}`
   for(let j=2;j<p.length;j+=2)path+=`H${x(p[j]).toFixed(2)}V${y(p[j+1]).toFixed(2)}`
   html+=`<g data-path="${l.index}"><path d="${path}" fill="none" stroke="${l.ink}" stroke-width="${l.run?3:1.65}" stroke-linejoin="round" ${l.s==='p'?'stroke-dasharray="2 2"':dashed(l)?'stroke-dasharray="6 4"':''}/><circle cx="${x(l.arm.m)}" cy="${y(50000)}" r="4.3" stroke="var(--bg)" stroke-width="1.3" fill="${l.ink}"/></g>`
  }
  el.insertAdjacentHTML('beforeend',`<svg width="100%" height="${h}" tabindex="0" role="img" aria-label="Survival by day, ${sex==='both'?'selected runs':sexLabel(sex)+' mice'}. Use left and right arrows to inspect a day in the table.">${html}<g class="cursor"></g></svg>`)
  const cursor=el.querySelector('.cursor')
  const tip=document.createElement('div')
  tip.className='dayTip'
  tip.hidden=true
  el.append(tip)
  return (values,day)=>{
   tip.hidden=day==null||lines.length>9||w<400
   if(day==null){cursor.innerHTML='';return}
   if(!tip.hidden){
    tip.style.left=x(day)>w/2?'8%':'auto'
    tip.style.right=x(day)>w/2?'auto':'5%'
    tip.innerHTML=`<b>Day ${day} · surviving</b>`+lines.map(l=>{
     const value=values[l.index]
     let short=l.ref
     if(l.run?.itp)short=isMix(l.r)?l.r.start+' mo':l.info.replace(' · start ',' · ')
     return `<div><i class="${l.s==='p'?'dots':dashed(l)?'dashes':''}" style="color:${l.ink}"></i><span>${l.title} · ${short} · ${worm?l.info:l.s==='p'?'pooled':l.s.toUpperCase()}</span><b>${value==null?'–':l.arm.approx?'≈'+Math.round(value/1000)+'%':(value/1000).toFixed(1)+'%'}</b></div>`
    }).join('')
   }
   const a=Math.max(78,Math.min(x(day),w-54))
   cursor.innerHTML=`<path d="M${x(day)} ${top}V${b}" stroke="#57534e"/>`+
    lines.map(l=>values[l.index]==null||day>l.arm.p.at(-2)?'':`<circle cx="${x(day)}" cy="${y(values[l.index])}" r="4" fill="${l.ink}" stroke="white"/>`).join('')+
    `<rect x="${a-36}" y="${b+2}" width="72" height="22" fill="#23211e"/>`+tick(a,b+18,'Day '+day)
  }
 }
 return mount
})()
