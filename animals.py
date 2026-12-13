"""Build animal runs. Pass a directory containing SurvivalData.csv and pnas.1913212116.sd01.xlsx."""
import csv, json, sys, hashlib
from urllib.request import urlretrieve
from pathlib import Path
from collections import defaultdict, Counter
from bisect import bisect_left
import openpyxl

base = Path(sys.argv[1])
runs = []
def trace(n, median, points):
    # Figure readings are steps, not individual event times. Retain incomplete tails.
    return dict(n=n,m=median,p=[0,100000]+[v for t,s in points for v in (t,round(s*1000))],approx=True,reported=True)

def arm(c,t,label):
    return dict(full=[c,t],control=label,q=[])

def series(start,values):
    return [[start+i,v] for i,v in enumerate(values)]

# Lawler et al. Fig 1, reprint of Kealy et al. Count still alive out of 24.
def labs(m, ages):
    assert len(ages)==24
    return trace(24,m,[(t,100*(23-i)/24) for i,t in enumerate(ages)])
c=labs(11.2,[3.5,7.3,7.6,9.1,9.5,9.7,10,10.8,10.9,10.9,10.9,11.1,11.2,11.4,11.5,11.6,12,12.4,12.4,12.7,12.9,12.9,12.9,13.3])
t=labs(13,[4.3,6.3,7.9,10.2,10.7,10.7,11.9,12.4,12.5,12.8,12.9,12.9,13,13.2,13.3,13.3,13.4,13.5,13.5,13.6,13.7,14,14.1,14.6])
runs.append(dict(model='dogs',id='labs',title='Caloric restriction',variant='25% less food',info='Labradors · 25% less food',author='Kealy et al. · 2002',
    arms={'p':arm(c,t,'Paired control')},marker=[8/52,'8 wk'],search='diet feeding dietary Labrador weight Purina',
    link='https://pubmed.ncbi.nlm.nih.gov/11991408/',context='Each dog received 75% of its partner’s ration from eight weeks of age. Controls ate freely until age 3¼ years and received measured portions thereafter.',
    mass={'p':[series(1,[28,31.5,35,33,32,32,32.5,33.5,33,34,33,34,27.5]),series(1,[22.5,24.5,26.5,23,22,22.5,23,24,23.5,23.5,25,27,27.5,29])]}))

# Chiu et al. Use delayed entry and right censoring. No control or treatment effect.
groups=defaultdict(list)
with (base/'SurvivalData.csv').open() as f:
    for row in csv.DictReader(f):
        s=row['Sex'][0].lower()
        t=(float(row['first.age']),float(row['last.age']),int(row['event']))
        assert t[0]<t[1]
        for size in ['All',row['Size_Class_at_HLES'].split(' dogs')[0]]:
            groups[size,s].append(t)

def delayed(rows):
    entered=sorted(a for a,b,e in rows)
    left=sorted(b for a,b,e in rows)
    deaths=Counter(b for a,b,e in rows if e)
    p=[min(entered),100000]
    surv=1
    med=None
    for t,d in sorted(deaths.items()):
        risk=bisect_left(entered,t)-bisect_left(left,t)
        assert risk>=d
        surv*=1-d/risk
        p.extend([round(t,5),round(100000*surv)])
        if med is None and surv<=.5:med=round(t,2)
    p.extend([round(max(left),5),p[-1]])
    return dict(n=len(rows),m=med,p=p,events=sum(deaths.values()))
assert sum(len(groups['All',s]) for s in 'mf')==41047
for key,size in enumerate(['All','Toy and Small','Medium','Standard','Large','Giant']):
    runs.append(dict(model='dogs',id='dap'+str(key),title='Dog Aging Project',observed=True,variant=size.replace(' and ',' & '),info=size+' dogs · 2024 cohort',author='Chiu et al. · 2026',
      link='https://doi.org/10.1007/s11357-026-02448-9',search='size body weight observational',
      context='41,047 companion dogs, 11,739 deaths. Each dog enters at enrollment. Follow-up ends at death or last contact. Size at enrollment reflects breed and build as well as body fat. The all-dogs curve includes the size groups.',
      arms={s:dict(full=[None,delayed(groups[size,s])],q=[]) for s in 'mf'}))

# Mattison et al. 2017. Study Ns and start ranges from Table 1, KM medians
# from Table 3. Approximate (age, survival %) at Fig 1 steps, Fig 2a means in kg.
def macaque(key,label,context,rows):
    run=dict(model='macaques',id=key,title='Caloric restriction',variant=label,info=label+' · 30% target',
      author='Mattison et al. · 2017',link='https://doi.org/10.1038/ncomms14063',context=context,
      search='rhesus diet dietary feeding weight '+('UW' if key=='uw' else 'NIA'),
      arms={},mass={},onset={},ranges={})
    for s,rng,start,c,t,wc,wt in rows:
        run['arms'][s]=arm(trace(*c),trace(*t),'Control')
        run['mass'][s]=[series(*wc),series(*wt)]
        run['onset'][s]=start
        run['ranges'][s]=rng
    runs.append(run)
macaca='NIA controls received measured rations based on age and body weight. '
macaque('uw','Wisconsin · adult','Wisconsin controls could eat freely during the day. Restriction improved survival across sexes combined (Cox P = 0.017).',[
 ('m','7–14',10,(23,26.11,[(11.7,96),(15.2,91),(20,87),(21.2,83),(22.1,78),(24.4,74),(25.1,70),(25.6,65),(26.2,52),(26.7,48),(27.5,43),(27.7,39),(28.6,34),(29,30),(29.6,26),(30,20),(30.2,9),(30.4,4)]),
 (23,28.32,[(10,96),(15.8,91),(18,87),(23.4,83),(24,78),(25.2,74),(26,69),(26.6,65),(27,61),(27.4,55),(28.4,49),(29,45),(29.4,38),(30.5,31),(31.3,25),(31.6,19),(33,12)]),
 (10,[12.8,13.7,14.4,14.8,13.6,13.9,14.6,15,14.7,14.4,14.5,14.5,14.6,13.7,13.3,13,12.9]),(10,[10.4,10.3,10.2,10.9,10.1,10,9.9,9.9,10,10.5,10.5,10.5,10.3,9.8,10.1,10.1,10.1,10.1])),
 ('f','9–15',10,(15,23.86,[(13.8,93),(14.8,87),(18.3,80),(20.1,73),(23,60),(23.4,53),(23.9,47),(25.9,40),(27,33),(27.6,27),(29.1,18)]),
 (15,29.68,[(10.1,93),(10.9,87),(15.8,80),(17.3,73),(25.4,67),(26.8,53),(29.7,40),(31.1,27)]),
 (12,[8.9,9.4,9.7,9.6,9.5,9.4,9.5,9.5,9.3,9.2,9.3,10,10,9.7]),(12,[6.4,6.3,7,7.5,7.9,7.6,7.4,7.9,7.5,7.9,7.3,7.3,7.1,7.5,7.1,7.1]))])
macaque('nia-young','NIA · early',macaca+'The survival difference was inconclusive. At analysis, 38% were still alive. The early groups combine distinct start ages.',[
 ('m','1–2 or 3–5',3.3,(22,28.78,[(7.8,95),(8.5,91),(14.6,86),(22.4,82),(25.6,77),(26,68),(27.2,64),(28,59),(28.8,36)]),
 (20,26.31,[(7,95),(8.5,90),(10.5,85),(14.4,75),(21.2,70),(22,65),(23,60),(25.5,55),(26.1,49),(27.1,44),(29,39),(31,19)]),
 (8,[9.6,9.7,10.5,10.8,11.3,11.6,12,12.5,12.5,12.7,12.9,12.8,12.4,12.6,13,12.6,12.3,12.6,13,12.1]),(8,[7.8,7.8,8.1,8.2,8.6,8.9,9,9.2,9.4,9.9,10.2,10.3,10.1,9.8,10.2,10.3,10.1,9.6,9.5,8.3])),
 ('f','1–3 or 6–14',5,(24,25.67,[(10.6,96),(11.7,92),(16,88),(16.8,84),(18.8,80),(20.9,76),(21.8,72),(22.3,68),(22.8,64),(24.6,59),(25.8,54),(26.8,47),(27.8,39)]),
 (20,22.63,[(6.7,95),(11.6,90),(12.2,85),(12.8,80),(17.6,75),(18,70),(18.7,65),(19.7,60),(20.8,55),(22.6,50),(23,45),(23.8,40),(24,35)]),
 (8,[6.3,6.2,6.3,6.3,6.2,6.4,6.7,6.8,7.1,7.5,7.7,7.7,7.9,7.9,7.7,7.7,7.9,8]),(8,[5.3,5.4,5.4,5.5,5.6,5.9,6,6.1,6.5,6.9,7,7,7.2,7.2,7.1,6.9]))])
macaque('nia-old','NIA · late',macaca+'Late restriction did not significantly improve survival. The controls themselves were long-lived.',[
 ('m','16–23',18,(10,34.78,[(25.2,90),(25.4,80),(30,70),(33.3,60),(34.3,50),(35.5,40),(38.3,30),(39,20),(41,10),(41.3,0)]),
 (10,37.1,[(23.6,90),(28,80),(29.7,70),(31,60),(36,50),(37.6,40),(39.8,30),(40.2,10)]),
 (18,[10.4,10.2,10.3,10,9.9,10,10,10.4,10.9,11.4,11.4,11.2,11.7]),(19,[9,9.7,10.5,10,9.9,10.1,9.8,9.2,8.7,8.3,7.9,8.3])),
 ('f','16–21',18,(8,27.19,[(24,88),(24.7,75),(25,63),(26.5,50),(28.5,38),(33.6,25),(34,13)]),
 (7,27.87,[(16.7,86),(19.1,71),(22.8,57),(28,43),(30.2,29),(30.8,14),(36.3,0)]),
 (20,[6.7,6.9,6.7,6.6,6.8,6.9,6.8,6.8,6.2,6.1,6.7]),(20,[5.9,5.6,6,6.7,7.2,7.2,6.9,6.3,6.8,6.8]))])

# Castillo-Quan et al. Dataset S1. Process deaths before same-day censors.
def fly_curve(rows,col):
    n=at_risk=rows[0][col+1]
    p=[0,100000]
    surv=1
    for row in rows[1:]:
        dead,alive,censored=row[col:col+3]
        assert at_risk==dead+alive+censored
        if dead:
            surv*=1-dead/at_risk
            p.extend([round(row[0],4),round(surv*100000)])
        at_risk=alive
    assert not at_risk
    return dict(n=n,p=p,m=next(t for t,v in zip(p[::2],p[1::2]) if v<=50000))

doses={'Lithium':'1 mM','Rapamycin':'50 μM','Trametinib':'15.6 μM'}
target={'Lithium':'sgg · GSK-3','Rapamycin':'Tor · mTORC1','Trametinib':'Dsor1 · MEK'}
mutant='Ilp2 / Ilp3 / Ilp5 loss'
def fly(title,variant,c,t,ctrl='Vehicle'):
    genes=' · '.join(target[d] for d in doses if d in title)
    dose=' + '.join(doses[d] for d in doses if d in title)
    genetic=title==mutant
    changed=genetic or 'mutant' in variant
    context='Insulin-like peptide genes Ilp2, Ilp3 and Ilp5 were deleted together. '+('The comparison is with wild-type flies.' if genetic else 'Both arms carry the deletion.') if changed else 'Wild-type white Dahomey flies received drug or vehicle in the same sugar–yeast–agar food.'
    runs.append(dict(model='flies',title=title,variant=variant,id='fly'+str(len(flies)),info=variant+(' · '+dose if dose else ''),
        author='Castillo-Quan et al. · 2019',arms={'f':arm(c,t,ctrl)},context=context,
        marker=[0,'Inherited'] if genetic else [2,'2 d'],search=genes+' '+('dilp2 dilp3 dilp5 insulin Ilp2 Ilp3 Ilp5' if changed else '')+' Drosophila '+dose,
        genes=genes,link='https://pmc.ncbi.nlm.nih.gov/articles/PMC6800352/'))
    flies.append(runs[-1])
flies=[]
w=openpyxl.load_workbook(base/'pnas.1913212116.sd01.xlsx',data_only=True)
for sheet in [w.worksheets[i] for i in [5,9,6,7,8,2,3,4]]:
    name=sheet.title
    rows=list(sheet.values)
    cols=range(1,sheet.max_column,3)
    # The Fig 2A trametinib and lithium + rapamycin Alive columns conflict
    # with the event totals at several visits. Use independent runs instead.
    curves={k:fly_curve(rows[2:],k) for k in cols if not (name=='Fig. 2A' and k in (10,13))}
    if name.startswith('Fig. 1'):
        drug=rows[0][4].split(' - ')[1]
        fly(mutant,name,curves[1],curves[7],'Wild type')
        fly(drug,name+' · WT',curves[1],curves[4])
        fly(drug,name+' · mutant',curves[7],curves[10],'Mutant vehicle')
    else:
        for k,curve in curves.items():
            if k!=1:fly(rows[0][k],name.split('. ')[0] if name.startswith('E') else name,curves[1],curve)
# Wei et al., Fig. 1e,g,j,l. Counts at five-day intervals from three
# replicate groups per sex. Zero-filled tails only after an observed zero.
mr=base/'24_674-3.xlsx'
if not mr.exists():
    urlretrieve('https://static-content.springer.com/esm/art%3A10.1038%2Fs43587-024-00674-4/MediaObjects/43587_2024_674_MOESM3_ESM.xlsx',mr)
assert hashlib.sha256(mr.read_bytes()).hexdigest()=='3268c25eaa3e1c576789553f3b586d490950dd30b57cce14ce78a77e0dd34a45'
sheets=openpyxl.load_workbook(mr,read_only=True,data_only=True).worksheets

def fly_counts(rows,first,col):
    reps=[]
    for row in rows[first:first+3]:
        vals=list(row[col:col+19])
        assert vals[0]==50 and 0 in vals and all(v in (0,None) for v in vals[vals.index(0):])
        reps.append([v or 0 for v in vals])
    p=[]
    for j,counts in enumerate(zip(*reps)):
        p.extend([j*5,round(sum(counts)*100000/150)])
        if not sum(counts):break
    return dict(n=150,p=p,m=next(t for t,y in zip(p[::2],p[1::2]) if y<=50000))

for sheet,col,first,start in [(2,3,[2,20],0),(4,2,[1,17],43)]:
    rows=list(sheets[sheet].values)
    arms={s:arm(fly_counts(rows,i,col),fly_counts(rows,i+3,col),'Full methionine') for s,i in zip('mf',first)}
    runs.append(dict(model='flies',title='Methionine restriction',variant=f'Day {start}',id=f'fly-met-{start}',
        info=f'10% of control methionine · day {start}',author='Wei et al. · 2024',arms=arms,
        context='A chemically defined diet supplied 10% of control methionine. Each arm pools three groups of 50 flies per sex. Medians use the first five-day count at or below half alive.',
        marker=[start,f'{start} d'],search='Nature Aging Drosophila diet amino acids MR one-carbon metabolism',
        link='https://www.nature.com/articles/s43587-024-00674-4#Fig1'))

for r in runs:
    for a in r['arms'].values():
        for v in filter(None,a['full']):
            p=v['p']
            assert v['m'] and all(p[i]<=p[i+2] and p[i+1]>=p[i+3]>=0 for i in range(0,len(p)-2,2)),r['id']
    print(r['id'],r['title'],r['variant'],[a['full'][1]['m'] for a in r['arms'].values()])
Path('animals-data.js').write_text('const animalStudies='+json.dumps(runs,separators=(',',':'))+';\n')
