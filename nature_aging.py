"""Nature Aging comparisons. Read source workbooks and two published vector figures."""
import csv
import hashlib
import json
from datetime import date
from statistics import mean
from urllib.request import urlretrieve
from pathlib import Path
import openpyxl

ROOT='https://www.nature.com/articles/s43587-'
ARTICLES={'349':'022-00349-y','467':'023-00467-1','524':'023-00524-9','612':'024-00612-4',
          '663':'024-00663-7','802':'024-00802-0','1129':'026-01129-8','1169':'026-01169-0',
          '1234':'026-01234-8','1253':'026-01253-5'}
SHA={
    '26_1169-6.xlsx':'2a5bebd1ecff632dc612d395bd52a6397b38b8fa1ee072bd881f75d684cd432f',
    '26_1169-13.xlsx':'e2776ef4e82ac5b55964fa7c063cd14d3ecd09711a0b00f8d2e74037d7bdf4f7',
    '26_1253-16.xlsx':'b003373ba4fa62b94cb5d6247f635320c7977c67639c42260a3812571c4a0f23',
    '26_1234-12.xlsx':'5516fbdc16d4df4b6b18290c30da549ceeeaa6b4e40c1cf12c167c3713125ecc',
    '24_802-10.xlsx':'783011688aeb7cf5a270f3fba0ccd2fd71835cc18f4236bc497484f32ca769d8',
    '24_663-8.xlsx':'40f9504fb13cd2229a21ec6b17f134319a34e5fb9153e31dbe9225d9014a97b7',
    '24_612-4.xlsx':'f7465b8be97e0b0ca60ffdb06098f4d0f40ee18e67dd115cb6380ac7961849eb',
    '23_524-6.xlsx':'19a4ee54e74ef240caeb061ba07438901cc4efa6569baa2b184eddfd0a23bc0c',
    '23_467-6.xlsx':'8a8af10783ff759733e25f6f8a6718a9b2043242e57bba2e1e4f88660424e38d',
    'bodyweights.csv':'d234b52ab09cf1fc34bb1f897cac0ecd726762875a5d3606ca8d502af31c7793',
    'mouse_data.csv':'a8189a544d928d8e080210c90f5839c33b8965c7749dac3d27e50f34254e2fb7',
    '26_1129-5.xlsx':'88ba50fbb7a2f4dae4d33c6bfb36d082f299ad8220c87a9e3797f93d47559611',
    '22_349-2.xlsx':'e057396d94c588b1f10ccecf23fc7367d35e8a7a5699a498313e78a145472903',
}

def load_studies(cache,add,estimate,trace):
    def source(name,url):
        path=cache/name
        if not path.exists():
            urlretrieve(url,path)
        with path.open('rb') as f:
            digest=hashlib.sha256()
            for chunk in iter(lambda:f.read(1048576),b''):
                digest.update(chunk)
        if digest.hexdigest()!=SHA[name]:
            raise ValueError(f'Check updated publisher data in {path}')
        return path

    def book(name):
        year,num=name.split('.')[0].split('_')
        article,index=num.split('-')
        url=('https://static-content.springer.com/esm/art%3A10.1038%2Fs43587-'+ARTICLES[article]+
             f'/MediaObjects/43587_20{year}_{article}_MOESM{index}_ESM.xlsx')
        return openpyxl.load_workbook(source(name,url),read_only=True,data_only=True).worksheets

    def study(key,title,author,article,fig,info,variant,start,arms,control,context,**extra):
        search='Nature Aging '+extra.pop('search','')
        add(key,title,author+' et al.',info,variant,ROOT+article+'#Fig'+fig,start,arms,control,context,
            search=search,**extra)

    def pair(rows,day=0,cols=(1,2),scale=1):
        # Some status columns contain a text comment next to a censored control.
        # Accept exactly one event indicator per animal, including zeroes.
        data=[[],[]]
        for row in rows:
            if not isinstance(row[day],(int,float)):continue
            values=[(j,row[c]) for j,c in enumerate(cols) if row[c] in (0,1)]
            assert len(values)==1,row
            j,event=values[0]
            data[j].append((round(row[day]*scale),event))
        return [estimate(events) for events in data]

    def medians(arms,values):
        for a,m in zip(arms,values,strict=True):
            a.update(m=m,reported=True)
        return arms

    # Calubag Fig. 6j,k. Both cohorts contribute risk time. Scheduled tissue
    # collection is censored. The published medians are in the table in 6i.
    weights=book('26_1169-6.xlsx')
    valine=book('26_1169-13.xlsx')
    arms={}
    mass={}
    for sex,j,reported in [('m',0,[777,959]),('f',1,[842,850])]:
        records=list(valine[8+j].values)[2:]
        arms[sex]=medians(pair(records,8,(3,4)),reported)
        assert [a['n'] for a in arms[sex]]==[37,37]
        series=list(weights[j].values)[2:]
        mass[sex]=[[] for _ in range(2)]
        for row in series:
            if not row[0] or row[0]>30:continue
            for i,start in enumerate([1,38]):
                values=[v for v in row[start:start+37] if isinstance(v,(int,float)) and v>0]
                if values:mass[sex][i].append([row[0],round(mean(values),2)])
    study('valine','Valine restriction','Calubag','026-01169-0','6','2026 · C57BL/6J · 4 wk','67% less valine',
          [28,'4 wk'],arms,'Control diet','Mice ate freely. The diet reduced valine by 67%. The authors flagged relatively short survival in male controls. Scheduled tissue collections count as censored.',
          mass=mass,massUnit='dietMonths',massNote='Fig. 1b,c · Means of available measurements by month on diet. Diet began at four weeks, so six-month weight already reflects treatment.',
          studyNote='Fig. 6 · Median lifespan rose 23.4% in males. The female difference was not statistically significant.',search='BCAA amino acid metabolism Val-R')

    # Fig. 1m, Fig. 8b and Supplementary Table 9. Use the published convention
    # for the median of two middle observations in complete even-sized groups.
    vs=pair(list(book('26_1253-16.xlsx')[0].values)[67:],2,(3,4))
    study('vanadyl','Vanadyl sulfate','Wu','026-01253-5','1','2026 · C57BL/6J · 70 wk','3 months',
          [490,'70 wk'],{'m':medians(vs,[886.5,952])},'Vehicle','Free feeding. The lifespan cohort received vanadyl sulfate in drinking water for three months. The female cohort was assessed for other outcomes.',
          studyNote='Fig. 1m · Male mice only. The authors report a senolytic effect in separate assays.',search='senescence senolytic VS VOSO4')
    gb=pair(list(book('24_802-10.xlsx')[0].values)[2:72])
    study('ginkgolide','Ginkgolide B','Lee','024-00802-0','8','2025 · Female mice · 20 mo','Oral',
          [609,'20 mo'],{'f':gb},'Vehicle','Fig. 8b · Continuous oral treatment. Feeding status unverified. The 30% figure in the paper refers to remaining survival after treatment began.',
          studyNote='Age from birth · The median rose from 834 to 905 days (+8.5%).',search='GB')
    sr=list(book('26_1234-12.xlsx')[0].values)[3:]
    srpair=[estimate([(r[2],1) for r in sr if r[1]==label and isinstance(r[2],int)]) for label in ['GFP','SRSF1']]
    assert [a['n'] for a in srpair]==[9,10]
    study('srsf1','SRSF1 induction','Plesa','026-01234-8','6','2026 · C57BL/6J · 86.6 wk','Induction',
          [606,'86.6 wk'],{'f':medians(srpair,[778,886])},'GFP','Supplementary Table 9 gives endpoint ages and time since induction. These imply a start at about day 606. Feeding status unverified.',
          studyNote='Small female cohort · 9 controls and 10 treated mice. This study tested a splicing factor.',search='transcriptomic reprogramming RNA splicing')
    hk=pair(list(book('24_663-8.xlsx')[0].values)[1:],1,(2,3),30.4375)
    study('sage','Salvia haenkei extract','Zumerle','024-00663-7','1','2024 · C57BL/6 · 20 mo','HK',
          [609,'20 mo'],{'p':hk},'Untreated','Both groups ate the same chow freely. The study tested a polyphenol mixture in drinking water. The contribution of luteolin alone to lifespan is unknown.',
          studyNote='Fig. 1c · Both sexes pooled. Ages recorded in months were converted to days.',search='HK senescence luteolin CDK6 senomorphic')
    ev=pair(list(book('24_612-4.xlsx')[0].values)[1:18])
    study('young-sev','Young plasma vesicles','Chen','024-00612-4','1','2024 · C57BL/6J · 20 mo','Weekly',
          [609,'20 mo'],{'m':medians(ev,[950,1065])},'PBS','Males ate freely. Small extracellular vesicles came from two-month-old donors. The source workbook gives 950 and 1,065 days. The text reports 30.6 and 34.4 months.',
          studyNote='Fig. 1a · Small male cohort. Medians follow the workbook, which differs slightly from the article text.',search='young blood plasma sEV extracellular vesicles mitochondria')
    pi=book('22_349-2.xlsx')
    study('alpelisib','Alpelisib','Hedges','022-00349-y','1','2023 · C57BL/6 · 300 ppm · 12 mo','PI3K inhibitor',
          [365,'12 mo'],{s:pair(list(pi[i].values)[1:]) for i,s in enumerate('mf')},'Vehicle',
          'Dietary PI3K p110α inhibition. Feeding status unverified. Panels 1a and 1b together match every recorded outcome in the pooled sheet.',
          studyNote='Fig. 1 · The female treatment column contains 84 records although its heading says 83. All recorded ages are included.',search='PI3K insulin IGF1 PIK3CA')

    # Vector survival steps from the two published PDFs, never inferred deaths.
    coords=json.loads(Path(__file__).with_name('nature-curves.json').read_text())
    def table(name,number):
        path=source(name,'https://ndownloader.figshare.com/files/'+str(number))
        with path.open(encoding='utf-8-sig') as f:
            return list(csv.DictReader(f))

    # Iiams Fig. 5a. Figshare lacks the flags for the 35 published exclusions.
    # Use only the assignment / date columns for the weight chart.
    groups={r['MouseID']:(r['Sex'].lower(),r['Feeding'],r['DOB']) for r in table('mouse_data.csv',63305308)}
    body=table('bodyweights.csv',63305272)
    def profile(sex,feeding):
        rows=[row for row in body if row['MouseID'] in groups and groups[row['MouseID']][:2]==(sex,feeding)]
        births={groups[r['MouseID']][2] for r in rows}
        assert len(births)==1
        dob=date.fromisoformat(births.pop())
        points=[]
        for day in list(rows[0])[1:]:
            vals=[float(r[day]) for r in rows if r[day] and r[day]!='NA' and float(r[day])>0]
            if len(vals)>=5:points.append([(date.fromisoformat(day)-dob).days,round(mean(vals),2)])
        return points
    reported=list(book('26_1129-5.xlsx')[0].values)[4:10]
    def feeding_arm(sex,window):
        row=reported[(0 if sex=='m' else 3)+['AL','12','8'].index(window)]
        n=int(row[0].split('N=')[1].split(')')[0])
        m=float(str(row[2]).split()[0])
        return medians([trace(n,coords[window+sex])],[int(m) if m.is_integer() else m])[0]
    for hours in ['8','12']:
        study('trf'+hours,'Time-restricted feeding','Iiams','026-01129-8','5','2026 · C57BL/6J · '+hours+' h · 4 mo',hours+' h nightly',
              [122,'4 mo'],{s:[feeding_arm(s,w) for w in ['AL',hours]] for s in 'mf'},'Ad libitum',
              'The feeding window was at night. Mice on the 8-hour schedule also ate less, so calorie intake and timing both changed. The two schedules share freely fed controls within sex.',
              reference='iiams',mass={s:[profile(s,w) for w in ['adlib','tr'+hours]] for s in 'mf'},massUnit='recordDays',
              massNote='Means from available Figshare weights (at least five observations). The file lacks survival exclusion flags, so the weight and survival samples can differ.',
              studyNote='Fig. 5a · Only the 8-hour schedule in males significantly extended survival. Medians follow Supplementary Table 2.',
              search='TRF food feeding fasting circadian calorie restriction ad libitum')

    for key,label,variant,nt,change in [
        ('combo','Trametinib + rapamycin','1.44 + 42 ppm',120,'27.4% in males and 34.9% in females'),
        ('tram','Trametinib','1.44 ppm',121,'10.2% in males and 7.2% in females'),
        ('rapa','Rapamycin','42 ppm',120,'16.6% in males and 17.4% in females')]:
        arms={s:[trace(n,coords['chow'+s]),trace(t,coords[key+s])] for s,n,t in [('m',121,nt),('f',100,98)]}
        study('gk-'+key,label,'Gkioni','025-00876-4','2','2025 · C3B6F1 · '+variant+' · 6 mo',variant,[183,'6 mo'],arms,
              'Control chow','All three treatments share freely fed controls within sex. Trametinib was continuous and rapamycin was given on alternate weeks. The curves include animals censored at tissue collection.',
              studyNote=label+' · The authors reported median gains of '+change+'. Chart estimates use Fig. 2b,c.',
              reference='gkioni',search='MEK MAP2K Ras mTOR alternate weeks')

    mic_book=book('23_524-6.xlsx')
    mic=pair(list(mic_book[0].values)[1:])
    study('mic-n2','MIC','Chamoli','023-00524-9','4','2023 · N2 · 20 °C','N2 · 20 °C',[1,'Day 1'],{'w':mic},
          'DMSO','Fig. 4a · The mitophagy-inducing compound was tested in wild-type worms. DAF-12 dependence was investigated in separate experiments.',
          kind='Drug',strainSet=True,group='mic-n2',search='mitophagy DAF-12 FXR')
    for j,strain in [(1,'daf-12'),(2,'hlh-30')]:
        study('mic-'+strain,'MIC','Chamoli','023-00524-9','4','2023 · '+strain+' knockout',strain+' knockout',
              [1,'Day 1'],{'w':pair(list(mic_book[j].values)[1:])},'DMSO · '+strain,
              'Fig. 4b,c · MIC showed no significant survival benefit in either knockout. Each comparison uses its own strain-matched vehicle.',
              kind='Drug',strainSet=True,group='mic-n2',search='mitophagy DAF-12 FXR HLH-30')
    # The three source tabs repeat the same counts. Never triple the sample.
    tabs=[list(s.values) for s in book('23_467-6.xlsx')[:3]]
    assert tabs[0]==tabs[1]==tabs[2]
    for strain in ['N2','xbp-1']:
        def odor(suffix):
            return estimate([(d,event) for d,deaths,censored,label,*_ in tabs[0][1:] if label==strain+suffix
                             for event in [1]*deaths+[0]*censored])
        study('odor-'+strain.lower(),'1-Undecene','De-Souza','023-00467-1','4','2023 · '+strain+' · 24 h',strain,
              [1,'Day 1'],{'w':[odor(' untreated'),odor(' + undecene')]},'Unexposed '+strain,
              'Fig. 4a,b · A day of odor exposure in adult worms. Three workbook tabs have identical counts and are counted once.',
              kind='Drug',strainSet=True,group='odor',search='olfactory XBP-1 unfolded protein response TGF beta')
