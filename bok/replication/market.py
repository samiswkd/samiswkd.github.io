"""Daily ECOS event windows. Keep successful downloads for offline visits."""
import datetime as dt
import json
import sqlite3
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

DB = Path(__file__).with_name("markets.sqlite3")
SERIES = {"fx": ("731Y001", "0000001"), "yield": ("817Y002", "010200000")}
DAY = dt.timedelta(days=1)
KST = dt.timezone(dt.timedelta(hours=9))

def window(day):
    today = dt.datetime.now(KST).date()
    if not dt.date(1990, 1, 1) <= day <= today:
        raise ValueError("unsupported date")
    start, end = day - 7 * DAY, min(today, day + 7 * DAY)
    def series(key):
        table, item = SERIES[key]
        rows = {}
        unavailable = False
        with sqlite3.connect(DB, timeout=15) as db:
            db.execute("CREATE TABLE IF NOT EXISTS windows (url TEXT PRIMARY KEY, stamp REAL, payload TEXT)")
            lo = start
            while lo <= end:
                hi = min(lo + 9 * DAY, end)
                url = f"https://ecos.bok.or.kr/api/StatisticSearch/sample/json/kr/1/10/{table}/D/{lo:%Y%m%d}/{hi:%Y%m%d}/{item}"
                cached = db.execute("SELECT stamp,payload FROM windows WHERE url=?", (url,)).fetchone()
                values = json.loads(cached[1]) if cached else {}
                if not cached or time.time()-cached[0] > (3600 if hi >= today-3*DAY else 30*86400):
                    try:
                        with urllib.request.urlopen(url, timeout=6) as response:
                            payload = json.load(response)
                        if payload.get("RESULT", {}).get("CODE") == "INFO-200":
                            new = {}
                        else:
                            new = {dt.datetime.strptime(r["TIME"], "%Y%m%d").date().isoformat(): float(r["DATA_VALUE"])
                                   for r in payload["StatisticSearch"]["row"] if r.get("DATA_VALUE") is not None}
                        with db:
                            db.execute("INSERT OR REPLACE INTO windows VALUES(?,?,?)", (url,time.time(),json.dumps(new)))
                        values = new
                    except (OSError, ValueError, KeyError):
                        unavailable = True
                rows.update(values)
                lo = hi + DAY
        return key, {"values": sorted(rows.items()), "unavailable": unavailable}
    with ThreadPoolExecutor(max_workers=2) as pool:
        return dict(start=start.isoformat(), end=(day+7*DAY).isoformat(), series=dict(pool.map(series,SERIES)))

def fx_intraday(anchor):
    """Use the opening observation of each five-minute bar at its timestamp."""
    span = 7200
    start, end = anchor-span, anchor+span
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/KRW%3DX"
           f"?interval=5m&period1={start}&period2={end+1}")
    with sqlite3.connect(DB, timeout=15) as db:
        db.execute("CREATE TABLE IF NOT EXISTS fx_windows (anchor INTEGER PRIMARY KEY, stamp REAL, payload TEXT)")
        cached = db.execute("SELECT stamp,payload FROM fx_windows WHERE anchor=?", (anchor,)).fetchone()
        if cached and (cached[0] > end+900 or time.time()-cached[0] < 300):
            return json.loads(cached[1])
        try:
            req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=6) as response:
                chart = json.load(response)["chart"]["result"][0]
            values = sorted([t,v] for t,v in zip(chart.get("timestamp", []),chart["indicators"]["quote"][0].get("open") or [])
                            if v is not None and start <= t <= min(end,time.time()) and t % 300 == 0)
            if not values and cached:
                return json.loads(cached[1])
            db.execute("INSERT OR REPLACE INTO fx_windows VALUES(?,?,?)",(anchor,time.time(),json.dumps(values)))
            return values
        except (OSError, ValueError, TypeError, KeyError, IndexError):
            return json.loads(cached[1]) if cached else []

def kofia_fixings(day):
    """KOFIA listDay, in the order of the public table's morning/afternoon columns."""
    import math
    import xml.etree.ElementTree as ET
    today = dt.datetime.now(KST).date()
    if day < dt.date(2020, 1, 1) or day > today or day.weekday() >= 5:
        return []
    with sqlite3.connect(DB, timeout=12) as db:
        db.execute("CREATE TABLE IF NOT EXISTS kofia_3y (day TEXT PRIMARY KEY, fetched REAL, payload TEXT)")
        cached = db.execute("SELECT fetched,payload FROM kofia_3y WHERE day=?", (str(day),)).fetchone()
        saved = json.loads(cached[1]) if cached else []
        if cached and (time.time()-cached[0] < 600 or day < today and len(saved)==2):
            return saved
        query = (f"<message><proframeHeader><pfmAppName>BIS-KOFIABOND</pfmAppName>"
                 f"<pfmSvcName>BISLastAskPrcROPSrchSO</pfmSvcName><pfmFnName>listDay</pfmFnName>"
                 f"</proframeHeader><systemHeader/><BISComDspDatDTO><val1>{day:%Y%m%d}</val1>"
                 f"</BISComDspDatDTO></message>")
        req = urllib.request.Request("https://www.kofiabond.or.kr/proframeWeb/XMLSERVICES/",
            data=query.encode(), headers={"Content-Type":"application/xml; charset=UTF-8",
            "User-Agent":"Mozilla/5.0","Referer":"https://www.kofiabond.or.kr/"})
        try:
            with urllib.request.urlopen(req, timeout=7) as response:
                root = ET.parse(response)
            row = root.find(".//BISComDspDatDTO[val1='국고채권(3년)']")
            obs = dict(saved)
            for field,hour,minute in [('val3',11,30),('val4',16,0)]:
                raw = row.findtext(field) if row is not None else None
                if raw and raw.strip() not in ('','-'):
                    value = float(raw)
                    ts = int(dt.datetime.combine(day,dt.time(hour,minute),KST).timestamp())
                    if math.isfinite(value) and ts <= time.time():
                        obs[ts] = value
            rows = sorted(obs.items())
            db.execute("INSERT OR REPLACE INTO kofia_3y VALUES (?,?,?)",(str(day),time.time(),json.dumps(rows)))
            return rows
        except (ValueError, OSError, ET.ParseError):
            return saved

def bond_window(day, anchor):
    days = [day+i*DAY for i in range(-4,5)]
    with ThreadPoolExecutor(max_workers=3) as pool:
        points = sorted(tuple(point) for rows in pool.map(kofia_fixings, days) for point in rows)
    return [p for p in points if p[0]<anchor][-2:] + [p for p in points if p[0]>=anchor][:2]
