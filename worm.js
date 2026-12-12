const wormPaper=(id,label)=>`<a href="${wormStudies.rows.find(r=>r.library===id).link}">${label} ↗</a>`
function wormNotes(rows){
 const notes=[],has=id=>rows.some(r=>r.id===id)
 for(const note of new Set(rows.map(r=>r.context).filter(Boolean)))notes.push(note)
 if(rows.some(r=>r.pair[0].approx&&!r.pair[0].reported))notes.push('≈ marks readings from published survival curves.')
 if(has('mg44'))notes.push('The F₂ <i>age-1(mg44)</i> mutants developed slowly. The <a href="https://doi.org/10.1111/j.1474-9726.2007.00348.x">original study ↗</a> reported nearly tenfold longer median adult life at 20 °C. The plotted cohort is one example.')
 const chen=rows.filter(r=>r.group==='Chen 1A')
 if(chen.length){
  const summary=chen.map(r=>`<i>${r.title}</i> ${r.pair[1].mean.toFixed(1)} d`).join(', ')
  notes.push(`<b>Published means</b> at 25 °C · N2 12.5 d, ${summary}. ${has('double')?'The double mutant lived 5.54× as long on average. ':''}<a href="https://ars.els-cdn.com/content/image/1-s2.0-S2211124713006852-mmc2.xls">Table S1, first experiment ↓</a>`)
 }
 if(has('daf2'))notes.push('The plotted daf-2 experiment is from Chen et al. The <a href="https://pubmed.ncbi.nlm.nih.gov/8247153/">original Kenyon study ↗</a> also reported more than double the wild-type lifespan.')
 if(has('azt'))notes.push('Zidovudine began at the L4 larval stage. The approximate curve follows Fig. S1A and the medians come from the pooled row in Table S1. '+wormPaper('azt','McIntyre et al.'))
 if(rows.some(r=>r.library==='flim'))notes.push('Mutant strains compared with wild-type N2 · '+wormPaper('flim','Morrow et al., Fig. 4'))
 if(has('eat2'))notes.push('The source workbook lists 102 eat-2 outcomes. We retained all rows even though the figure caption gives 100 per group.')
 if(has('hx546'))notes.push('<i>hx546</i> and the much longer-lived <i>mg44</i> are different alleles of <i>age-1</i>.')
 if(rows.some(r=>!r.author))notes.push('CITP compounds start at adult assay entry. Compare each dose with its own vehicle control.')
 if(new Set(rows.map(r=>r.author||'CITP')).size>1)notes.push('Temperature, strain and the definition of day zero vary between studies.')
 return notes
}
