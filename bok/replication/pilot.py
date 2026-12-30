"""Reproduce the published pilot from the frozen event register and quote files."""
import csv
import json
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path
from statistics import median
from index import run as build_index

root = Path(__file__).resolve().parents[1]
data = root / 'data'
kst = timezone(timedelta(hours=9))


def local(ts):
    return datetime.fromtimestamp(ts, kst).strftime('%Y-%m-%d %H:%M') if ts else ''


def fx_change(points, anchor, minutes):
    # Use only complete bars from the floor of the left edge to the ceil of the right.
    left = (anchor-minutes*60)//300*300
    right = ((anchor+minutes*60+299)//300)*300
    if all(t in points for t in range(left,right+1,300)):
        return round(points[right]-points[left],3)
    return None


def analyze(event):
    timed = sorted((a for a in event['articles'] if a['t']),key=lambda a:a['t'])
    anchor = timed[0]['t']//1000 if timed else None
    row = dict(date=event['date'],event=event['label'],actor=event['actor'],
               report_kst=local(anchor),source=(timed or event['articles'])[0]['url'])
    source = json.loads((data/'windows'/f"{anchor or event['date']}.json").read_text())['series']
    fx, bond = source['fx'], source['yield']
    for minutes in [5,15,30]:
        row[f'fx_{minutes}m_krw'] = fx_change(dict(fx['values']),anchor,minutes) if anchor and fx.get('intraday') else None
    values = bond['values'] if anchor and bond.get('intraday') else []
    before = max((p for p in values if p[0]<anchor),default=None)
    after = min((p for p in values if p[0]>=anchor),default=None)
    row.update(bond_before_kst=local(before[0]) if before else '',bond_after_kst=local(after[0]) if after else '',
               bond_bp=round(100*(after[1]-before[1]),3) if before and after else None)
    return row


def read(name):
    with (data/name).open(encoding='utf-8-sig') as handle:
        return list(csv.DictReader(handle))


build_index(data)
rows = [analyze(e) for e in json.loads((data/'curated.json').read_text())]
with (data/'pilot.csv').open('w',newline='',encoding='utf-8-sig') as handle:
    writer=csv.DictWriter(handle,fieldnames=rows[0])
    writer.writeheader()
    writer.writerows(rows)
binder=[r for r in read('Binder_Korea.csv') if r['paper_sample']=='True']
summary=dict(events=len(rows),timed=sum(bool(r['report_kst']) for r in rows),
             binder_quarters=len(binder),binder_positive=[r['period'] for r in binder if float(r['PressureDummy'])==1],
             coding=dict(Counter(r['status'] for r in read('events.csv'))),
             complete_months=sum(r['complete']=='1' for r in read('monthly.csv')),windows={})
for key in ['fx_5m_krw','fx_15m_krw','fx_30m_krw','bond_bp']:
    observations=[r[key] for r in rows if r[key] is not None]
    summary['windows'][key]=dict(n=len(observations),median=round(median(observations),3) if observations else None)
(data/'pilot.json').write_text(json.dumps(dict(summary=summary,rows=rows),ensure_ascii=False,indent=2))
print(json.dumps(summary,ensure_ascii=False))
