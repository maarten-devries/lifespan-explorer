# Lifespan Explorer

A Weights & Biases (W&B)–style explorer for comparing lifespan plots across interventions. The focus is the NIA Interventions Testing Program (ITP), with selected studies in mice, worms, fruit flies, dogs and rhesus macaques.

Select runs to overlay survival curves and compare each intervention with its own controls. The explorer runs locally in a browser. All plotted data are included, with no server, account or API key required.

![Mouse survival curves for acarbose plus rapamycin, with the intervention list sorted by female median lifespan gain](docs/explorer.png)

## Open the explorer

Download the [repository ZIP](https://github.com/maarten-devries/lifespan-explorer/archive/refs/heads/main.zip), extract it and open **index.html** in a modern browser. Keep the JavaScript and CSS files in the same folder.

To make a single offline file, run `python3 pack.py`. Open the resulting `Mouse lifespan.html` to access all five organisms. Following links to publications requires internet access.

## Compare runs

- **Mice** — choose an intervention, then select a start age and dose above the chart. Only tested combinations appear. If a dose is available at several ages, switching ages keeps it selected where possible. Use the checklist icon to overlay schedules within or across interventions. Toggle male and female curves together or in separate panels. Treatment starts are marked on the chart.
- **Worms** — choose a compound or mutant. Select a strain and dose, or use **All doses** to plot the available concentrations for that strain.
- **Effect size** — sort by change in median lifespan in days or percent. Each row ranks the displayed schedule against its own control. With multiple schedules selected, the row shows the most recently selected active schedule or the first remaining schedule. When both mouse sexes are displayed, the ranking selector chooses which sex to sort by.
- **Body weight** — use the six-month weight filter where available. Figure 3 compares pooled male outcomes for 14 single compounds. Non-ITP runs include feeding conditions and group weight plots where available.
- **Flies** — compare 32 Drosophila runs across nine interventions. Choose the experiment and genetic background above the plot. Links below the chart pair drug responses in wild type and insulin-like peptide mutants.
- **Dogs** — the Labrador feeding trial has a matched control. The Dog Aging Project supplies observational survival by sex and size. The separate body-condition chart shows modeled medians within 12 breeds.
- **Rhesus macaques** — choose the Wisconsin adult or NIA early or late cohort. The sidebar summarizes changes in median survival for each sex. Open the weight plots under the table for group means in kilograms.
- **Genes and metabolism** — expand the section below the chart to jump to genetic experiments and distinguish them from drug targets.

## Interpret the curves

The mouse picker groups 126 schedules into 83 interventions. The 93 ITP schedules appear under 62 interventions. Combination therapies have their own rows. The worm view contains 249 CITP comparisons and 25 additional comparisons, grouped in the picker by intervention and species.

Matching control labels indicate shared controls within a comparison. Different cohorts, sites, sexes, strains and start ages can have different baselines. The median is the first time survival reaches 50% or below, unless a study reports the median directly. Approximate readings from published figures are marked with ≈. The rankings are descriptive and do not account for uncertainty or differences between study designs.

Weight groups compare animals at similar relative weights within their study arms. They cannot establish how an individual animal would have fared on another treatment. ITP mice had free access to food. Body weight alone cannot establish whether an intervention would also work under restricted feeding.

Partial reprogramming includes the LAKI 4F progeria model and a separate doxycycline check in LAKI mice without the OSKM cassette. Survival and relative body weight are approximate readings from [Ocampo et al., Fig. 4B and 4A](https://pmc.ncbi.nlm.nih.gov/articles/PMC5679279/#F4). Tissue recovery and vision studies appear as context only.

Senescent cell clearance includes two BubR1 hypomorphic lines from [Baker et al., 2011, Supplementary Fig. 5d](https://pmc.ncbi.nlm.nih.gov/articles/PMC3468323/) and two normally aging cohorts from [Baker et al., 2016, Fig. 2b–c](https://pmc.ncbi.nlm.nih.gov/articles/PMC4845101/#F2). The 2011 start is recorded as weaning, with no exact day. The 2016 sex-specific medians come from the figure labels. The curves are approximate in both studies.

## Nature Aging

Search for **Nature Aging** within a species to find these studies. This is a selection from 2022–2026. The search covered lifespan, life span and longevity in Europe PMC titles and abstracts, supplemented by searches of the journal. Only comparisons with a usable survival series are plotted.

- [Iiams et al., Fig. 5](https://www.nature.com/articles/s43587-026-01129-8#Fig5) compares two nighttime feeding windows with freely fed mice. The curves follow the published figure and medians follow Supplementary Table 2. The [released weight records](https://doi.org/10.6084/m9.figshare.31894711) lack the exclusions used for the survival analysis. [Calubag et al., Fig. 6](https://www.nature.com/articles/s43587-026-01169-0#Fig6) includes censored animals and provides monthly weights in Fig. 1. Both weight charts average available measurements at each visit.
- [Gkioni et al., Fig. 2](https://www.nature.com/articles/s43587-025-00876-4#Fig2) compares trametinib, intermittent rapamycin and their combination against shared controls. Approximate traces are read from the vector figure. Published percent changes appear alongside the chart.
- Mouse workbooks also cover [alpelisib](https://www.nature.com/articles/s43587-022-00349-y#Fig1), [Salvia haenkei](https://www.nature.com/articles/s43587-024-00663-7#Fig1), [young plasma vesicles](https://www.nature.com/articles/s43587-024-00612-4#Fig1), [ginkgolide B](https://www.nature.com/articles/s43587-024-00802-0#Fig8), [SRSF1](https://www.nature.com/articles/s43587-026-01234-8#Fig6) and [vanadyl sulfate](https://www.nature.com/articles/s43587-026-01253-5#Fig1).
- Worm workbooks cover [MIC](https://www.nature.com/articles/s43587-023-00524-9#Fig4) and [1-undecene](https://www.nature.com/articles/s43587-023-00467-1#Fig4). The three 1-undecene tabs repeat the same counts. Each genotype is included once.
- [Wei et al., Fig. 1](https://www.nature.com/articles/s43587-024-00674-4#Fig1) supplies five-day survival counts in both sexes of flies. In the late-start cohort the median precedes the diet change, so median gain cannot describe the response to late treatment.

`studies.py` calls `nature_aging.py`, which checks downloaded source files against SHA-256 hashes. The two vector figure datasets are checked in. To refresh them with PyMuPDF, run `python3 nature_figures.py DIRECTORY` with the two papers named as described in that script. The fly build downloads the Wei et al. workbook automatically.

## Sources and rebuilding

The checked-in JavaScript data files contain derived curves and summary statistics. The original workbooks, animal-level source archives and journal figures are excluded. Study links and figure references are included in the explorer and preparation scripts.

| Script | Coverage and sources |
| --- | --- |
| `build.py` | [NIA Interventions Testing Program](https://www.nia.nih.gov/research/dab/interventions-testing-program-itp), [Bouvet and Partridge analysis](https://github.com/QuantCell/body-weight-geroprotector-efficacy/tree/97a655660de7aaf6a25e3f5e7e3802d20762fe19), [2022 endpoints](https://pmc.ncbi.nlm.nih.gov/articles/PMC13356140/) |
| `outside.py` | [Semaglutide](https://www.nature.com/articles/s41586-026-10940-7), [anti-IL-11](https://www.nature.com/articles/s41586-024-07701-9), [early swimming](https://www.nature.com/articles/s41467-025-61443-4), [dietary restriction](https://www.nature.com/articles/s41586-024-08026-3) |
| `comparisons.py` | [CITP Data Portal](https://citpaging.org/portal/info), [Snell dwarf mice](https://pmc.ncbi.nlm.nih.gov/articles/PMC34422/) and weight groups for caloric restriction |
| `worm_studies.py` | Additional worm mutants and drug experiments, with workbook references and coordinates for approximate figure traces |
| `studies.py` · Mice | [Diet switches](https://pmc.ncbi.nlm.nih.gov/articles/PMC6861129/) · [MCAT](https://doi.org/10.1126/science.1106653) · [CaAKG](https://pmc.ncbi.nlm.nih.gov/articles/PMC8508957/) · [AZD-8055 + celastrol, preprint](https://doi.org/10.64898/2026.11.30.770234) |
| `studies.py` · Worms | [mtON](https://www.nature.com/articles/s43587-022-00340-7) · [Dietary restriction and FCCP](https://pmc.ncbi.nlm.nih.gov/articles/PMC10400507/) · [Naltrexone](https://pmc.ncbi.nlm.nih.gov/articles/PMC11126937/) |

The new mouse and naltrexone curves use approximate figure readings. Published tabular medians take precedence where available. The dietary switch curves start with survivors at about 24 months. The AKG comparisons use age at death, including the time before dosing. The mtON and worm restriction curves use individual event records. The two supplementary AMPK contrasts use one combination arm and two comparators. The mtON Fig. 2B workbook gives 29 versus 20 days (+45%), while the supplementary table prints +40%. See [comparison-level sources](studies.csv).

The [CITP](https://citpaging.org/portal/info) is supported by the NIA Division of Aging Biology under grants U01 AG045844, U01 AG045864, U01 AG045829 and U24 AG056052. Cite the original studies and consult the source providers' terms when reusing data.

The following optional commands rebuild the data from public sources. Run them from the repository root in a Python 3 virtual environment. Downloads require network access. The scripts check source file hashes and may stop if providers replace an archive.

```sh
python3 -m pip install -r requirements.txt
python3 build.py
python3 outside.py
curl -fL https://citpaging.org/static/downloads/citp_all_lifespan.zip -o citp_all_lifespan.zip
python3 comparisons.py citp_all_lifespan.zip studies-cache/drido_bodyweights_survival.csv
python3 worm_studies.py worm-cache
python3 studies.py studies-cache
python3 pack.py
```

## Flies, dogs and rhesus macaques

Run `python3 animals.py DIRECTORY` with two public study files in that directory, then run `python3 pack.py`.

- [Castillo-Quan et al., Dataset S1](https://pmc-oa-opendata.s3.amazonaws.com/PMC6800352.1/pnas.1913212116.sd01.xlsx) — keep the name `pnas.1913212116.sd01.xlsx`. Kaplan–Meier estimates use the workbook’s recorded ages, deaths and censors, with deaths first at a tied visit. The starvation challenge is excluded. In Fig. 2A the trametinib and lithium + rapamycin columns have inconsistent alive counts at several visits, so those two arms are omitted from this sheet. Both treatments have usable runs in other sheets. Compare each run with its own vehicle or genetic control. [Paper and genetic tests](https://pmc.ncbi.nlm.nih.gov/articles/PMC6800352/).
- [Chiu et al., Dog Aging Project](https://github.com/dogagingproject/Dog-Aging-Project-Publication-Resources/tree/main/2026_chiu_factors_associated_with_longevity_in_companion_dog/data) — download `SurvivalData.csv`. Only aggregate curves are exported. The risk set includes dogs with first.age < event age ≤ last.age. Curves combine breed classes within sex and size and include right censoring. The all-size group overlaps the size-specific groups. Observations do not enter the intervention effect rankings.
- [Kealy et al.](https://pubmed.ncbi.nlm.nih.gov/11991408/) and [Lawler et al., Figs. 1 and 2a](https://doi.org/10.1017/S0007114507871686) — approximate Labrador survival steps and selected annual weights, with published medians. [Salt et al., Table 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC6335446/) supplies predicted median ages conditional on survival to 9.5 years in a separate population of 50,787 dogs.
- [Mattison et al.](https://doi.org/10.1038/ncomms14063) — approximate Fig. 1 survival steps and mean onset markers, Fig. 2a weight readings, Table 1 sample sizes and start ages, and Table 3 Kaplan–Meier medians. The plotted medians can differ slightly from crossings of the digitized curves. The NIA and Wisconsin studies differed in feeding, diet composition, enrollment ages and other features.

## Browser checks

The checks use Playwright with locally installed Google Chrome. They work with the checked-in data without downloading the original studies.

```sh
python3 -m pip install playwright
python3 pack.py
python3 check_runs.py
python3 check_animals.py
python3 check_doses.py
python3 check_studies.py
python3 check_feeding.py
python3 check.py 'Mouse lifespan.html'
python3 check_outside.py
```
