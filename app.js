const $=s=>document.querySelector(s), main=$('#main'), dialog=$('#detail')
const paper='https://www.biorxiv.org/content/10.64898/2026.11.10.765234v1', c22='https://pmc.ncbi.nlm.nih.gov/articles/PMC13356140/', pearson='https://pmc.ncbi.nlm.nih.gov/articles/PMC2538685/#F4', dr='https://www.nature.com/articles/s41586-024-08026-3'
const names=['Lightest quarter','Second quarter','Third quarter','Heaviest quarter'], sign=(n,k=1)=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(k), gain=([c,t])=>100*(t.m/c.m-1), pct=p=>sign(gain(p))+'%', delta=([c,t])=>sign(t.m-c.m,Number.isInteger(t.m-c.m)?0:1)+' days'
const legend=(food=false)=>'<div class="legend"><span class="c">'+(food?'Free feeding':'Control')+'</span><span class="t">'+(food?'Calorie restriction':'Treated')+'</span></div>'
const cite='<a href="'+paper+'">Bouvet &amp; Partridge, preprint ↗</a>'
const chart=(pair,compact=false,start=0,food=false)=>{
 const w=compact?264:280,h=compact?131:184,l=compact?32:46,b=h-24,r=w-9,top=13,max=food?1800:1600
 const x=d=>l+d/max*(r-l),y=v=>b-(b-top)*v/100000
 const text=(X,Y,t,a='middle')=>'<text x="'+X+'" y="'+Y+'" text-anchor="'+a+'">'+t+'</text>'
 let str=''
 for(let v of [100,50,0])str+='<path d="M'+l+' '+y(v*1000)+'H'+r+'" stroke="'+(v===50?'#999993':'#d8d6cc')+'" '+(v===50?'stroke-dasharray="3 3"':'')+'/>'+text(l-5,y(v*1000)+4,v+(compact?'':'%'),'end')
 for(let d of [0,max/2,max])str+=text(x(d),h-5,d,d===max?'end':d===0?'start':'middle')
 if(start)str+='<path d="M'+x(start*30.4375)+' '+top+'V'+b+'" stroke="#817e74" stroke-dasharray="2 3"><title>Treatment began at '+start+' months</title></path>'
 pair.forEach(({p,m},i)=>{
  let path='M'+x(p[0]).toFixed(2)+' '+y(p[1]).toFixed(2)
  for(let k=2;k<p.length;k+=2)path+='H'+x(p[k]).toFixed(2)+'V'+y(p[k+1]).toFixed(2)
  str+='<path class="'+(i?'treated':'control')+'" stroke-width="2.4" stroke-linejoin="round" fill="none" d="'+path+'"/>'
 })
 pair.forEach(({m},i)=>str+='<circle r="4" cx="'+x(m)+'" cy="'+y(50000)+'" stroke="white" fill="'+(i?'var(--t)':'var(--c)')+'"/>')
 return '<svg class="curve" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Percent surviving by age in days. Median ages '+pair[0].m+' and '+pair[1].m+' days.">'+str+'</svg>'
}
const nums=p=>'<span><span class="c">'+p[0].m+'</span> → <span class="t">'+p[1].m+'</span> d</span>'
function quads(q,mode='',start=0){
 const food=mode==='diet',pool=mode==='pool'
 const title=pool?'<i>Fig. 1</i> Survival by six-month weight':'Survival by weight at '+(food?'about ':'')+'six months'
 return '<div class="row fighead"><h3>'+title+'</h3>'+legend(food)+'</div><div class="quads '+(pool?'pooled':'')+'">'+q.map((p,i)=>{
 const [c,t]=p
 return '<div class="quad"><div class="qname"><b>'+names[i]+'</b><small>'+(pool?c.g+' g':c.g+' / '+t.g+' g')+'</small></div>'+chart(p,false,start,food)+'<div class="nums"><span class="gain">'+delta(p)+'</span><b>'+pct(p)+'</b></div><div class="numbers"><span>Median</span>'+nums(p)+'</div><small>'+(pool?'95% CI for gain &nbsp; +'+c.ci[0].toFixed(1)+' to +'+c.ci[1].toFixed(1)+'%':'n = '+c.n+' / '+t.n)+'</small></div>'
 }).join('')+'</div><div class="strip muted"><span>Age in days · Dots mark median lifespan'+(start?' · Vertical line marks first dose':'')+'</span><span>'+(pool?'Weights are control group means.':food?'Mean weights and counts in free-fed / restricted order':'Mean weights and counts in control / treated order')+'</span></div>'
}
function combo(){
 const pair=data.rows.filter(r=>r.code.startsWith('RaAc_')).sort((a,b)=>b.sex.localeCompare(a.sex)||a.start-b.start)
 return `<section id="combination" class="combination">
 <div class="row fighead"><h3><i>Fig. 2</i> Acarbose + rapamycin</h3>${legend()}</div>
 <div class="leadrow"><p>The 2017 study tested two starting ages. Both schedules used the <em>same controls</em> within each sex (300 males and 280 females).</p><p>The male controls lived unusually short lives. That can make the gains look larger. <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12301548/">Study review</a></p></div>
 <div class="quads">${pair.map(r=>`<button class="quad linked" data-key="${key(r)}"><div class="qname"><b>${sexLabel(r.sex)}s</b><small>Start at ${r.start} mo</small></div>
 ${chart(r.full,false,r.start)}
 <div class="nums"><span class="gain">${delta(r.full)}</span><b>${pct(r.full)}</b></div>
 <div class="numbers"><span>Median</span>${nums(r.full)}</div>
 <div class="numbers"><span>Lightest ¼</span><b>${pct(r.q[0])}</b></div>
 <div class="numbers"><span>Heaviest ¼</span><b>${pct(r.q[3])}</b></div>
 <span class="openplot">All four weight groups ↗</span></button>`).join('')}</div>
 <div class="strip muted"><span>Age in days · Vertical line marks first dose · All mice, including deaths before dosing</span><a href="https://pubmed.ncbi.nlm.nih.gov/36179270/">Strong et al. (2022)</a></div>
 <p class="note">Why +86.5%? In the heaviest quarter, male controls lived a median of 525 days. Males treated from nine months lived 979 days. None of the four comparisons establishes that weight changes the treatment effect.</p>
 </section>`
}
function home(){
 $('#evidence').innerHTML=`<div class="cover" style="display:block"><div><h1>Body weight <em>&amp; lifespan</em></h1>
 <p>Across 30 experiments with weight-lowering treatments, the heaviest males gained the most days. Their median lifespan still fell short of the lightest controls by 81 days.</p>
 <div class="byline">NIA Interventions Testing Program &nbsp; · &nbsp; 8,137 male mice &nbsp; · &nbsp; Free access to food</div></div>
 </div>`+
 '<div class="slab">'+quads(data.pool,'pool')+'</div>'+
 '<div class="footnotes"><div><p>From the lightest to the heaviest quarter, median lifespan fell by <b class="c">217 days in controls</b> and <b class="t">136 days in treated mice</b>.</p></div><div><p>The <a href="'+paper+'">preprint</a> found a weaker pattern in females. <a href="#feeding">What if food access changes?</a></p>'+
 '<details><summary>Methods and source data</summary><p>All were alive at six months and weighed before dosing. The authors ranked mice separately within each site, experiment and treatment arm. Each site within each experiment contributes equally to each quarter. Some experiments share controls. Weight-lowering means treated mice averaged more than 1 g less than controls across available post-dose measurements.</p><p>These are the authors’ standardized Kaplan–Meier curves and 95% bootstrap intervals for the median percentage change. Across all eligible experiments, the treatment-by-weight hazard ratio per standard deviation was 0.945 (95% CI 0.911–0.980) in males and 1.030 (0.994–1.067) in females. Body weight alone cannot identify how much a mouse ate or how much fat it carried.</p><p>'+cite+'</p></details>'+
 '</div></div>'+combo()
}
function agentsFigure(){
 return '<section class="section" id="agentsFigure"><div class="row fighead"><h3><i>Fig. 3</i> Fourteen single agents</h3><a href="#experiments" data-all-itp>All ITP experiments →</a></div><p><b>Male mice · 26 pooled ITP experiments.</b> The heaviest quarter gained more than the lightest for 13 of 14 compounds. Glycine was the exception.</p>'+
 '<div class="slab"><div class="row"><b>Change in median lifespan vs. controls</b><div class="legend"><b><i class="dot"></i> Lightest ¼</b><b><i class="dot fill"></i> Heaviest ¼</b></div></div>'+
 '<div class="comp header"><span>Compound</span><span style="display:flex;justify-content:space-between"><span>−10%</span><span>0</span><span>+10%</span><span>+20%</span><span>+30%</span></span><button data-sort="lowest_gain_pct">Light</button><button data-sort="overall_gain_pct">All</button><button data-sort="highest_gain_pct">Heavy</button></div>'+
 data.compounds.map((r,i)=>{
 let a=r.lowest_gain_pct,b=r.highest_gain_pct
 return '<button class="comp" data-comp="'+i+'"><span>'+r.compound.replace('17alpha','17α')+'</span><svg aria-hidden="true"><line x2="100%" y1="12" y2="12" stroke="#e6e2d9"/><line x1="25%" x2="25%" y2="24" stroke="#8f8c81"/><line x1="'+(a+10)*2.5+'%" x2="'+(b+10)*2.5+'%" y1="12" y2="12" stroke="#aaa699" stroke-width="2"/><circle cx="'+(a+10)*2.5+'%" cy="12" r="5" fill="white" stroke="var(--c)" stroke-width="2"/><circle cx="'+(b+10)*2.5+'%" cy="12" r="5" fill="var(--t)"/></svg><span class="q1">'+sign(a)+'%</span><span>'+sign(r.overall_gain_pct)+'%</span><span class="q4">'+sign(b)+'%</span></button>'
 }).join('')+'<p class="note">Select a compound to inspect its experiments. All mice had free access to food. Differences between quarters alone cannot establish that weight changes the effect. '+cite+'</p></div></section>'
}
let focusCompound=false
let sex='m',q=0,term='',filter='any',order='name'
const sexLabel=s=>s==='m'?'Male':'Female'
const norm=s=>s.toLowerCase().replaceAll('α','alpha').replaceAll('β','beta').replace(/[^a-z0-9]/g,'')
const isMix=r=>r.code.startsWith('RaAc_')
const label=r=>isMix(r)?'Acarbose + rapamycin':r.name
const meta=r=>isMix(r)?'2017 · 1000 + 14.7 ppm · start '+r.start+' mo':r.year+' · '+r.dose+' ppm · start '+r.start+' mo'
const key=r=>r.year+'-'+r.code+'-'+r.sex
function chips(items,active,prop){return '<div class="chips">'+items.map(([a,b])=>'<button data-'+prop+'="'+a+'" aria-pressed="'+(active===a)+'">'+b+'</button>').join('')+'</div>'}
function gallery(){
 $('#evidence').innerHTML='<h1>Survival <em>by intervention</em></h1><p class="dek">Schedules from the same year, sex and sites share controls. Select a plot to see the four weight groups and which other experiments used those mice.</p>'+
 '<div class="tools"><input type="search" id="find" placeholder="Find a drug, code or year" aria-label="Find intervention"><div id="sexes"></div><select id="filter" aria-label="Weight timing"><option value="any">All schedules</option><option value="pre">Weighed before treatment</option><option value="late">Weighed at or after start</option><option value="pool">30 pooled male schedules</option></select><select id="order" aria-label="Sort"><option value="name">By compound</option><option value="year">By cohort</option><option value="gain">Largest median gain</option></select></div>'+
 '<div class="row"><div id="qs"></div>'+legend()+'</div><div class="labels" id="count"></div><div id="cards"></div><div id="more"></div>'+methods()
 $('#find').value=term;$('#order').value=order;$('#filter').value=filter
 $('#find').oninput=e=>{term=e.target.value;focusCompound=false;cards()}
 $('#order').onchange=e=>{order=e.target.value;cards()}
 $('#filter').onchange=e=>{focusCompound=false;filter=e.target.value;if(filter==='pool')sex='m';cards()}
 cards()
}
function cards(){
 $('#sexes').innerHTML=chips([['m','Males'],['f','Females']],sex,'sex')
 $('#qs').innerHTML=chips([[0,'All mice'],[1,'Lightest ¼'],[2,'Q2'],[3,'Q3'],[4,'Heaviest ¼']],q,'q')
 const match=r=>norm([r.name,label(r),isMix(r)?'acarbose plus rapamycin rapamycin acarbose':'',r.code,r.year,r.dose,r.code.startsWith('ND')?'NDGA':r.code.startsWith('17aE2')?'17 alpha estradiol':'',r.code==='HBX'?'benzoxazole':''].join(' ')).includes(norm(term))
 let result=data.rows.filter(r=>r.sex===sex&&(!focusCompound||!r.name.includes(' plus '))&&match(r)&&(!q||r.q.length)&&(filter==='any'||(filter==='pre'&&r.q.length&&r.start>6)||(filter==='late'&&r.q.length&&r.start<=6)||(filter==='pool'&&r.pool)))
 const get=r=>q?r.q[q-1]:r.full
 result.sort((a,b)=>(order==='year'?a.year-b.year:order==='gain'?gain(get(b))-gain(get(a)):label(a).localeCompare(label(b)))||a.year-b.year||a.start-b.start||parseFloat(a.dose)-parseFloat(b.dose))
 const normal=result.filter(r=>r.year<2022),extra=result.filter(r=>r.year===2022)
 $('#count').textContent=normal.length+' survival plots · % surviving by age in days · '+(q?'Six-month weight ranks within each arm and site. † Weight measured at or after treatment began.':'Median change vs. control · Q1 = lightest quarter, Q4 = heaviest at six months. † Dosing had already begun or started that month.')
 const tile=r=>{
 let p=get(r)
 return '<button class="tile" data-key="'+key(r)+'"><div><div class="row"><b>'+label(r)+'</b><span class="gain '+(gain(p)<0?'neg':'')+'">'+pct(p)+'</span></div><small>'+meta(r)+'</small></div><div>'+(r.year===2022?endpoints(p):chart(p,true))+'<div class="nums">'+nums(p)+'<small>'+delta(p)+'</small></div><div class="ends">'+(r.q.length?'Q1 <strong>'+pct(r.q[0])+'</strong> &nbsp; · &nbsp; Q4 <strong>'+pct(r.q[3])+'</strong>'+(r.start<=6?' †':''):r.year===2022?'Published endpoints only':'No six-month weight')+'</div></div></button>'
 }
 $('#cards').innerHTML=(term||filter!=='any'||q?'<button data-reset>Clear filters ×</button>':'')+'<div class="gallery">'+normal.map(tile).join('')+'</div>'+(result.length?'':'<p class="call">No matching plots.</p>')+
 (extra.length?'<h3 class="break">2022 · Published endpoints</h3><p class="muted">Dots show median age and age at 10% survival in days. Individual records were unavailable in this release.</p><div class="gallery">'+extra.map(tile).join('')+'</div>':'')
 let un=data.listed.filter(r=>norm(r.join(' ')).includes(norm(term)))
 $('#more').innerHTML=un.length?'<details '+(term?'open':'')+'><summary>'+un.length+' later NIA listings without survival records here</summary><p>The NIA table lists these as in progress in its April 2026 snapshot.</p><table><tr><th>Agent</th><th>Year</th><th>Diet</th><th>Start</th></tr>'+un.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table></details>':''
}
function endpoints(p){
 return '<svg viewBox="0 0 265 104" style="width:100%;margin:9px 0;font-size:12px;fill:var(--sub)">'+['m','tail'].map((k,i)=>{
 let y=25+i*44
 return '<text x="0" y="'+(y+4)+'">'+(i?'10% alive':'Median')+'</text><path d="M75 '+y+'H260" stroke="#d0d9d2"/>'+p.map((v,j)=>'<circle cx="'+(75+(v[k]-750)*.45)+'" cy="'+(y+j*6-3)+'" r="4" fill="'+(j?'var(--t)':'var(--c)')+'"/><text x="'+(75+(v[k]-750)*.45)+'" y="'+(y+(j?19:-10))+'" text-anchor="middle">'+v[k]+'</text>').join('')
 }).join('')+'</svg>'
}
function methods(){
 return '<details><summary>Data, controls and how to read the curves</summary><p>Individual records for 36,973 UM-HET3 mice in 17 cohorts come from the <a href="https://phenome.jax.org/projects/ITP1">Mouse Phenome Database</a> and <a href="https://genenetwork.org/show_trait?dataset=HET3-ITPPublish&trait_id=50601">GeneNetwork</a>, linked by Bouvet and Partridge. This explorer calculates Kaplan–Meier survival with removals right-censored. The “All mice” view includes recorded outcomes before dosing. The median is the first age with survival at or below 50%. These descriptive differences can differ from NIA’s published analyses.</p><p>For weight panels we retain mice alive beyond 182.625 days with a six-month weight of 10–100 g. We split ranks into quarters within sex, site, cohort and treatment group, breaking ties in source order. Each shared site has equal weight within each quarter. Thus Q1 and Q4 can represent different absolute weights in treated mice and controls. A treatment can itself change weight if dosing began by six months. The weight panels show only experiments with usable weights in both arms. The same controls can appear in several experiments.</p><p>We use dose, schedule and cohort labels from the preprint’s experiment table where they differ from the NIA list. The workbook splits 2020 canagliflozin by actual start and does not include a separate 2016 SG1002 arm. We use NIA’s 100 ppm label for PB125. The NIA table marked dichloroacetate as ongoing, but its 2021 records are included here. The 2022 endpoints are from <a href="'+c22+'">Korstanje et al., Tables 1–2</a>. The 2023–25 list follows <a href="https://www.nia.nih.gov/es/node/45">NIA</a>.</p><p>'+cite+'</p></details>'
}
function popup(content,label){
 $('#inside').innerHTML='<div class="row closebar"><b>'+label+'</b><button data-close>Close ×</button></div>'+content
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function shared(r){
 const others=data.rows.filter(x=>x!==r&&x.sex===r.sex&&x.year===r.year&&String(x.sites)===String(r.sites))
 const site=r.sites?' at '+r.sites.join(', '):''
 return '<details class="shared"><summary>Which experiments share these '+r.full[0].n+' controls?</summary><p>These are the '+r.year+' '+sexLabel(r.sex).toLowerCase()+' controls'+site+'. '+(others.length?'The following schedules use this same control group in the all-mice plots. Their results are therefore statistically linked.':'No other schedule here uses this exact set of sites and controls.')+' Weight panels can omit sites with missing measurements.</p><div class="peers">'+others.map(x=>'<button data-key="'+key(x)+'">'+label(x)+' · '+meta(x).split(' · ').slice(1).join(' · ')+'</button>').join('')+'</div></details>'
}
function show(k){
 let r=data.rows.find(x=>key(x)===k), p=r.full, alt=data.rows.find(x=>x.sex!==r.sex&&x.code===r.code&&x.year===r.year)
 const old=r.year<2022,head='<h2>'+label(r)+'</h2><p class="dek">'+meta(r)+' · '+sexLabel(r.sex)+' mice · free feeding</p>'
 let other=alt?'<button data-key="'+key(alt)+'">Show '+sexLabel(alt.sex).toLowerCase()+'s</button>':'<small>Only males in this schedule</small>'
 const source=old?'<a href="https://pubmed.ncbi.nlm.nih.gov/'+r.pmid+'/">Cohort paper ↗</a>':'<a href="'+c22+'">Korstanje et al. ↗</a>'
 const stats='<div class="stats"><h3>All mice · '+pct(p)+'</h3><p>Median lifespan '+nums(p)+' &nbsp; ('+delta(p)+')</p><p class="c">Control · '+p[0].n+' mice'+(old?' · '+p[0].c+' censored':'')+'</p><p class="t">Treated · '+p[1].n+' mice'+(old?' · '+p[1].c+' censored':'')+'</p><p class="muted">'+(old?'Sites · '+r.sites.join(', ')+' &nbsp; / &nbsp; Age in days':'Reported log-rank P '+r.p)+'</p></div>'
 let out=head+'<div class="row" style="margin-bottom:12px">'+legend()+'<div class="legend">'+source+other+'</div></div>'
 out+='<div class="duo" style="grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr))"><div style="max-width:390px;width:100%;margin:auto">'+(old?chart(p,false,r.start):endpoints(p))+'</div><div>'+stats
 if(r.hr){
 const [v,lo,hi]=r.hr
 out+='<div class="call"><b>Does weight change the treatment effect?</b><p class="note" style="margin-top:4px">Interaction HR '+v.toFixed(3)+' (95% CI '+lo.toFixed(3)+'–'+hi.toFixed(3)+'). '+(lo<=1&&hi>=1?'The interval includes 1. The direction is uncertain.':hi<1?'The relative hazard was more favorable in heavier mice.':'The relative hazard was more favorable in lighter mice.')+'</p></div>'
 }
 out+='</div></div>'+shared(r)
 if(r.q.length){
 out+='<div class="slab">'+quads(r.q,'',r.start)+'</div><p class="note"><b>'+(r.start>6?'Weighed before dosing.':'Weighed at or after treatment began. Treatment could already affect weight.')+'</b> '+(r.qsites.length!==r.sites.length?'Weights available at '+r.qsites.join(', ')+' only. ':'')+'Each quarter uses relative weight within each site and arm. Small groups can give unstable medians.</p>'+
 '<details><summary>How the interaction differs from the curves</summary><p>The Cox model in the preprint estimates the change in the treatment-to-control hazard ratio per standard deviation of six-month weight within arm and site. Values below 1 favor heavier mice. Follow-up starts at six months or first dose, whichever is later. These exploratory intervals have no correction for testing many schedules. The quartile curves start at six months, so they can include deaths before dosing.</p><p>'+cite+' · Supplementary Data 1</p></details>'
 }else if(old)out+='<p class="call">No six-month weights were recorded for this treatment.</p>'
 else out+='<p class="call">The linked workbook ends in 2021. These 2022 endpoints come from the cohort paper. An unusually long-lived female control group at Jackson affected the pooled comparisons.</p><details><summary>Original weight and survival figures from the 2022 cohort</summary><p>Figure 1 shows the groups with reported weight differences. Figure 3 compares three female schedules with and without the Jackson site.</p><p><a href="'+c22+'">Korstanje et al. (2026), Figures 1 and 3 ↗</a></p></details>'
 if(r.code==='Capt'&&r.sex==='m')out+='<p class="call">NIA labels the male captopril result indeterminate.</p>'
 out+='<p class="note">This experiment had no restricted-feeding arm. <a href="#feeding">'+(r.name==='Resveratrol'?'See resveratrol under alternate-day feeding':'Compare separate feeding studies')+' →</a></p>'
 popup(out,'ITP &nbsp; / &nbsp; '+r.year+' &nbsp; / &nbsp; '+r.code)
}
function feeding(){
 $('#evidence').innerHTML='<div class="eyebrow">Feeding studies</div><h1>What changes when <em>food is limited?</em></h1><p class="dek">Every ITP weight group had free access to food. To test whether feeding matters, compare a drug with its own control under each feeding schedule.</p>'+
 '<section class="slab"><div><div class="eyebrow">Resveratrol &nbsp; / &nbsp; Male C57BL/6NIA mice</div><h2>One drug, three diets</h2><p>Pearson and colleagues started resveratrol at one year of age. Compare each colored curve with its own dietary control.</p>'+
 '<p><b>B · Standard diet, free access</b><br>No clear survival benefit at either dose.</p><p><b>C · Standard diet, every other day</b><br>Neither dose clearly improved survival over alternate-day feeding alone.</p><p><b>D · High-fat diet, free access</b><br>Mean remaining lifespan rose by 25–26% relative to high-fat controls.</p>'+
 '<div class="call">Only the high-fat group showed a clear benefit. This study leaves open whether restricting that same high-fat diet would change the result.</div><p class="note"><a href="'+pearson+'">View Figure 4 in Pearson et al., Cell Metabolism (2008) ↗</a></p></div>'+
 '</section>'+
 '<section class="section"><div class="eyebrow">Diet alone &nbsp; / &nbsp; 559 female Diversity Outbred mice</div><h2>What if the intervention is eating less?</h2><p>In a separate experiment, researchers restricted calories by 20% or 40%. The preprint pooled those two groups and compared them with freely fed mice.</p><div class="slab">'+quads(data.diet.slice(1),'diet')+'</div>'+
 '<p>The median gain rose from 96 to 232 days across weight groups. The statistical test for a trend was inconclusive (interaction HR 0.90 per quarter, 95% CI 0.76–1.05). No drug was tested here.</p><details><summary>How these groups were formed</summary><p>We used the recorded weight nearest day 180 within 45 days, measured at ages 154–175 days. We ranked the two feeding groups separately and calculated Kaplan–Meier survival from day 180. The 188 free-fed and 371 restricted mice reproduce the preprint’s eight medians. The fasting arms are excluded.</p></details><p class="note"><a href="'+dr+'">Di Francesco et al., Nature (2024) ↗</a> &nbsp; · &nbsp; '+cite+'</p></section>'
}
const mouseDetails={weight:home,experiments:gallery,feeding,outside,combination:home}
function openDetail(topic){
 if(dialog.open)dialog.close()
 $('#picker').classList.remove('editing')
 if(!$('#evidence')){
  main.insertAdjacentHTML('beforeend','<section id="contextDetail"><button id="returnToPlot">Back to comparison ↑</button><div id="evidence"></div></section>')
  $('#returnToPlot').onclick=()=>{$('#contextDetail').remove();window.scrollTo(0,0)}
 }
 mouseDetails[topic]()
 $(topic==='combination'?'#combination':'#contextDetail').scrollIntoView()
}
function route(){
 if(dialog.open)dialog.close()
 const [page,params]=location.hash.slice(1).split('?')
 const ids=new URLSearchParams(params).get('show')?.split(',')||[]
 runs(['dogs','macaques','flies'].includes(page)?page:['worms','nad','worm-library'].includes(page)?'worms':'runs',ids)
 if(Object.hasOwn(mouseDetails,page))openDetail(page)
 else window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]')
 if(link&&Object.hasOwn(mouseDetails,link.hash.slice(1))){
  e.preventDefault()
  if(link.hasAttribute('data-all-itp')){focusCompound=false;term='';filter='any';sex='m';q=0;order='name'}
  openDetail(link.hash.slice(1))
  return
 }
 let btn=e.target.closest('button')
 if(!btn)return
 const d=btn.dataset
 if(d.key)show(d.key)
 if('close' in d)dialog.close()
 if(d.sort){
  const direction=d.direction==='desc'?'asc':'desc'
  document.querySelectorAll('#agentsFigure [data-sort]').forEach(el=>delete el.dataset.direction)
  d.direction=direction
  const rows=[...document.querySelectorAll('#agentsFigure [data-comp]')]
  const value=el=>data.compounds[el.dataset.comp][d.sort]
  rows.sort((a,b)=>(direction==='asc'?1:-1)*(value(a)-value(b)))
  $('#agentsFigure .header').after(...rows)
 }
 if('comp' in d){
  const r=data.compounds[+d.comp]
  focusCompound=true;term=r.compound;filter='pool';sex='m';q=0;order='year'
  openDetail('experiments')
 }
 if(d.sex){sex=d.sex;if(sex==='f'&&filter==='pool'){focusCompound=false;$('#filter').value=filter='any'}cards()}
 if('q' in d){q=+d.q;cards()}
 if('reset' in d){focusCompound=false;term='';filter='any';q=0;order='name';gallery()}
})
window.addEventListener('hashchange',route)
route()
