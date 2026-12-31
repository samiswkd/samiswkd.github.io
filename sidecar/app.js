const $=id=>document.getElementById(id), fmt=(x,n=2)=>x.toFixed(n), avg=a=>a.reduce((v,x)=>v+x,0)/a.length
const entry=k=>events.find(e=>e.date===k), color=e=>e.side==='Buy'?'#b4442b':'#175e9d', dir=e=>e.side==='Buy'?studyText('매수', 'Buy'):studyText('매도', 'Sell')
const link=e=>'<a href="'+e.krx+'" target="_blank" rel="noopener">KRX ↗</a>'
let selected=events.at(-1)
function detail(e){
 selected=e
 $('detail').innerHTML='<b>'+e.date+'　'+e.kst+'　'+dir(e)+studyText(' 제한</b>　', ' curb</b>　')+link(e)+'　<a href="'+e.ace+studyText('">ACE 바스켓 ↗</a><br>선물 ', '">ACE basket ↗</a><br>Futures ')+fmt(e.reference)+' → '+fmt(e.futures)+' ('+fmt(e.futures_pct)+studyText('%)<br>삼성전자 ', '%)<br>Samsung Electronics ')+fmt(e.open_samsung)+studyText('% · SK하이닉스 ', '% · SK hynix ')+fmt(e.open_hynix)+studyText('% · 두 종목 비중 ', '% · Combined weight ')+fmt(e.top2_weight)+studyText('%<br>두 종목 기여 ', '%<br>Combined contribution ')+fmt(e.open_contrib_pp)+studyText('%p · 두 종목 제외 ', '%p · Excluding both leaders ')+fmt(e.open_ex2)+studyText('% · 전체 ', '% · All ')+e.stocks+studyText('종목 ', ' stocks ')+fmt(e.open_basket)+'%'+(!e.open_direction_ok?studyText('<br><b>시가 방향과 발동 방향이 다릅니다.</b>', '<br><b>Opening move is opposite to the trigger.</b>'):'')
 document.querySelectorAll('#rows tr').forEach(r=>r.classList.toggle('chosen',r.dataset.id===e.date))
}
const svg=(w,h,a)=>'<svg viewBox="0 0 '+w+' '+h+'">'+a+'</svg>'
const line=(x,y,X,Y,c='#dbe3ea',width=1)=>'<line x1="'+x+'" x2="'+X+'" y1="'+y+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+width+'"/>'
const text=(x,y,t,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+t+'</text>'
function chart(){
 const w=$('scatter').clientWidth,h=w<500?245:300
 let a=''
 const tx=t=>34+(Date.parse(t)-Date.parse('2026-01-01'))/86400000/365*(w-38)
 for(let y of [15,10,5,0,-5,-10]) a+=line(32,103-5.9*y,w,103-5.9*y,y?'#e1e7eb':'#748595')+text(25,107-5.9*y,y,'end')
 for(let m=1;m<=12;m+=w<520?2:1)a+=text(tx('2026-'+String(m).padStart(2,'0')+'-15'),194,m+studyText('월', ''))
 events.forEach(e=>{let x=tx(e.date),y=103-5.9*e.futures_pct;a+='<a href="#data" data-id="'+e.date+'"><title>'+e.date+' · '+e.futures_pct+'%</title>'+line(x,103,x,y,color(e),w<500?2:4)+line(x,103,x,y,'transparent',7)+'</a>'})
 $('timeline').innerHTML=svg(w,202,a)
 $('timeline').querySelectorAll('a').forEach(el=>el.onclick=()=>{reset();detail(entry(el.dataset.id));$('rows').parentNode.parentNode.scrollTop=$('rows').querySelector('.chosen').offsetTop-$('rows').firstChild.offsetTop})
 const p=$('basis').value,k=p+'_CF20',within=$('mode').value==='within'
 const x=f=>35+f*(w-48)/14,means=events.map(e=>avg(events.filter(g=>g.F20===e.F20).map(g=>g[k])))
 const v=events.map((e,i)=>e[k]-(within?means[i]:0))
 const low=within?-1.5:0,hi=within?1.5:12,y=b=>h-34-(h-53)*(b-low)/(hi-low)
 a=''
 for(let i=0;i<=14;i++)a+=line(x(i),16,x(i),h-34,'#f0f3f6')+text(x(i),h-12,i)
 for(let b=low;b<=hi;b+=within?.5:2)a+=line(33,y(b),w-5,y(b),b?'#d7e0e6':'#758797')+text(26,y(b)+4,b,'end')
 events.forEach((e,i)=>a+='<circle tabindex="0" data-i="'+i+'" aria-label="'+e.date+' '+dir(e)+'" cx="'+x(e.F20)+'" cy="'+y(v[i])+'" r="5" fill="'+color(e)+'" fill-opacity=".78" stroke="white" style="cursor:pointer"/>')
 $('scatter').innerHTML=svg(w,h,a)
 const show=i=>{const e=events[i];$('readout').innerHTML='<b>'+e.date+' · '+dir(e)+'</b>　F20 '+e.F20+studyText('회　CF20 ', ' triggers　CF20 ')+fmt(e[k],3)+studyText('　그룹 평균 ', '　group mean ')+fmt(means[i],3)+studyText('　편차 ', '　Deviation ')+fmt(e[k]-means[i],3)+'　'+link(e)}
 $('scatter').querySelectorAll('circle').forEach(el=>el.onfocus=el.onclick=el.onmouseenter=()=>show(+el.dataset.i))
 show(events.indexOf(entry('2026-07-15')))
 $('caption').textContent=studyText('가로축 F20 (회) · 점 하나가 한 사건입니다. 점을 선택하면 수치가 표시됩니다. 겹친 점은 아래 표에서 확인할 수 있습니다.', 'Horizontal axis: F20 (prior triggers). Each point is one event. Select a point for details, or use the table to inspect overlapping points.')
}
const steps=[[studyText('직전 발동 횟수 동일 (1회 이상)', 'Same prior count (at least one)'),p=>true],[studyText('두 사건 간격 20거래일 이상', 'At least 20 trading days apart'),p=>p.gap>=20],[studyText('같은 발동 방향', 'Same trigger direction'),p=>p.same_side],[studyText('같은 시간 구간 (09:11 전·후)', 'Same time band (before or from 09:11)'),p=>p.same_time],[studyText('직전 20일 변동성 차이 1%p 이하, CB일 제외', 'Prior 20-day volatility within 1 pp; exclude circuit-breaker days'),p=>p.strict]]
let pool=pairs
for(let [label,test] of steps){
 pool=pool.filter(test)
 $('funnel').innerHTML+='<div style="margin:12px 0;font-size:14px"><b style="float:right">'+pool.length+studyText('쌍</b>', ' pairs</b>')+label+'<div style="margin-top:4px;background:#eef3f7"><div style="height:7px;background:#316187;width:'+100*pool.length/pairs.length+'%"></div></div></div>'
}
pool.forEach((p,i)=>$('pair').add(new Option(p.a.slice(5)+' ↔ '+p.b.slice(5)+' · '+p.F20+studyText('회', ' triggers'),i)))
$('pair').value=pool.length-1
function compare(){
 const p=pool[$('pair').value]
 $('compare').innerHTML=studyText('<table><tr><th>날짜</th><th>시각</th><th>선물 %</th><th>변동성 %</th><th>F20</th><th>시가 CF20</th><th>종가 CF20</th></tr>', '<table><tr><th>Date</th><th>Time</th><th>Futures %</th><th>Volatility %</th><th>F20</th><th>Open CF20</th><th>Close CF20</th></tr>')+[p.a,p.b].map(entry).map(e=>'<tr>'+[e.date,e.kst,fmt(e.futures_pct),fmt(e.prior_vol20),e.F20,fmt(e.open_CF20,3),fmt(e.close_CF20,3)].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</table>'
}
for(let m=1;m<=12;m++)$('month').add(new Option(m+studyText('월', ''),String(m).padStart(2,'0')))
function reset(){$('direction').value=$('month').value='';$('early').checked=false;render()}
function render(){
 const a=events.filter(e=>(!$('direction').value||e.side===$('direction').value)&&(!$('early').checked||e.kst<'09:11')&&(!$('month').value||e.date.slice(5,7)===$('month').value)).reverse()
 $('count').textContent=a.length+studyText(' / 65건', ' / 65 events')
 $('rows').innerHTML=a.map(e=>'<tr data-id="'+e.date+'"><td><button>'+e.date+(e.cb_day?' †':'')+'</button></td><td>'+e.kst+'</td><td style="color:'+color(e)+'">'+dir(e)+'</td>'+[fmt(e.futures_pct),fmt(100*e.open_C,1),fmt(e.open_breadth,1),e.F20,fmt(e.open_CF20,3),link(e)].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')
 $('rows').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>detail(a[i]))
 if(a.length)detail(a[0]);else $('detail').textContent=studyText('이 조건의 발동 기록이 없습니다.', 'No events match these filters.')
}
$('direction').onchange=$('month').onchange=$('early').onchange=render
$('pair').onchange=compare
$('mode').onchange=$('basis').onchange=window.onresize=chart
compare();render();chart()
