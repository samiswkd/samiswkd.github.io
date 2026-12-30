from pathlib import Path
import json,sys,shutil,sqlite3
from concurrent.futures import ThreadPoolExecutor
import market
b=Path(__file__).resolve().parents[1]/'data'
(b/'windows').mkdir(exist_ok=True)
jobs={}
for key in ['curated','groups','archive']:
 for g in json.loads((b/f'{key}.json').read_text()):
  ts=min((a['t']//1000 for a in g['articles'] if a['t']),default=None)
  day=market.dt.datetime.fromtimestamp(ts,market.KST).date() if ts else market.dt.date.fromisoformat(g['date'])
  jobs[ts or str(day)]=(ts,day)
def collect(job):
 ts,day=job
 data=market.window(day)
 if ts:
  fx=market.fx_intraday(ts); bond=market.bond_window(day,ts)
  if len(fx)>=2:data['series']['fx']=dict(intraday=True,values=fx)
  if bond:data['series']['yield']=dict(intraday=True,values=bond)
 (b/'windows'/f'{ts or day}.json').write_text(json.dumps(data))
with ThreadPoolExecutor(max_workers=3) as pool: list(pool.map(collect,jobs.values()))
print('windows',len(jobs))
