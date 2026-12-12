"""Rebuild the non-ITP figures. Python 3 + openpyxl. Optionally supply an input cache directory."""
import csv, hashlib, json, sys, zipfile, io
from pathlib import Path
from urllib.request import urlretrieve
from collections import Counter
from statistics import mean, median
import openpyxl

dest=Path(__file__).resolve().parent
cache=Path(sys.argv[1]) if len(sys.argv)>1 else dest/'studies-cache'
cache.mkdir(exist_ok=True)
base='https://static-content.springer.com/esm/art%3A10.1038%2F'
repo='https://raw.githubusercontent.com/QuantCell/body-weight-geroprotector-efficacy/97a655660de7aaf6a25e3f5e7e3802d20762fe19/data/inputs/'
def fetch(file,url,sha):
    f=cache/file
    if not f.exists():urlretrieve(url,f)
    assert hashlib.sha256(f.read_bytes()).hexdigest()==sha
    return f
def excel(file,article,n,sha):
    code,yr,num,_=article[1:].split('-')
    url=f'{base}{article}/MediaObjects/{code}_20{yr}_{int(num)}_MOESM{n}_ESM.{file.split(".")[-1]}'
    f=fetch(file,url,sha)
    if file.endswith('zip'):
        f=io.BytesIO(zipfile.ZipFile(f).read('Source data/Source data-Fig.1.xlsx'))
    return openpyxl.load_workbook(f,read_only=True,data_only=True)
def km(records,entry):
    records=list(records)
    n=len(records)
    counts=Counter(x for x,d in records)
    events=Counter(x for x,d in records if d)
    risk=n
    frac=1
    a=b=None
    pts=[entry,100000]
    for t in sorted(counts):
        assert t>=entry
        frac*=1-events[t]/risk
        risk-=counts[t]
        pts.extend([t,round(frac*100000)])
        if a is None and frac<=.50000001:a=t
        if b is None and frac<.49999999:b=t
    assert not risk
    # Midpoint of any flat stretch at exactly 50%, matching the Nature papers.
    m=(a+b)/2 if a is not None and b is not None else None
    return dict(n=n,c=n-sum(events.values()),m=m,p=pts)
def wt(day,nums):
    nums=[v for v in nums if isinstance(v,(float,int))]
    return [day,round(mean(nums),3),len(nums)] if nums else None
result={}
def add(key,pair,w,**extra):
    result[key]=dict(pair=pair,weights=w,**extra)
    print(key,[(r['m'],r['n'],r['c']) for r in pair], [g[0:1]+g[-1:] for g in w])
sem='s41586-026-10940-7'
surv=list(excel('sema6.xlsx',sem,6,'c7a31e8f82a14fe89b34d61c2c8b7755471a8b4e6a4c07e54394574cc304f47c').active.values)
mass=list(excel('sema11.xlsx',sem,11,'c4fee59c6b3fc725ce549b371b74e2658bbab00c5f87fe07b53de9bbaa88e74c').active.values)
add('sema',[km([(d,1) for d in r[1:] if d],600) for r in surv[1:3]],[[wt(r[0],r[a:b]) for r in mass[2:33]] for a,b in [(1,40),(40,80)]])
assert [x['m'] for x in result['sema']['pair']]==[742,834]
for j in range(2):
    for pt,row in zip(result['sema']['weights'][j],mass[36:67]):
        assert abs(pt[1]-row[1+j*2])<.001

# Historical references use only females observed past day 600 in the original control arm.
hist=[]
def history(label,rec):
    k=km([(d,e) for d,e in rec if d>600],600)
    hist.append([label,k['n'],k['m']])
il=excel('il.xlsx','s41586-024-07701-9',13,'4c54e179093442b910e5ff60a9d5a37a0fd63ed881387df0f92a23a03376d873')
surv=list(il['Figure 5'].values)[5:]
for sex,k,tab,cols in [('F',21,'Extended Data Figure 8',[(1,12),(12,25)]),('M',16,'Figure 3',[(7,20),(20,33)])]:
    mass=list(il[tab].values)[3:12]
    records=[[(round(r[k]*7),r[z]) for r in surv if r[z]!=None] for z in (k+1,k+2)]
    if sex=='F':history('IgG controls',records[0])
    add('il'+sex,[km(g,525) for g in records],[[wt((r[0]+75)*7,r[a:b]) for r in mass] for a,b in cols])
    assert [x['m'] for x in result['il'+sex]['pair']]==([820,1025] if sex=='F' else [912,1117])
swim=excel('swim.zip','s41467-025-61443-4',4,'2ec9f68b95a7907f2c2bd61973380acc09f76324fdb4573d4815b75d1ff831ee')
for sex,k,j in [('F','d','b'),('M','e','c')]:
    surv=list(swim['Fig.1'+k].values)[2:]
    mass=list(swim['Fig.1'+j].values)
    records=[[(round(r[1]*30.4375,3),1) for r in surv if r[0] and r[0].startswith(g)] for g in ['SED','EXE']]
    if sex=='F':history('Sedentary controls',records[0])
    add('swim'+sex,[km(g,30) for g in records],[[pt for r in mass[k:k+8] if (pt:=wt(round(r[0]*30.4375),r[1:]))] for k in [2,11]])
    assert [len(x) for x in records]==([48,49] if sex=='F' else [47,56])
dfile='drido_bodyweights_survival.csv'
diet=list(csv.DictReader(fetch(dfile,repo+dfile,'30dc3846a5dc1426b72aeb623c0fe562621839713456142824aee08bc8d8e905').open()))
for arm in ['1D','2D','20','40']:
    pair=[]; w=[]
    for d in ('AL',arm):
        group=[r for r in diet if r['Diet']==d]
        pair.append(km([(int(r['SurvDays']),int(r['Died']=='True')) for r in group],180))
        ww=[]
        for prefix in ['Y1A_Grip','Y1_CBC','Y2_CBC','Y3_CBC']:
            measures=[(float(r[prefix+'_AgeInDays']),float(r[prefix+'_BWTest'])) for r in group if r[prefix+'_BWTest'] and r[prefix+'_AgeInDays']]
            ww.append(wt(round(median(a for a,v in measures)),[v for a,v in measures]))
        w.append(ww)
    add('dr'+arm,pair,w)
assert round(100*(pair[1]['m']/pair[0]['m']-1),1)==36.3
result['historical']=hist
print(hist)
# Match the start of the semaglutide weight record. Each control is counted once.
file='ITP_bodyweight_all_cohorts.xlsx'
ws=openpyxl.load_workbook(fetch(file,repo+file,'bad1d2113547c2b69296be90717145ef4fbc0edd56e0b51fc8e2046cd58a7e9e'),read_only=True,data_only=True).active
rows=iter(ws.values)
fields=next(rows)
itp={}
schedules=['Rapa','rapa_hi_continuous','rapa_hi_cycle','rapa_hi_start_stop','Fis_Cyc','Fis_On']
for row in rows:
    r=dict(zip(fields,row))
    if r['sex']!='f' or r['lifespan_days']<=600:continue
    key=r['cohort'] if r['group']=='Control' else r['group']
    if r['group']!='Control' and (key not in schedules or int(str(r['age_initiation']).split()[0])!=20):continue
    itp.setdefault(key,[]).append((r['lifespan_days'],r['dead']))
cohorts=sorted(k for k in itp if k.startswith('C'))
itp['pooled']=[row for k in cohorts for row in itp[k]]
result['itp']={k:km(v,600) for k,v in itp.items()}
for g in result['itp'].values():
    g['m']=next(t for t,p in zip(g['p'][::2],g['p'][1::2]) if p<=50000)
assert len(cohorts)==17 and result['itp']['pooled']['n']==4507
assert [min(result['itp'][k]['m'] for k in cohorts),max(result['itp'][k]['m'] for k in cohorts)]==[883,917]
assert result['itp']['pooled']['m']==897
print([(k,v['m']) for k,v in result['itp'].items()])
(dest/'outside-data.js').write_text('const external='+json.dumps(result,separators=(',',':'))+';')
with open(dest/'outside.csv','w') as out:
    writer=csv.writer(out)
    writer.writerow(['experiment','arm','n','censored','median_age_days','start_of_curve_days'])
    aliases={'sema':'Semaglutide, female','ilF':'Anti-IL-11, female','ilM':'Anti-IL-11, male','swimF':'Early swimming, female','swimM':'Early swimming, male','dr1D':'Fast 1 day/week, female','dr2D':'Fast 2 days/week, female','dr20':'20% calorie restriction, female','dr40':'40% calorie restriction, female'}
    for k,v in result.items():
        if 'pair' in v:
            for arm,g in zip(['control','intervention'],v['pair']):
                writer.writerow([aliases[k],arm,g['n'],g['c'],g['m'],g['p'][0]])
    for k,g in result['itp'].items():
        writer.writerow(['ITP females alive after day 600',k,g['n'],g['c'],g['m'],600])
