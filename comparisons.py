"""Build extra runs. Supply CITP zip and DRiDO csv as the two arguments.
python3 comparisons.py citp_all_lifespan.zip drido_bodyweights_survival.csv
https://citpaging.org/static/downloads/citp_all_lifespan.zip
DRiDO source and commit are in outside.py. Requires pandas.
"""
import hashlib,json,sys,zipfile
from pathlib import Path
import pandas as pd
from statistics import mean

def verified(filename,checksum):
    f=Path(filename)
    assert hashlib.sha256(f.read_bytes()).hexdigest()==checksum
    return f

def survival(g):
    risk=len(g)
    steps=[0,100000]
    frac=1
    median=None
    for day,bin in g.groupby("age"):
        frac*=1-bin.event.sum()/risk
        risk-=len(bin)
        if median is None and frac<=.500000001: median=int(day)
        steps.extend([int(day),round(100000*frac)])
    assert median and not risk and min(steps)>=0
    return dict(n=len(g),c=int(len(g)-g.event.sum()),m=median,p=steps)

# Flurkey et al., PNAS (2001), Fig 1 upper panel, Michigan F1 colony.
# Source https://cdn.ncbi.nlm.nih.gov/pmc/blobs/b4cf/34422/2974108a2ff2/pq1111588001.jpg
# Manually read symbol centres from 400 x 577 image. The authors report 25
# dwarfs. Count 33 control triangles. Do not infer censoring or individual
# records. Use published y coordinates, including the final larger drops.
def snell():
    ctrl=[111,150,172,177,180,183,187,189,189,194,198,203,207,207,208,208,212,213,217,217,218,218,218,219,221,226,227,228,231,231,237,241,245]
    mutant=[(104,24),(223,33),(229,41),(242,50),(246,59),(251,68),(253,76),
            (256,85),(263,93),(265,102),(265,111),(267,119),(268,128),
            (276,137),(276,146),(281,155),(281,163),(284,172),(286,180),
            (290,189),(292,197),(296,208),(303,220),(312,232)]
    def trace(points,maximum,n):
        # Use both published maxima to check the day scale (~30 days per month).
        assert abs((points[-1][0]-61.3)*30/5.2-maximum)<6
        p=[0,100000]
        m=None
        for x,frac in points:
            day=round((x-61.3)*maximum/(points[-1][0]-61.3)/10)*10
            if m is None and frac<=.5:m=day
            if p[-2]==day:p.pop();p.pop()
            p.extend([day,round(100*frac)*1000])
        p[-2]=maximum
        return dict(n=n,m=m,p=p,approx=True)
    return [trace([(x,1-i/33) for i,x in enumerate(ctrl,1)],1060,33),
            trace([(x,(232-y)/216.5) for x,y in mutant],1451,25)]

def dietary(path):
    # Rank separately within each arm. Feeding studies instead pools the two CR doses.
    f=pd.read_csv(path)
    f=f[f.Diet.isin(['AL','20','40']) & (f.SurvDays>180)].copy()
    w=[]
    for col in f.filter(regex='_BWTest$'):
        age=col.replace('_BWTest','_AgeInDays')
        if age in f:
            w.append(pd.DataFrame(dict(MouseID=f.MouseID,gap=(f[age]-180).abs(),weight=f[col])))
    nearest=pd.concat(w).dropna().sort_values('gap').drop_duplicates('MouseID')
    f=f.merge(nearest[nearest.gap<=45],on='MouseID').rename(columns={'SurvDays':'age','Died':'event'})
    assert len(f)==559 and f.MouseID.is_unique
    arms={}
    for arm,g in f.groupby('Diet'):
        arms[arm]=[]
        for _,grp in g.groupby(pd.qcut(g.weight,4,labels=False)):
            line=survival(grp)
            line['p'][0]=180
            line['g']=round(float(grp.weight.mean()),1)
            arms[arm].append(line)
        assert len(arms[arm])==4
    return {'dr'+a:list(zip(arms['AL'],arms[a])) for a in ['20','40']}

def worms(path):
    x=pd.read_csv(zipfile.ZipFile(path).open('citp_all_lifespan.csv'),low_memory=False)
    # Selected manual datasets where the carrier can be identified. Skip alpha
    # estradiol due to discordant concentration metadata, and acarbose batches
    # that do not include the expected water vehicle.
    datasets=['NatureComm_lifespan_chemical','GTE_ACARB_AEST_NDGA_RAPA',
              'AgingCell_metformin','AgingCell_antidiabetic','ATRA_reproducibility']
    x=x[(x.experiment_type=='manual survival') & (x.Condition=='standard') &
        x.dataset_name.isin(datasets)].rename(columns={'DeathAge':'age','Dead':'event'})
    assert x.death_id.is_unique and (x.event+x.Censor==1).all() and (x.age%1==0).all()
    water={'alpha_ketoglutarate','thioflavin_t','valproic_acid','green_tea_extract','acarbose','metformin'}
    labels={'NDGA':'NDGA','np1':'NP1','thioflavin_t':'Thioflavin T','alpha_lipoic_acid':'α-Lipoic acid',
            'alpha_ketoglutarate':'α-Ketoglutarate','tretinoin':'Tretinoin (ATRA)'}
    rows=[]
    for (dataset,species,strain),g in x.groupby(['dataset_name','Species','Strain']):
        for (drug,conc,unit),a in g.groupby(['Compound','Concentration','Units']):
            if drug.startswith('CTRL') or drug=='alpha_estradiol':continue
            vehicle='CTRL_H2O' if drug in water else 'CTRL_DMSO'
            c=g[g.Compound==vehicle]
            common=sorted(set(a.experiment_id)&set(c.experiment_id))
            if not common:continue
            a=a[a.experiment_id.isin(common)]
            c=c[c.experiment_id.isin(common)]
            assert set(a.Lab)==set(c.Lab) and len(g.doi.unique())==1
            dose=f'{conc:g} {unit}' if conc<1000 or unit!='μM' else f'{conc/1000:g} mM'
            group=f'{dataset}/{strain}/{vehicle}/'+','.join(map(str,common))
            rows.append(dict(id=f'{drug}-{conc:g}-{strain}',species=species,strain=strain,
                         title=labels.get(drug,drug.replace('_',' ').capitalize()),dose=dose,
                         source=g.doi.iloc[0],labs=len(a.Lab.unique()),batches=len(common),
                         group=group,ctrl='Water' if drug in water else 'DMSO',pair=[survival(c),survival(a)]))
    assert len({r['id'] for r in rows})==len(rows)
    return rows

citp=verified(sys.argv[1],'d4c7582aaa31bf4e1a0f2444594c2f094432af74d99038dea9a9716216617103')
diet=verified(sys.argv[2],'30dc3846a5dc1426b72aeb623c0fe562621839713456142824aee08bc8d8e905')
out=dict(snell=snell(),cr=dietary(diet),worms=worms(citp))
print(len(out['worms']), 'worm runs')
print([(r['id'], r['labs'],[s['m'] for s in r['pair']]) for r in out['worms'] if r['id'].startswith(('acarbose','rapamycin','thioflavin','metformin-50000'))][:25])
Path(__file__).with_name('comparisons.js').write_text('const comparisons='+json.dumps(out,separators=(',',':'))+'\n')
