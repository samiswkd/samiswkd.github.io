"""python3 index.py example   |   python3 index.py my_panel"""
from pathlib import Path
import csv,sys,datetime as dt
from collections import defaultdict

def read(f):
    with f.open(encoding="utf-8-sig",newline="") as h:
        return list(csv.DictReader(h))

def write(f,rows):
    with f.open("w",encoding="utf-8-sig",newline="") as h:
        w=csv.DictWriter(h,fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)

def quarter(month):
    return month[:4]+"Q"+str((int(month[5:])-1)//3+1)

def measure(events,days):
    strict=[e for e in events if e["status"]=="core"]
    broad=[e for e in events if e["status"] in ("core","signal")]
    m=[e for e in strict if e["domain"]=="money"]
    dates=lambda seq:{e["public_date"] for e in seq}
    ease=dates(e for e in m if e["direction"]=="ease")
    tight=dates(e for e in m if e["direction"]=="tighten")
    inst=dates(e for e in strict if e["domain"]!="money")
    return dict(core_events=len(strict),core_days=len(dates(strict)),
        money_days=len(dates(m)),institution_days=len(inst),
        ease_days=len(ease),tighten_days=len(tight),net_ease_days=len(ease)-len(tight),
        broad_days=len(dates(broad)),any_pressure=int(bool(strict)),
        binder_proxy=max([int(e["binder_like"]) for e in strict]+[0]),
        days_pct=round(100*len(dates(strict))/days,4))

def run(root):
    import calendar
    complete={}
    bymonth=defaultdict(list)
    for row in read(root/"coverage.csv"):
        month=row["month"]
        if dt.date.fromisoformat(month+"-01").isoformat()[:7]!=month or month in complete or row["complete"] not in ("0","1"):
            raise ValueError(row)
        complete[month]=row["complete"]=="1"
    if not complete:
        raise ValueError("No coverage months")
    seen=set()
    for e in read(root/"events.csv"):
        date=dt.date.fromisoformat(e["public_date"])
        month=date.isoformat()[:7]
        if not e["event_id"] or e["event_id"] in seen or not e["source_url"] or month not in complete:
            raise ValueError(e)
        seen.add(e["event_id"])
        if e["domain"] not in ("money","personnel","budget","location","mandate","other") or e["direction"] not in ("ease","tighten","neutral","unclear","na"):
            raise ValueError(e)
        if (e["domain"]=="money") == (e["direction"]=="na"):
            raise ValueError(e)
        if e["status"] not in ("core","signal","pending","exclude","response"):
            raise ValueError(e)
        if e["status"]=="core" and (e["binder_like"] not in ("1","2") or not e["actor"]):
            raise ValueError(e)
        if e["status"]!="core" and e["binder_like"]:
            raise ValueError(e)
        if e["status"]=="pending" and complete[month]:
            raise ValueError("Resolve candidate before closing month: "+month)
        bymonth[month].append(e)
    for level in ("monthly","quarterly"):
        groups=defaultdict(list)
        for m in sorted(complete):
            groups[m if level=="monthly" else quarter(m)].append(m)
        result=[]
        for key,months in sorted(groups.items()):
            ok=all(complete[m] for m in months) and len(months)==(1 if level=="monthly" else 3)
            days=sum(calendar.monthrange(int(m[:4]),int(m[5:]))[1] for m in months)
            events=[e for m in months for e in bymonth[m]]
            v=measure(events,days)
            row=dict(period=key,complete=int(ok),listed_rows=len(events),
                     observed_core_days=v["core_days"],observed_broad_days=v["broad_days"])
            row.update({k:x if ok else "" for k,x in v.items()})
            result.append(row)
        write(root/(level+".csv"),result)

if __name__=="__main__":
    run(Path(sys.argv[1]))
