// The highlighted series always retains its own contemporaneous control.
const studyURL={
 sema:'https://www.nature.com/articles/s41586-026-10940-7',
 swim:'https://www.nature.com/articles/s41467-025-61443-4',
 il:'https://www.nature.com/articles/s41586-024-07701-9',
 dr:'https://www.nature.com/articles/s41586-024-08026-3',
 peer:'https://static-content.springer.com/esm/art%3A10.1038%2Fs41586-026-10940-7/MediaObjects/41586_2026_10940_MOESM5_ESM.pdf#page=15',
 itp:'https://github.com/QuantCell/body-weight-geroprotector-efficacy/tree/97a655660de7aaf6a25e3f5e7e3802d20762fe19/data/inputs'
}
const refGroups=[
 ['pooled','All 17 control cohorts'],
 ['Rapa','Rapamycin · 2005 · 14 ppm'],
 ['rapa_hi_continuous','Rapamycin · 2015 · 42 ppm'],
 ['rapa_hi_cycle','Rapamycin · 2015 · alternate months'],
 ['rapa_hi_start_stop','Rapamycin · 2015 · stop at 23 months'],
 ['Fis_On','Fisetin · 2018 · continuous'],
 ['Fis_Cyc','Fisetin · 2018 · intermittent'],
 ...Object.keys(external.itp).filter(k=>k.startsWith('C')).map(k=>[k,k.slice(1)+' controls'])
]
const outsideRows=[
 ['sema','Semaglutide','Female','20 mo','C57BL/6','Saline','Semaglutide'],
 ['ilF','Anti-IL-11','Female','75 wk','C57BL/6J','IgG','Anti-IL-11'],
 ['ilM','Anti-IL-11','Male','75 wk','C57BL/6J','IgG','Anti-IL-11'],
 ['swimF','Early swimming','Female','1–4 mo','C57BL/6J','Sedentary','Swimming'],
 ['swimM','Early swimming','Male','1–4 mo','C57BL/6J','Sedentary','Swimming'],
 ['dr1D','Fast 1 day/week','Female','6 mo','Diversity Outbred','Free feeding','Fast 1 day/week'],
 ['dr2D','Fast 2 days/week','Female','6 mo','Diversity Outbred','Free feeding','Fast 2 days/week'],
 ['dr20','20% calorie restriction','Female','6 mo','Diversity Outbred','Free feeding','20% restriction'],
 ['dr40','40% calorie restriction','Female','6 mo','Diversity Outbred','Free feeding','40% restriction']
]
const refKey=k=>k==='Rapa'?'C2005':k.startsWith('rapa_')?'C2015':k.startsWith('Fis_')?'C2018':k
const inkLines=['#393835','#b53618','#225e78','#35735c']
const styleLine=(j)=>'stroke="'+inkLines[j]+'" stroke-width="2.3" fill="none" stroke-linejoin="round" '+(j===0?'stroke-dasharray="5 3"':j===3?'stroke-dasharray="9 2 2 2"':'')
function seriesTag(label,i){
 return `<span class="trace" style="color:${inkLines[i]}"><svg viewBox="0 0 25 4" width="25" height="4" aria-hidden="true"><path d="M0 2H25" ${styleLine(i)}/></svg>${label}</span>`
}
function plotStudy(series,xt,yt,weight=false,band=false,unit="Day",massUnit="g"){
 const large=band&&window.innerWidth>680
 const width=large?670:450,height=large?325:256,L=46,R=width-10,T=14,B=height-36
 const x=d=>L+(R-L)*(d-xt[0])/(xt.at(-1)-xt[0]), y=v=>B-(B-T)*(v-yt[0])/(yt.at(-1)-yt[0])
 const txt=(x,y,t,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`
 let dom=yt.map(v=>`<path d="M${L} ${y(v)}H${R}" stroke="${v===50?'#8a8980':'#d9d6ca'}" ${v===50?'stroke-dasharray="3 3"':''}/>`+txt(L-6,y(v)+5,v+(weight?' '+massUnit:'%'),'end')).join('')
 dom+=xt.map((d,i)=>txt(x(d),B+21,d,i===0?'start':i===xt.length-1?'end':'middle')).join('')
 function step(p){
  let path='M'+x(p[0]).toFixed(2)+' '+y(p[1]/1000).toFixed(2)
  for(let i=2;i<p.length;i+=2)path+='H'+x(p[i]).toFixed(2)+'V'+y(p[i+1]/1000).toFixed(2)
  return path
 }
 if(band){
  for(const [k,v] of Object.entries(external.itp)){
   if(k.startsWith('C'))dom+='<path d="'+step(v.p)+'" fill="none" stroke="#36738f" stroke-opacity=".20" stroke-width="1.1"/>'
  }
 }
 series.forEach((s,i)=>{
  if(!weight){
   dom+='<path d="'+step(s.p)+'" '+styleLine(i)+'/>'+ `<circle cx="${x(s.m)}" cy="${y(50)}" r="4.5" fill="${inkLines[i]}" stroke="white"><title>Median ${Math.round(s.m)} days</title></circle>`
  }else{
   dom+='<path d="M'+s.map(([d,v])=>x(d)+','+y(v)).join('L')+'" '+styleLine(i)+'/>'
   dom+=s.map(([d,v,n])=>`<circle cx="${x(d)}" cy="${y(v)}" r="${s.length>12?2.6:4}" fill="${inkLines[i]}"><title>${unit} ${d} · ${v.toFixed(1)} ${massUnit} · ${n==null?'Figure estimate':'n = '+n}</title></circle>`).join('')
  }
 })
 return `<svg class="studyplot" viewBox="0 0 ${width} ${height}" role="img" aria-label="${weight?'Mean body weight in '+massUnit:'Percent surviving'} by age in ${unit.toLowerCase()}s">${dom}</svg>`
}
function compareITP(k){
 const itp=external.itp,ctrl=refKey(k),groups=[...external.sema.pair,itp[ctrl]]
 const labels=['Saline','Semaglutide',ctrl==='pooled'?'ITP controls':ctrl.slice(1)+' controls']
 if(ctrl!==k){groups.push(itp[k]);labels.push(k.startsWith('Fis')?'ITP fisetin':'ITP rapamycin')}
 const table=groups.map((g,i)=>`<div class="refline">${seriesTag(labels[i],i)}<span>${g.n.toLocaleString('en-US')}</span><b>${g.m} d</b></div>`).join('')
 $('#refplot').innerHTML=plotStudy(groups,[600,800,1000,1200,1400,1600],[0,25,50,75,100],false,true)
 $('#refstats').innerHTML=`<div class="refline"><span>Group</span><span>Mice</span><span>Median</span></div>${table}
 <p class="insight">Semaglutide <b>+92 days</b> vs. saline${groups.length===4?'<br>'+labels[3]+' <b>'+delta(groups.slice(2))+'</b> vs. its controls':'<br>ITP controls lived <b>'+(itp[ctrl].m-834)+' days</b> longer at the median than the semaglutide group.'}</p>`
}
const descriptions={
 sema:['Y. Feng et al. · Nature (2026)','The mean weight fell from 32.4 to 27.0 g in the first week on semaglutide. The survival and weight files lack shared mouse IDs, so we cannot tell whether heavier mice benefited more.','Mice could eat freely. In a separate cohort, semaglutide reduced food intake by about 24%. The calorie-matched study followed function for five months and did not test lifespan.'],
 il:['Widjaja et al. · Nature (2024)','The lifespan study compared monthly anti-IL-11 (X203) with IgG. Weight comes from separate healthspan cohorts on a different schedule.','Many treated mice were still alive when follow-up ended. The curves stop at the last observation. The weight measurements cannot explain individual survival differences.'],
 swim:['M. Feng et al. · Nature Communications (2025)','Swimming from one to four months improved several later measures of health. Neither sex showed a clear survival benefit.','The mice had free access to food. The number weighed varies by visit. Published ages in months are converted to days using 30.4375 days per month.'],
 dr:['Di Francesco et al. · Nature (2024)','All four diets share 188 freely fed controls. The two-day fast used consecutive days. The calorie-restricted groups received a reduced ration.','Weight points use the first grip visit and annual blood count visits, plotted at each group’s median visit age. Later visits include only measured survivors.']
}
function showStudy(k){
 const row=outsideRows.find(r=>r[0]===k),[id,title,sex,start,strain,c,t]=row, {pair,weights}=external[k]
 const group=k.replace(/[FM]|[0-9]D?$/g,'').replace(/[0-9]/g,'')
 const [author,context,limits]=descriptions[group]
 const xt={sema:[600,700,800,900,1000],il:[525,700,875,1050,1225],swim:[0,300,600,900,1200],dr:[0,450,900,1350,1800]}[group]
 const sw={sema:[600,670,740,810],il:[525,581,637,693],swim:[0,300,600,900,1200],dr:[0,300,600,900,1200]}[group]
 const yt={sema:[24,27,30,33,36],il:[28,32,36,40,44],swim:[10,20,30,40,50],dr:[20,30,40,50]}[group]
 $('#chosen').innerHTML=`<div class="row"><h2>${title} <em>· ${sex.toLowerCase()}s</em></h2><div class="tracekey">${seriesTag(c,0)}${seriesTag(t,1)}</div></div>
 <div class="studygrid"><div><b>Survival</b> <small>${strain} · ${start} · ${pair[0].n} / ${pair[1].n} mice</small>${plotStudy(pair,xt,[0,25,50,75,100])}
 <p>Median age <strong>${Math.round(pair[0].m)} → ${Math.round(pair[1].m)} days</strong> (${pct(pair)}).<br>${pair[0].c} / ${pair[1].c} censored.</p></div>
 <div><b>Mean body weight</b><small>${group==='il'?'Separate cohorts · measured every three weeks':group==='sema'?'Lifespan cohort · measured weekly':'Available measurements at each visit'}</small>
 ${plotStudy(weights,sw,yt,true)}
 <p>${context}</p></div></div>
 <div class="strip"><span>Horizontal axes show age in days. Samples vary over time.</span><a href="${studyURL[group]}">${author} ↗</a></div>
 <p class="note">${limits}</p>
 <details><summary>Weight measurements and sample sizes</summary><table><thead><tr><th colspan="3">${c}</th><th colspan="3">${t}</th></tr><tr>${'<th>Day</th><th>Mean g</th><th>n</th>'.repeat(2)}</tr></thead><tbody>${Array.from({length:Math.max(...weights.map(w=>w.length))},(_,i)=>'<tr>'+weights.map(w=>w[i]?'<td>'+w[i][0]+'</td><td>'+w[i][1].toFixed(1)+'</td><td>'+w[i][2]+'</td>':'<td colspan="3">—</td>').join('')+'</tr>').join('')}</tbody></table></details>`
 document.querySelectorAll('[data-study]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.study===k))
}
function outside(){
 $('#evidence').innerHTML=`<div class="beyond">
 <h1>Semaglutide <em>in context</em></h1>
 <p class="opener">Semaglutide added 92 days to median lifespan in female mice. Even with that gain, the treated group’s median fell below every one of the 17 ITP female control cohorts.</p>
 <section class="comparison">
 <div class="row fighead"><h3><i>Fig. 4</i> Female survival from day 600</h3>
 <label>ITP comparison &nbsp;<select id="reference">${refGroups.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label></div>
 <div class="compare-grid"><figure><div id="refplot"></div><figcaption>Age in days · Faint lines show each ITP control cohort. Dots mark medians.</figcaption></figure>
 <div><div id="refstats" aria-live="polite"></div><p class="note">The semaglutide study used C57BL/6 mice. The ITP used genetically heterogeneous UM-HET3 mice. The saline group is the direct comparison for semaglutide. The ITP curves provide historical context.</p></div></div>
 <div class="strip"><span>ITP control medians ranged from <b>883 to 917 days</b>.</span><span><a href="${studyURL.sema}">Nature paper</a> · <a href="${studyURL.itp}">ITP data</a></span></div>
 <details><summary>Why start at day 600?</summary><p>Semaglutide began at 20 months. Day 600 is the first weight measurement. For a similar starting point we kept female ITP mice observed beyond day 600, counted each control once and calculated Kaplan–Meier survival from that age. These estimates can differ from the all-mice plots, which include earlier deaths. All figures report age from birth. The selector includes all six female ITP schedules with individual records and a 20-month start.</p><p>Of the 4,507 pooled ITP controls, an estimated 84.8% were alive at day 742 and 65.7% at day 834. Comparing across studies cannot separate strain, housing, handling or differences in study endpoints. Each ITP drug uses controls from its own cohort. The ITP median is the first age at or below 50% survival. For semaglutide, the published median is the midpoint of the 50% plateau.</p></details></section>
 <section class="section"><div class="fighead"><h3><i>Fig. 5</i> Were the saline controls short-lived?</h3></div>
 <div class="compare-grid"><div class="history">${historyPlot()}</div>
 <div><p class="insight">The saline controls died earlier than these two female C57BL/6J groups. The 742-day median still falls within the wider range the authors cited.</p>
 <p>Referee 2 asked about daily injections. The authors cited historical medians from 550 to 867 days across different experiments. Without an uninjected group at the same facility, the cause remains open.</p><p class="note"><a href="${studyURL.peer}">Nature peer review and reply, pp. 2 and 15</a></p></div></div>
 <p class="note">The two external groups include only females observed beyond day 600. Neither exactly matches Feng’s colony or injection schedule. The study reports C57BL/6 without a substrain. <a href="${studyURL.il}">IgG controls</a> · <a href="${studyURL.swim}">Sedentary controls</a>. A separate <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC2768517/#T1">Jackson Laboratory survey</a> reported a female C57BL/6J median of 866 days without the day-600 filter.</p></section>
 <section class="section"><div class="row fighead"><h3><i>Fig. 6</i> Lifespan and body weight outside the ITP</h3><a href="outside.csv" download="other-studies.csv">Medians ↓</a></div>
 <p>Choose a row to see both curves. Each comparison uses its own study’s controls. The percentages describe differences in median age at death.</p>
 <div class="chooser"><div class="pickrow heading"><span>Intervention</span><span>Sex</span><span>Age</span><span>Median days</span><span>Change</span></div>
 ${outsideRows.map(([k,name,s,init])=>{
 let p=external[k].pair
 return `<button class="pickrow" data-study="${k}" aria-controls="chosen"><span>${name}</span><span>${s}</span><span>${init}</span><span>${Math.round(p[0].m)} → ${Math.round(p[1].m)}</span><b>${pct(p)}</b></button>`
 }).join('')}</div><div id="chosen" aria-live="polite"></div>
 <details><summary>Survival methods and source files</summary><p>These nine comparisons use individual survival records. We counted reported events and retained censoring for anti-IL-11 and dietary restriction. The semaglutide paper reports no censoring. The swimming file lists lifespans without censoring flags, so each listed duration is treated as an event. When survival sits exactly at 50%, we take the midpoint of that interval, matching the two Nature drug papers. ITP reference curves retain the explorer’s first crossing rule.</p>
 <p>Sources include Feng 2026 Fig. 1a and Extended Data Fig. 2a, Widjaja Fig. 5d–e and separate weight cohorts in Fig. 3b and Extended Data Fig. 8b, Feng 2025 Fig. 1b–e, and <a href="${studyURL.itp}">the Di Francesco records compiled by Bouvet and Partridge</a>. Changes in the average weight of surviving mice may partly reflect which mice were still alive to weigh. We only show group means when there are no reliable individual links.</p></details></section>
 <section class="section"><div class="fighead"><h3><i>Fig. 7</i> Rapamycin with and without trametinib</h3></div>
 <div class="leadrow"><p>The combination increased median lifespan by 34.9% in females and 27.4% in males. Both single drugs and the combination shared controls within each sex.</p><p>These C3B6F1 mice started at six months. Trametinib alone extended lifespan without a detectable weight reduction. The authors reported lower weight with rapamycin and the combination.</p></div>
 <p><a href="https://www.nature.com/articles/s43587-025-00876-4#Fig2">View the original survival curves in Gkioni et al. (2025), Figure 2 ↗</a></p></section>
 <section class="section reading"><h2>More mouse lifespan studies</h2><p>This selection includes null findings and studies using different endpoints. An increase in remaining time after dosing can look much larger than the same gain expressed over the full lifespan.</p>
 <dl>
 <dt><a href="https://www.nature.com/articles/s41586-024-08329-5#Fig4">Lithocholic acid · Qu et al.</a></dt><dd>Three cohorts started at one year. The median estimates favored treatment, but the authors judged the mouse lifespan evidence inconclusive.</dd>
 <dt><a href="https://pubmed.ncbi.nlm.nih.gov/37289866/">Taurine · Singh et al.</a></dt><dd>Starting at 14 months, median lifespan increased roughly 10–12% in C57BL/6J mice. Female controls in two cohorts had medians of 871–885 days.</dd>
 <dt><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8508957/">Calcium α-ketoglutarate · Asadi Shahmirzadi et al.</a></dt><dd>Starting at 18 months, female median survival from treatment rose 16.6% and 10.5% in two cohorts. The male effects were uncertain. <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC13356140/">The ITP found no extension.</a></dd>
 <dt><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6082705/">Dasatinib + quercetin · Xu et al.</a></dt><dd>Treatment started at 24–27 months. Median <em>remaining</em> lifespan increased by 36%.</dd>
 <dt><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3736576/">Metformin · Martin-Montalvo et al.</a></dt><dd>In middle-aged males, low-dose treatment increased <em>mean</em> lifespan by 5.8%. A higher dose was harmful.</dd>
 <dt><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4911707/">Calorie restriction · Mitchell et al.</a></dt><dd>Responses varied with sex, strain and severity of restriction. A larger calorie reduction did not consistently yield longer life.</dd>
 </dl><p class="note">For a broader comparison of lifespan and weight changes across drug experiments, see <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12089533/">Belikov et al.’s DrugAge analysis</a>. The selection is illustrative and does not cover every intervention.</p></section></div>`
 compareITP('pooled')
 showStudy('sema')
 $('#reference').onchange=e=>compareITP(e.target.value)
 document.querySelectorAll('[data-study]').forEach(b=>b.onclick=()=>{
  showStudy(b.dataset.study)
  if($('#chosen').getBoundingClientRect().bottom>innerHeight)$('#chosen').scrollIntoView({block:'start'})
 })
}
function historyPlot(){
 const groups=[['Saline',39,742],['Semaglutide',40,834],...external.historical]
 return '<b>Median age at death, days</b>'+groups.map(([name,n,v],i)=>`<div class="hisrow"><div>${name} <small>n = ${n}</small></div><div class="ruler"><i style="left:${(v-600)/3.6}%;background:${i===1?inkLines[1]:i===0?inkLines[0]:inkLines[2]}"></i></div><b>${Math.round(v)}</b></div>`).join('')+'<div class="hisrow"><div></div><div class="ruleraxis"><span>600</span><span>720</span><span>840</span><span>960</span></div></div>'
}

// These group summaries are distinct from individually linked weight strata.
const diets={
 sema:'Both groups could eat standard chow ad libitum.',
 il:'Both groups ate ad libitum.',
 swim:'Both groups could eat regular chow ad libitum.',
 snell:'Dwarf mice and their siblings could eat chow ad libitum.',
 dr1D:'One 24-hour fast per week. Controls ate freely.',
 dr2D:'Two consecutive fasting days per week. Controls ate freely.',
 dr20:'20% calorie restriction vs. freely fed controls.',
 dr40:'40% calorie restriction vs. freely fed controls.'
}
function feedingContext(lines){
 const outsideLines=lines.filter(l=>!l.run.itp)
 if(!outsideLines.length)return ''
 const groups=new Map()
 for(const l of outsideLines){
  if(!groups.has(l.run))groups.set(l.run,[])
  groups.get(l.run).push(l)
 }
 const items=[]
 const shown=group=>outsideLines.some(l=>l.run.group===group)
 if(shown('ocampo'))items.push(`<p><a href="https://www.youtube.com/watch?v=cKgAS6GAfa4&amp;t=4146s">Borch Jensen · 1:09:06 ↗</a> · In normally aging mice the 2016 paper reported tissue recovery. <a href="https://www.nature.com/articles/s41586-020-2975-4">Lu et al. ↗</a> studied vision after OSK. Neither result establishes longer life in normally aging mice.</p>`)
 if(shown('attac'))items.push(`<p><a href="https://www.youtube.com/watch?v=cKgAS6GAfa4&amp;t=4429s">Borch Jensen · 1:13:49 ↗</a> · INK-ATTAC targets cells marked by p16 (Cdkn2a). <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3468323/">The 2011 study ↗</a> used accelerated-aging mice. The 2016 cohorts aged normally.</p>`)
 const seen=new Set(),described=new Set()
 if(lines.length>outsideLines.length)items.push('<p><b>ITP</b> · All groups had free access to food.</p>')
 for(const [run,curves] of groups){
  const title=`<a href="${run.link}" target="_blank" rel="noopener">${run.displayTitle||run.title} ↗</a>`
  if(run.author){
   const key=run.group==='akg'?run.group:run.id
   if(seen.has(key))continue
   seen.add(key)
   const text=run.displayTitle||(run.group==='akg'?'CaAKG':run.variant)
   const caption=described.has(run.context)?'':`<p><b>${title}</b> · ${run.context}</p>`
   described.add(run.context)
   const mass=run.mass?curves.filter(l=>run.mass[l.s]).map(l=>{
    if(['dietMonths','recordDays'].includes(run.massUnit)){
     const monthly=run.massUnit==='dietMonths'
     const ticks=monthly?[1,6,12,18,24,30]:[0,200,400,600,800,1050]
     return `<figure><figcaption>${l.s==='m'?'Male':'Female'} · ${monthly?'Months on diet':'Age in days'}</figcaption>
      <div class="tracekey">${seriesTag(l.r.control,0)}${seriesTag(text,1)}</div>
      ${plotStudy(run.mass[l.s],ticks,[10,20,30,40,50,60],true,false,monthly?'Month':'Day')}</figure>`
    }
    if(run.massUnit==='weeks'){
     return `<figure><figcaption>Weight relative to week 6 · Age in weeks</figcaption>
       <div class="tracekey">${seriesTag('No doxycycline',0)}${seriesTag(text,1)}</div>
       ${plotStudy(run.mass[l.s],[6,10,14,18,22,26,28],[50,70,90,110],true,false,'Week','%')}</figure>`
    }
    const months=run.massUnit==='months'
    const xt=months?[5,10,14,18,22,26]:run.group==='akg'?[540,630,720,810,900]:[125,300,475,650,825,1000]
    return `<figure><figcaption>${l.s==='m'?'Male':'Female'} · Age in ${months?'months':'days'}</figcaption>
      <div class="tracekey">${seriesTag(l.r.control.split(' · ')[0],0)}${seriesTag(text,1)}</div>
      ${plotStudy(run.mass[l.s],xt,[20,30,40,50,60],true,false,months?"Month":"Day")}</figure>`
   }).join(''):''
   items.push(`<div>${caption}
     ${mass?`<details data-mass="${run.id}"><summary>${text} · Mean body weight over time</summary><div class="massPlots">${mass}</div>
     <small>${['dietMonths','recordDays'].includes(run.massUnit)?'':'Approximate group means read from the figure. '}${run.massNote||'Individual weights cannot be linked to these survival curves.'}</small></details>`:''}</div>`)
   continue
  }
  const intro=`<b>${title}</b> · ${diets[run.id]}`
  if(run.id==='snell'){
   items.push(`<p>${intro} <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC34422/#F5">Fig. 5</a> reports weights for a different cohort. We cannot link those weights to the mice in this curve.</p>`)
   continue
  }
  const context=run.src==='sema'?'Mean weight fell from 32.4 to 27.0 g in week one on semaglutide. The weight and survival files lack shared mouse IDs.':
    run.src==='il'?'Weights come from separate healthspan cohorts on a different dosing schedule.':
    run.src==='swim'?'Group means are available at several ages. Individual weights are not linked to these curves.':
    run.id==='dr20'||run.id==='dr40'?'Use the 6-month weight filter to compare mice by starting weight.':'The study recorded individual weights. The plot shows group means.'
  const plots=curves.map(l=>{
   const [key,,sex,,,c,t]=outsideRows.find(row=>row[0]===l.r.code)
   const {weights}=external[key]
   const xt={sema:[600,670,740,810],il:[525,581,637,693],swim:[0,300,600,900,1200],dr:[0,300,600,900,1200]}[run.src]
   const yt={sema:[24,27,30,33,36],il:[28,32,36,40,44],swim:[10,20,30,40,50],dr:[20,30,40,50]}[run.src]
   return `<figure><figcaption>${sex} · ${run.src==='il'?'Separate cohorts':'Full groups'} · Age in days</figcaption>
    <div class="tracekey">${seriesTag(c,0)}${seriesTag(t,1)}</div>
    ${plotStudy(weights,xt,yt,true)}</figure>`
  }).join('')
  items.push(`<div><p>${intro} ${context}</p><details data-mass="${run.id}"><summary>Mean body weight over time</summary>
    <div class="massPlots">${plots}</div><small>Each point averages the mice weighed at that visit. Sample sizes change over time. ${run.src==='sema'?'A separate cohort ate 24% less on semaglutide. The five-month calorie-matched study assessed function. It did not test whether eating less explained the lifespan gain.':''}</small></details></div>`)
 }
 return `<section class="feedingContext"><h3>${shown('ocampo')||shown('attac')?'Study design and feeding':'Feeding and body weight'}</h3>${items.join('')}</section>`
}
