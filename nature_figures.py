"""Optional rebuild of nature-curves.json with PyMuPDF and the publisher PDFs.

Run python3 nature_figures.py DIRECTORY containing trf.pdf (s43587-026-01129-8)
and tram.pdf (s43587-025-00876-4).
The published steps give approximate day and percent readings.
"""
import json
import sys
from pathlib import Path
import fitz

curves={}
# Axis scale measured in PDF points/day from the labelled ticks on each panel.
for file,page,scales in [('trf',7,[0.1997,0.2005]),('tram',3,[0.10205,0.1098])]:
    with fitz.open(Path(sys.argv[1])/(file+'.pdf')) as doc:
        for drawing in doc[page].get_drawings():
            # The plotted staircases are single paths on these pages.
            if not 100<len(drawing['items'])<200:continue
            rect=drawing['rect']
            panel=int(rect.x0>300)
            red,green,_=drawing['color']
            if file=='trf':
                group='AL' if 0.6<red<0.8 else '12' if red>0.9 else '8'
            else:
                group='combo' if red>0.9 else 'rapa' if red>0.5 else 'tram' if green else 'chow'
            name=group+'fm'[panel]
            assert name not in curves
            points={0:100}
            for kind,start,end in drawing['items']:
                if end.y>start.y+0.02:
                    day=round((end.x-rect.x0)/scales[panel])
                    points[day]=round((rect.y1-end.y)*100/rect.height,2)
            assert len(points)>45 and list(points.values())[-1]==0
            curves[name]=list(points.items())
assert len(curves)==14
Path('nature-curves.json').write_text('{\n'+',\n'.join('  "'+k+'":'+json.dumps(v,separators=(',',':')) for k,v in curves.items())+'\n}\n')
