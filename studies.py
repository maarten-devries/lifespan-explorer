"""Rebuild additional comparisons from publisher workbooks and figure readings.

Run with an optional directory for cached Excel downloads. Figure coordinates
below are approximate day / percent (or month / percent) pairs, never imputed
event records. Tables override graphical median readings when available.
"""
import csv
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path
from urllib.request import urlretrieve
import openpyxl

cache = Path(sys.argv[1] if len(sys.argv)>1 else 'studies-cache')
cache.mkdir(exist_ok=True, parents=True)
studies = []

def workbook(name, article, number, sha):
    prefix = article.split('-')[0][1:]
    year, index = article.split('-')[1:3]
    url = (f'https://static-content.springer.com/esm/art%3A10.{"1007" if prefix=="11357" else "1038"}%2F{article}/'
           f'MediaObjects/{prefix}_20{year[-2:]}_{int(index)}_MOESM{number}_ESM.xlsx')
    path = cache/name
    if not path.exists():
        urlretrieve(url,path)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == sha
    return openpyxl.load_workbook(path,data_only=True).worksheets

def km(sheets, col):
    outcomes = [(row[0],row[col]) for sheet in sheets for row in list(sheet.values)[1:] if row[col] is not None]
    assert all(e in (0,1) and isinstance(d,(int,float)) for d,e in outcomes)
    counts = Counter(outcomes)
    risk = len(outcomes)
    p = [0,100000]
    survival = 1
    for day in sorted({day for day,_ in outcomes}):
        survival *= 1-counts[day,1]/risk
        risk -= counts[day,1]+counts[day,0]
        p.extend([day, round(100000*survival)])
    median = next(day for day,y in zip(p[::2],p[1::2]) if y<=50000)
    return dict(n=len(outcomes), c=sum(1-e for d,e in outcomes), p=p, m=median)

def trace(n, coords, median=None, months=False):
    p = []
    for age, percent in coords:
        p.extend([round(age*30.4375) if months else age,round(percent*1000)])
    m = next(day for day,y in zip(p[::2],p[1::2]) if y<=50000)
    if median is not None:
        assert abs(median-m)<=3,(median,m)
    return dict(n=n, p=p, m=median or m, approx=True, reported=median is not None)

def add(key,title,author,info,variant,link,marker,arms,control,context,**kw):
    studies.append(dict(id=key,title=title,author=author,info=info,variant=variant,link=link,
                        marker=marker,arms={s:dict(full=p,control=control,q=[]) for s,p in arms.items()},
                        context=context,**kw))

# Berry, Peleg et al. Source data 2B, 2C and Supplementary Data 4 S6A/B.
# Fig. 2A has inconsistent denominators between the file and Table S1.
main=workbook('8.xlsx','s43587-022-00340-7',8,'a48163b56f8551d0f7d6ecaae17359fa9eda12444e9e424e13a21e2af0e3286b')
supp=workbook('6.xlsx','s43587-022-00340-7',6,'149fdd8e0ef34757dcd964e77aa7838849cddf1aeada430e13841be7a6dc3392')
for key,variant,panel,sheet,cc,tc,control,context in [
 ('mton','Standard light','2B',main[1],3,4,'Light only',
  'Both groups express the mitochondrial pump and receive light. Retinal enables activation. The workbook gives 20 versus 29 days (+45%). Supplementary Table 1 prints +40%.'),
 ('mton-low','Low light','S6A',supp[0],3,4,'Low light only',
  'Under weak light the survival difference was not significant. Counts include censored worms.'),
 ('mton-fccp','Add FCCP','2C',main[2],1,2,'Active mtON',
  'Both groups have active mtON. The comparison measures the effect of adding the mitochondrial uncoupler FCCP.'),
 ('mton-ampk','Add mtON to AMPK','S6B',supp[1],1,2,'Active AMPK',
  'Active AMPK plus mtON compared with active AMPK alone. The same experiment also includes mtON alone.'),
 ('mton-alone','Add AMPK to mtON','S6B',supp[1],3,2,'Active mtON',
  'This is the same combination cohort as the other S6B comparison, with mtON alone as reference. Neither comparison establishes synergy.')]:
    add(key,'mtON','Berry, Peleg et al.','2023 · Fig. '+panel+' · '+variant,variant,
        'https://www.nature.com/articles/s43587-022-00340-7',[1,'Day 1'],{'w':[km([sheet],cc),km([sheet],tc)]},
        control,context,kind='Optogenetics',group='mton',search='shahaf mitochondrial membrane potential light AMPK FCCP retinal')

# Berry et al., GeroScience. Each panel pools its three broods. Use the
# corresponding fed or WT reference at the same FCCP exposure in each pair.
diet=workbook('diet.xlsx','s11357-023-00766-w',2,'f5d8fd4af836f5e5364221e6304e19555f57da86a9bf2fb1b5758bfad4ffa1c4')
for idx,(panel,cols,control) in enumerate([('2B',[(1,2),(3,4)],'Fed N2'),('2C',[(3,1),(4,2)],'Wild type')]):
    sheets=diet[idx*3:idx*3+3]
    for j,(cc,tc) in enumerate(cols):
        option=('Food withdrawal' if not idx else 'eat-2')+(' + FCCP' if j else '')
        add('drworm'+str(idx)+str(j),'Dietary restriction','Berry et al.','Fig. '+panel+' · '+option,option,
            'https://pmc.ncbi.nlm.nih.gov/articles/PMC10400507/#Fig2',
            [2,'FCCP day 2'] if idx and j else [0,'Inherited'] if idx else [2,'Day 2'],
            {'w':[km(sheets,cc),km(sheets,tc)]},control+(' + FCCP' if j else ''),
            ('The eat-2 mutation reduces feeding from development.' if idx else 'Food was withdrawn on adult day 2.')+
            (' Both arms received FCCP from day 2.' if j else ' Neither arm received FCCP.')+' Three broods pooled.',
            kind='Diet',group='drworm',search='bacterial deprivation eat-2 uncoupling mitochondrial membrane potential')

# Li et al. iScience Fig. 1D/E, Table S1. Pooled low dose vs one
# representative high dose experiment. The water controls are different.
for key,dose,panel,ctrl,treated in [
 ('ntx-low','2.5 μM','1D',
  trace(880,[(0,100),(4,100),(6,99),(8,95),(10,88),(12,74),(14,62),(16,56),(17,50),(18,46),(20,36),(22,26),(24,23),(26,16),(28,10),(30,6),(32,5),(34,2),(36,1),(39,0)],17),
  trace(880,[(0,100),(4,100),(6,99),(8,96),(10,90),(12,82),(14,72),(16,65),(18,57),(20,49),(22,39),(24,35),(26,30),(28,21),(30,18),(32,13),(34,9),(36,6),(38,2),(41,0)],20)),
 ('ntx-high','50 μM','1E',
  trace(120,[(0,100),(3,100),(6,98),(8,96),(10,90),(12,79),(14,68),(15,58),(17,51),(20,29),(22,18),(24,14),(27,5),(32,2),(35,0)],20),
  trace(120,[(0,100),(3,100),(6,99),(8,97),(10,92),(12,80),(14,69),(15,61),(17,52),(20,28),(22,15),(24,10),(27,5),(32,2),(35,0)],20))]:
    add(key,'Naltrexone','Li et al.','N2 · Fig. '+panel+' · '+dose,dose,
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC11126937/',[0,'L4 stage'],{'w':[ctrl,treated]},'Water vehicle',
        'Figure traces with Table S1 medians. The 2.5 μM curve pools eight trials. The 50 μM curve shows one trial with its own controls.',
        kind='Drug',group='ntx',search='naltrexone NTX low dose SKN-1')

# Hahn et al. Fig. 1a,c. Survival conditional on reaching the switch.
# The switch varied by breeding cohort (721–746 d). Axis starts at day 700.
al=trace(157,[(730,100),(762,97),(785,92),(800,88),(815,82),(830,74),(845,66),(865,58),(880,51),(885,49),(905,43),(925,35),(945,29),(965,21),(980,16),(1000,12),(1035,10),(1060,7),(1090,5),(1145,4),(1200,1),(1265,0)])
aldr=trace(157,[(730,100),(760,98),(780,95),(795,88),(815,84),(835,77),(850,71),(875,65),(895,59),(915,54),(930,50),(945,46),(965,39),(990,34),(1020,30),(1055,25),(1080,22),(1115,16),(1150,12),(1190,8),(1220,6),(1250,2),(1335,0)])
dr=trace(190,[(730,100),(785,99),(825,97),(875,96),(910,94),(945,90),(990,86),(1020,82),(1050,76),(1080,68),(1100,62),(1130,55),(1150,50),(1180,43),(1210,37),(1250,33),(1290,29),(1320,24),(1360,19),(1390,15),(1420,10),(1450,6),(1480,0)])
dral=trace(194,[(730,100),(760,99),(795,96),(820,92),(850,86),(890,82),(925,79),(960,74),(990,69),(1020,62),(1050,55),(1070,50),(1090,46),(1120,40),(1150,34),(1180,28),(1200,23),(1220,17),(1250,11),(1290,6),(1330,4),(1375,0)])
for key,option,pair,control in [
 ('hahn-in','24 mo · Free → restricted',[al,aldr],'Always free-fed'),
 ('hahn-out','24 mo · Restricted → free',[dr,dral],'Restricted from 12 wk')]:
    add(key,'Diet switch','Oliver Hahn et al.','2019 · C3B6F1 · '+option,option,
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC6861129/#F1',[730,'24 mo'],{'f':pair},control,
        'Fig. 1c begins with survivors near the switch (721–746 days). Compare with mice on the same prior diet. Restriction provided 60% of free-fed intake. Starting weight did not predict lifespan. Among mice starting restriction, faster weight loss was associated with earlier death.',
        group='switch',search='nutritional memory dietary caloric restriction ad libitum ALDR DRAL switches')
# Mean body weights (g) read approximately from Hahn Fig. 1b. Keep age in days.
free=[[125,29],[200,36],[260,43],[330,46],[400,47],[500,51],[600,55],[700,56],[760,53],[820,52],[900,52],[990,47]]
restricted=[[125,29],[200,28],[260,29],[330,29],[400,29],[500,29],[600,31],[700,31],[760,30],[820,31],[900,32],[990,34]]
studies[-2]['mass']={'f':[free,free[:8]+[[735,54],[780,47],[820,42],[870,38],[940,36],[990,35]]]}
studies[-1]['mass']={'f':[restricted,restricted[:8]+[[735,33],[780,35],[820,40],[870,45],[940,47],[990,47]]]}
# Schriner et al., Science Fig. 3C. Graph uses months and pools sexes.
for line,ctrl,tg in [
 ('4033',trace(44,[(0,100),(15,99),(18,93),(19,90),(20,84),(21,77),(22,67),(23,62),(25,59),(25.8,48),(27,42),(28,27),(29,16),(30,11),(31,7),(32,5),(33,2),(34,0)],months=True),
  trace(20,[(0,100),(18,97),(21,90),(24,80),(27,75),(28,60),(29,55),(31,50),(32,40),(33,20),(35,10),(37,0)],months=True)),
 ('4403',trace(58,[(0,100),(2,99),(18,97),(20,92),(21,88),(22,83),(23,76),(24,72),(25,55),(26,50),(27,36),(28,32),(29,26),(30,22),(31,18),(33,15),(34,6),(35,3),(36.5,0)],months=True),
  trace(42,[(0,100),(17,98),(19,94),(20,90),(21,87),(24,83),(25,79),(28,76),(29,67),(30,57),(31,48),(32,40),(33,37),(34,31),(35,29),(36,20),(37,10),(38,7),(39,4),(40,0)],months=True))]:
    add('mcat'+line,'Mitochondrial catalase','Schriner et al.','2005 · MCAT · Line '+line,'Line '+line,
        'https://doi.org/10.1126/science.1106653',[0,'Inherited'],{'p':[ctrl,tg]},'WT littermates · '+line,
        'Fig. 3c pools sexes. Months converted at 30.4375 days per month. The authors report median gains of 21% (4033) and 17% (4403). Feeding and individual weights are unavailable for these curves.',
        group='mcat',search='overexpression mCAT genetic mutation')

# Asadi Shahmirzadi et al. Fig. 1A/B/D/E. Days, anchored to Table S1.
for cohort,female,male in [
 (1,[trace(24,[(540,100),(650,96),(676,92),(695,88),(714,83),(753,79),(775,75),(791,71),(805,66),(843,61),(846,56),(875,52),(876,48),(882,44),(906,39),(943,35),(978,30),(980,26),(997,22),(1004,18),(1012,13),(1015,9),(1017,4),(1019,0)],876),
     trace(20,[(540,100),(784,95),(819,90),(830,85),(834,80),(852,75),(877,75),(899,70),(926,59),(932,48),(943,42),(958,36),(975,30),(992,22),(1055,15),(1083,8),(1109,2),(1116,0)],932)],
    [trace(24,[(540,100),(762,96),(820,91),(821,87),(846,83),(870,78),(889,74),(920,69),(934,64),(945,59),(953,54),(955,49),(994,44),(999,35),(1008,30),(1011,25),(1054,20),(1062,15),(1068,10),(1094,5),(1109,0)],955),
     trace(22,[(540,100),(740,96),(866,91),(900,86),(906,82),(925,78),(952,74),(967,69),(974,64),(989,58),(994,53),(995,49),(1009,45),(1017,39),(1033,31),(1064,26),(1091,21),(1097,16),(1147,11),(1155,6),(1173,0)],995)]),
 (2,[trace(23,[(540,100),(600,94),(693,89),(710,85),(719,81),(734,77),(743,72),(748,67),(751,63),(755,60),(844,56),(846,51),(847,47),(854,43),(861,38),(909,30),(911,25),(926,21),(937,17),(940,9),(946,5),(948,0)],847),
     trace(23,[(540,100),(558,94),(671,89),(750,89),(768,84),(798,80),(813,75),(828,70),(861,66),(873,61),(875,42),(928,37),(937,32),(952,28),(956,23),(960,18),(962,12),(968,8),(973,4),(975,0)],875)],
    [trace(24,[(540,100),(615,96),(686,92),(738,88),(741,84),(745,79),(784,75),(791,71),(800,66),(803,62),(807,58),(810,54),(812,49),(822,45),(830,41),(876,37),(906,33),(938,29),(947,24),(958,20),(966,16),(975,12),(980,8),(984,4),(987,0)],812),
     trace(23,[(540,100),(700,96),(761,91),(777,86),(783,81),(788,76),(805,72),(830,68),(840,63),(844,59),(846,51),(847,46),(895,41),(913,37),(921,32),(933,28),(942,23),(951,19),(969,14),(987,9),(998,5),(1008,0)],847)])]:
    add('caakg'+str(cohort),'α-Ketoglutarate','Asadi Shahmirzadi et al.',f'2020 · C57BL/6 · CaAKG 2% · 18 mo · Cohort {cohort}',f'CaAKG · Cohort {cohort}',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC8508957/',[540,'18 mo'],{'f':female,'m':male},'Chow · Cohort '+str(cohort),
        'CaAKG began at 540 days. Table S1 reports median age at death and a separate percentage for remaining life. This chart uses age at death. Female food intake showed no significant difference in the sampled groups. Weight trajectories are group means (Fig. 1g,i).',
        group='akg',search='CaAKG calcium alpha ketoglutarate AKG 20000 ppm')
# Fig. 1g,i. The publication plots group averages, not cohort-specific trajectories.
studies[-2]['mass']=studies[-1]['mass']={
    'm':[[[540,44],[600,46],[660,45],[720,43],[780,40],[840,39],[900,37]],
         [[540,46],[600,47],[660,48],[720,48],[780,46],[840,41],[900,39]]],
    'f':[[[540,35],[600,38],[660,40],[720,39],[780,40],[840,34],[900,30]],
         [[540,32],[600,38],[660,40],[720,37],[780,35],[840,34],[900,29]]]}
# Mitchell et al., Fig. 2B & Table 1. Control curves include deaths before 6 mo.
add('azdcel','AZD-8055 + celastrol','Mitchell et al. · Preprint','2026 · UM-HET3 · 20 + 8 ppm · 6 mo','20 + 8 ppm',
    'https://www.biorxiv.org/content/10.64898/2026.11.30.770234v1',[183,'6 mo'],{
    'f':[trace(112,[(0,100),(390,99),(460,98),(490,94),(530,91),(560,88),(580,85),(630,82),(676,78),(690,73),(720,70),(742,65),(758,60),(772,56),(801,52),(813,49),(830,44),(856,40),(882,34),(902,26),(925,24),(946,18),(970,15),(989,9),(1094,7),(1110,4),(1160,2),(1235,0)],813),
         trace(56,[(0,100),(390,99),(450,98),(512,95),(567,92),(605,87),(635,84),(689,80),(734,77),(780,74),(800,72),(815,68),(829,63),(855,59),(882,53),(900,50),(926,46),(947,41),(970,35),(1002,31),(1012,27),(1040,23),(1065,17),(1092,11),(1118,9),(1160,6),(1210,2),(1250,0)],900)],
    'm':[trace(129,[(0,100),(46,99),(305,98),(380,96),(460,90),(515,88),(575,84),(606,78),(630,72),(675,70),(705,66),(735,60),(780,59),(824,57),(850,53),(872,50),(893,45),(907,37),(940,30),(961,25),(1000,21),(1030,18),(1070,13),(1110,10),(1160,5),(1250,1),(1310,0)],872),
         trace(63,[(0,100),(235,99),(360,97),(440,93),(500,89),(554,84),(610,82),(728,80),(766,75),(780,70),(800,65),(810,60),(820,55),(829,50),(850,44),(877,40),(911,33),(943,28),(980,23),(1050,16),(1110,12),(1161,9),(1220,5),(1280,0)],829)]},
    'Chow','Free feeding. Female controls lived 813 days versus 883 historically at this site. The unadjusted female log-rank p changed from 0.019 to 0.058 when the tissue-collection cohort was excluded. The plotted medians use Table 1. No linked weights.',
    group='azdcel',search='preprint AZD8055 Mitchell')

for r in studies:
    for arm in r['arms'].values():
        for a in arm['full']:
            xs=a['p'][::2]; ys=a['p'][1::2]
            assert xs==sorted(set(xs)) and ys==sorted(ys,reverse=True) and ys[0]==100000 and ys[-1]>=0,r['id']
Path('studies-data.js').write_text('const additionalStudies='+json.dumps(studies,separators=(',',':'))+';\n')
with open('studies.csv','w',newline='') as f:
    out=csv.writer(f)
    out.writerow(['id','species','intervention','comparison','sex','arm','n','median_days','curve_source','median_source','study'])
    for r in studies:
        for sex,arm in r['arms'].items():
            for i,a in enumerate(arm['full']):
                src='figure estimate' if a.get('approx') else 'individual outcomes'
                out.writerow([r['id'],'C. elegans' if sex=='w' else 'mouse',r['title'],r['variant'],dict(w='',m='male',f='female',p='pooled')[sex],
                              'intervention' if i else arm['control'],a['n'],a['m'],src,'published table' if a.get('reported') else src,r['link']])
