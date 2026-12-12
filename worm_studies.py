"""Build worm additions. Run with a cache path. Requires openpyxl.
The three figure traces are readings of the published lines, never event records.
"""
import hashlib,sys,json
from pathlib import Path
from urllib.request import urlretrieve
from collections import Counter
import openpyxl

cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
def source(name,url,sha):
    f=cache/name
    if not f.exists():urlretrieve(url,f)
    assert hashlib.sha256(f.read_bytes()).hexdigest()==sha
    return f

book=source('flim5.xlsx','https://static-content.springer.com/esm/art%3A10.1038%2Fs42003-024-07243-w/MediaObjects/42003_2024_7243_MOESM5_ESM.xlsx','28bcaf2be924828576b5786f9af150808d15ad5ba89063d6a2d9f6d016e22e9f')
s=openpyxl.load_workbook(book,data_only=True)
out=[]
def km(tab,col):
    rows=[(r[0],r[col]) for r in list(s[tab].values)[1:] if r[col]!=None]
    assert all(e in (0,1) for d,e in rows)
    counts=Counter(d for d,e in rows)
    deaths=Counter(d for d,e in rows if e)
    risk=len(rows); surv=1; p=[0,100000]
    for day in sorted(counts):
        surv*=1-deaths[day]/risk
        p.extend([day,round(surv*100000)])
        risk-=counts[day]
    m=next(d for d,v in zip(p[::2],p[1::2]) if v<=50000)
    return dict(n=len(rows),c=len(rows)-sum(deaths.values()),p=p,m=m)

def add(key,name,group,author,figure,link,ctrl,pair,genetic=True,**kw):
    out.append(dict(id=key,title=name,group=group,author=author,figure=figure,link=link,ctrl=ctrl,pair=pair,
        species='C. elegans',genetic=genetic,**kw))

for i,(key,title) in enumerate([('clk1','clk-1(qm30)'),('hx546','age-1(hx546)'),('nhr49','nhr-49(nr2041)'),('eat2','eat-2(ad1116)')]):
    tab='Fig 1D, 3B, 4B' if i==3 else 'Fig 4I-K'
    pair=[km(tab,1),km(tab,2 if i==3 else i+2)]
    assert [x['n'] for x in pair]==[100,102 if i==3 else 100]
    add(key,title,tab,'Morrow et al.','Fig. 4'+['J','K','I','B'][i],'https://www.nature.com/articles/s42003-024-07243-w#Fig4','Wild type N2',pair,library='flim')
# Coordinates in days and % survival. Time determined from the panel axes.
# Chen Figure 1A (first experiment in Table S1). Horizontal step endpoints.
source('gr1.jpg','https://ars.els-cdn.com/content/image/1-s2.0-S2211124713006852-gr1.jpg','fa86277f37ce4ce90b26b1a88773f845218712d4c19b007a277a197e67deefcb')
source('chen.xls','https://ars.els-cdn.com/content/image/1-s2.0-S2211124713006852-mmc2.xls','04eb9103efa4d153ec9846d8504e4a585614dafb6f41b7b9c0be21fa38b7b504')
def trace(pts,n=None,mean=None,reported=None):
    p=[0,100000]
    for d,v in pts:
        assert d>p[-2] and v*1000<=p[-1]
        p.extend([d,1000*v])
    m=next(d for d,v in pts if v<=50)
    assert p[-1]==0
    if mean:
        area=sum((b-a)*v/100000 for a,b,v in zip(p[::2],p[2::2],p[1::2]))
        print('Trace area',round(area,2),'mean',mean)
        assert abs(area-mean)<1.6
    return dict(n=n if n else '—',p=p,m=reported or m,approx=True,mean=mean,reported=bool(reported))
n2=trace([(8,96),(11,51),(14,20),(15,9),(17,0)],92,12.5)
rsks=trace([(8,99),(11,83),(13,52),(15,35),(17,20),(19,7),(21,2),(23,0)],108,15)
daf=trace([(11,99),(15,98),(18,93),(21,83),(24,72),(27,62),(30,56),(33,48),(36,39),(39,28),(42,19),(45,12),(48,6),(51,3),(54,1),(57,0)],94,33.6)
double=trace([(12,99),(18,98),(21,97),(24,95),(27,89),(30,88),(36,87),(39,86),(42,84),(48,84),(51,79),(54,77),(57,75),(60,73),(63,71),(66,66),(69,59),(72,52),(75,41),(78,35),(81,29),(84,23),(87,19),(90,15),(93,10),(96,4),(99,2),(102,1),(105,0)],118,69.3)
for k,label,arm in [('daf2','daf-2(e1370)',daf),('rsks1','rsks-1(ok1255)',rsks),('double','daf-2 + rsks-1',double)]:
    add(k,label,'Chen 1A','Chen et al.','Fig. 1A','https://pmc.ncbi.nlm.nih.gov/articles/PMC3904953/#F1','Wild type N2',[n2,arm])

# Shmookler Reis et al. Fig 1, redrawn from Ayyadevara et al. Do not infer n.
source('age.jpg','https://cdn.ncbi.nlm.nih.gov/pmc/blobs/56eb/2885961/1b947650c2ff/nihms119746f1.jpg','3eb97fd3bf779de34b9840ecc8e6c796dd3f6aa8c72b1946bbcef7a7b1a8e1c8')
wild=trace([(5,99),(7,95),(8,91),(9,81),(11,80),(13,73),(14,64),(15,57),(16,40),(19,14),(20,10),(23,4),(25,0)])
null=trace([(2,99),(23,97),(40,93),(58,90),(60,87),(102,86),(107,84),(109,80),(117,78),(119,73),(122,69),(124,66),(126,63),(132,60),(137,57),(143,54),(149,50),(155,46),(180,43),(183,42),(185,39),(187,33),(189,28),(191,22),(195,19),(200,18),(204,15),(208,10),(215,6),(261,0)])
add('mg44','age-1(mg44) · F₂','Age F2','Shmookler Reis et al.','Fig. 1','https://pmc.ncbi.nlm.nih.gov/articles/PMC2885961/#F1','Wild type N2DRM',[wild,null])

# McIntyre et al. Supplement, Fig S1A. Aggregate medians and counts from Table S1.
source('azt.pdf','https://ars.els-cdn.com/content/image/1-s2.0-S2211124722018290-mmc1.pdf','e90f6daea49309429101a5f467e83faf4bdccf4fe9cf8551136e34b6ccf868be')
vehicle=trace([(5,99),(7,97),(10,87),(12,72),(15,48),(17,42),(19,32),(21,25),(23,21),(25,15),(27,11),(30,8),(32,4),(35,2),(40,0)],810,reported=15)
azt=trace([(5,99),(8,98),(10,97),(12,93),(15,88),(17,84),(19,75),(21,67),(23,57),(25,47),(27,40),(29,33),(31,24),(33,17),(35,12),(37,9),(40,4),(43,2),(47,0)],810,reported=25)
add('azt','Zidovudine','AZT','McIntyre et al.','Fig. S1A','https://ars.els-cdn.com/content/image/1-s2.0-S2211124722018290-mmc1.pdf#page=3','DMSO 0.1%',[vehicle,azt],False,library='azt')
for row in out:print(row['id'],[a['m'] for a in row['pair']])
Path(__file__).with_name('worm-data.js').write_text('const wormStudies='+json.dumps(dict(rows=out),separators=(',',':'))+'\n')
