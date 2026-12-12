"""Build an offline explorer from the authors' November 2026 data release.
Usage: python3 build.py [path to an extracted copy of the release]
Dependencies: pandas, numpy, openpyxl. No external scripts run.
"""
import csv, json, re, sys, zipfile, hashlib
from pathlib import Path
from urllib.request import urlretrieve
import pandas as pd
import numpy as np

here=Path(__file__).resolve().parent
sha='97a655660de7aaf6a25e3f5e7e3802d20762fe19'
if len(sys.argv)>1:
    root=Path(sys.argv[1])
else:
    z=here/'release.zip'
    if not z.exists():
        urlretrieve('https://codeload.github.com/QuantCell/body-weight-geroprotector-efficacy/zip/'+sha,z)
    root=zipfile.ZipFile(z)
def file(name):
    if isinstance(root,Path):return root/'data'/name
    return root.open('body-weight-geroprotector-efficacy-'+sha+'/data/'+name)
def results(name):
    return pd.read_csv(file('outputs/'+name+'.csv'))
source='inputs/ITP_bodyweight_all_cohorts.xlsx'
assert hashlib.sha256((file(source).read_bytes() if isinstance(root,Path) else file(source).read())).hexdigest()=='bad1d2113547c2b69296be90717145ef4fbc0edd56e0b51fc8e2046cd58a7e9e'
a=pd.read_excel(file(source))
assert len(a)==36973 and not a.duplicated(['cohort','id']).any()
assert a.dead.isin([0,1]).all()
a.loc[~a.bw_6.between(10,100),'bw_6']=np.nan
a['w']=1.
def km(g,entry=0):
    # Group deaths and censorings on the same day before decrementing the risk set.
    x=g.assign(events=g.w*g.dead).groupby('lifespan_days')[['w','events']].sum()
    risk=x.w[::-1].cumsum()[::-1]
    surv=(1-x.events/risk).clip(0,1).cumprod()
    steps=surv[x.events.gt(0)]
    med=int(steps[steps<=.5000000001].index[0])
    pts=[entry,100000]
    for t,p in steps.items():pts.extend([int(t),round(p*100000)])
    if pts[-2]<x.index[-1]:pts.extend([int(x.index[-1]),pts[-1]])
    assert all(x>=y for x,y in zip(pts[1::2],pts[3::2]))
    return dict(n=len(g),c=int(len(g)-g.dead.sum()),m=med,p=pts,
                g=round(np.average(g.bw_6,weights=g.w),1) if entry else None)

rows=[]
land=365.25/2
for r in results('experiment_table').itertuples():
    sex=r.sex[0]
    b=a[(a.cohort==r.cohort)&(a.sex==sex)]
    t=b[b.group==r.code]
    c=b[(b.group=='Control')&b.site.isin(t.site)]
    start=int(re.match(r'\d+',r.starting_age_months)[0])
    dose=r.dose_ppm.replace('Met: 1000, Rapa: 14','1000 + 14').replace('Rapa: 14.7 and ACA: 1000','14.7 + 1000')
    if r.code=='PB125':dose='100'
    rec=dict(name=r.intervention,year=int(r.cohort[1:]),code=r.code,sex=sex,
             dose=dose,start=start,pmid=int(r.pmid),full=[km(c),km(t)],sites=sorted(t.site.unique()),
             pool=r.matched_quartile_analysis=='yes',q=[])
    if r.in_analysis=='yes':
        groups=[]
        for g in [c,t]:
            z=g[g.bw_6.notna()&(g.lifespan_days>land)].copy()
            groups.append(z)
        sites=sorted(set(groups[0].site)&set(groups[1].site))
        rec.update(qsites=sites,hr=[r.interaction_hr,r.interaction_lo,r.interaction_hi])
        for j,z in enumerate(groups):
            z=z[z.site.isin(sites)].copy()
            z['quart']=np.ceil(4*z.groupby('site').bw_6.rank(method='first',pct=True))
            z['w']=1/z.groupby(['site','quart']).w.transform('size')
            groups[j]=z
        for i in range(1,5):
            rec['q'].append([km(z[z.quart==i],land) for z in groups])
    rows.append(rec)
assert len(rows)==182 and sum(r['pool'] for r in rows)==30
curves=results('figure_1_survival_curves')
pooled=[]
for j,r in enumerate(results('matched_quartile_survival').itertuples()):
    ci=results('median_gain_intervals').iloc[j]
    pair=[]
    for arm,m in [('control',r.standardized_control_median),('treated',r.standardized_treated_median)]:
        block=curves[(curves.quartile==j+1)&(curves.group==arm)]
        assert block[block.surviving<=.5].age_days.min()==m
        pts=[x for d,s in zip(block.age_days,block.surviving) for x in [d,round(100000*s)]]
        pair.append(dict(p=pts,m=m))
    pair[0].update(g=round(r.mean_control_weight,1),n=r.unique_mice,ci=[round(ci.gain_pct_lo,1),round(ci.gain_pct_hi,1)])
    pooled.append(pair)
# A separate dietary restriction experiment, using the preprint's day-180 analysis.
f=pd.read_csv(file('inputs/drido_bodyweights_survival.csv'))
f=f[f.Diet.isin(['AL','20','40'])&(f.SurvDays>180)].copy()
weights=[]
for col in f.filter(regex='_BWTest$'):
    day=col.replace('_BWTest','_AgeInDays')
    if day in f: weights.append(pd.DataFrame({'id':f.MouseID,'gap':abs(f[day]-180),'age':f[day],'bw_6':f[col]}))
v=pd.concat(weights).dropna().sort_values(['gap','age']).drop_duplicates('id')
f=f.merge(v[v.gap<=45],left_on='MouseID',right_on='id').rename(columns={'SurvDays':'lifespan_days','Died':'dead'})
f['w']=1.
f['cr']=f.Diet!='AL'
f['quart']=f.groupby('cr').bw_6.transform(lambda s:pd.qcut(s,4,labels=False)+1)
def pairdiet(g):return [km(g[g.cr==x],180) for x in (False,True)]
diet=[pairdiet(f)]+[pairdiet(f[f.quart==k]) for k in range(1,5)]
for i,r in enumerate(results('restriction_quartiles').itertuples()):
    assert [p['m'] for p in diet[i+1]]==[r.al_km_median_days,r.cr_km_median_days]
assert len(f)==559
summary=[]
with open(here/'c22.csv') as src:
    for b in csv.DictReader(src):
        item=dict(n=int(b['n']),m=int(b['median']),tail=int(b['p90']))
        if b['code']=='Control':ref=item
        else:summary.append(dict(name=b['name'],code=b['code'],year=2022,sex=b['sex'],dose=b['dose'],start=int(b['start']),full=[ref,item],q=[],p=b['p']))
with open(here/'medians.csv','w') as out:
    w=csv.writer(out)
    w.writerow('cohort intervention code ppm start_month sex group control_n treated_n control_median_days treated_median_days difference_days percent interaction_HR lower95 upper95'.split())
    for r in rows+summary:
        for i,(c,t) in enumerate([r['full']]+r['q']):
            w.writerow([r[k] for k in ('year','name','code','dose','start','sex')]+['all' if not i else 'Q'+str(i),c['n'],t['n'],c['m'],t['m'],t['m']-c['m'],round(100*(t['m']/c['m']-1),2)]+(r.get('hr',['']*3) if not i else ['']*3))
data=dict(rows=rows+summary,pool=pooled,diet=diet,compounds=results('compound_survival').to_dict('records')[:-1],listed=json.loads((here/'listed.json').read_text()))
(here/'data.js').write_text('const data='+json.dumps(data,separators=(',',':'),allow_nan=False)+';')
print(len(rows),len(summary),len(data['listed']),len(f),f.age.min(),f.age.max())
