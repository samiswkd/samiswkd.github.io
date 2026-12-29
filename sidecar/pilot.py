"""Run from the directory containing events.csv and calendar.csv. No network."""
import pandas as pd, numpy as np
from itertools import combinations
d=pd.read_csv('events.csv')
cal=pd.read_csv('calendar.csv').date.tolist()
d['session']=d.date.map(cal.index)
d['early']=d.kst<'09:11'
d['month']=d.date.str[5:7]
assert (d.F20==d.session.map(lambda i: d.session.between(i-20,i-1).sum())).all()
def resid(x,y):
 return y-x@np.linalg.lstsq(x,y,rcond=None)[0]
def summarize(a,key='open_CF20'):
 y=a[key].to_numpy()
 x=pd.get_dummies(a.F20,dtype=float).to_numpy()
 r=resid(x,y)
 z=np.column_stack([x,a.prior_vol20,a.early,a.futures_pct.abs(),a.side=='Buy',a.cb_day,pd.get_dummies(a.month,dtype=float)]).astype(float)
 rc=resid(z,y)
 print(len(a),key,'corr F',round(a.F20.corr(a[key]),3),'within SD',round(r.std(),3),'adjusted SD',round(rc.std(),3),'within variance %',round(100*r.var()/y.var(),2),'df',len(a)-np.linalg.matrix_rank(z))
for a in [d,d[d.early],d[d.cb_day==0],d[d.open_direction_ok==1]]:
 summarize(a)
summarize(d,'close_CF20')
summarize(d,'open_excess20')
for p in ['open','close']:
 print(p,'direction mismatches',sum(d[p+'_direction_ok']==0))
print('C open/close corr',d.open_C.corr(d.close_C))
print('within F corr',*([]+[d.groupby('F20')[['open_CF20','close_CF20']].transform(lambda x:x-x.mean()).corr().iloc[0,1]]))
print('matched pair tests, descriptive only')
pairs=[]
for i,j in combinations(d.itertuples(),2):
 if i.F20!=j.F20 or not i.F20: continue
 pairs.append(dict(a=i.date,b=j.date,F20=i.F20,gap=j.session-i.session,same_side=i.side==j.side,same_time=i.early==j.early,vol_gap=abs(i.prior_vol20-j.prior_vol20),delta=abs(i.open_CF20-j.open_CF20),clean=not(i.cb_day or j.cb_day)))
p=pd.DataFrame(pairs)
for a in [p,p[p.gap>=20],p[(p.gap>=20)&p.same_side],p[(p.gap>=20)&p.same_side&p.same_time],p[(p.gap>=20)&p.same_side&p.same_time&(p.vol_gap<=1)&p.clean]]:
 print(len(a),len(set(a.a)|set(a.b)),[sum(a.delta>=x) for x in [.25,.5,1]])
 print(a.nlargest(1,'delta').to_string(index=False))
print(d.groupby('F20').open_CF20.agg(['size','min','max','std']).round(3))
print(d.groupby(['side','early']).size())
inconsistent=set(d.loc[d.open_direction_ok==0,'session'])
d['history_ok']=d.session.map(lambda i:not inconsistent.intersection(range(i-20,i)))
d['strict_ok']=d.history_ok & (d.open_direction_ok==1)
summarize(d[d.history_ok])
summarize(d[d.strict_ok])
p['consistent']=p.a.isin(d[d.strict_ok].date)&p.b.isin(d[d.strict_ok].date)
p['strict']=(p.gap>=20)&p.same_side&p.same_time&(p.vol_gap<=1)&p.clean
print(p[p.strict].round(3))
p.to_csv('pairs.csv',index=False,float_format='%.6f')
for k in (5,10,20,40,60):
 # Only use complete windows since the last pre-sample event (5 Nov 2025).
 a=d[d.session>cal.index('2025-11-05')+k].copy()
 a['F20']=[d.session.between(i-k,i-1).sum() for i in a.session]
 a['open_CF20']=[d.loc[d.session.between(i-k,i-1),'open_C'].sum() for i in a.session]
 print('lookback',k);summarize(a)
