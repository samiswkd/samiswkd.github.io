function companyName(name) {
  const names = {'삼성전자':'Samsung Electronics', 'SK하이닉스':'SK hynix'};
  return studyText(name, names[name] || name);
}
const $=id=>document.getElementById(id), f=(v,n=3)=>v==null?'—':v.toFixed(n)
const label=d=>d.side==='Buy'?studyText('매수', 'Buy'):studyText('매도', 'Sell')
const link=d=>'<a href="'+d.source+studyText('" target="_blank" rel="noopener">원문 ↗</a>', '" target="_blank" rel="noopener">Notice ↗</a>')
const tr=values=>values.map(v=>'<td>'+v+'</td>').join('')
$('pairRows').innerHTML=matched.map(d=>'<tr>'+tr([d.a,d.b,d.F20,f(d.delta_CF),f(d.delta_EF),d.consistent?studyText('예', 'Yes'):studyText('아니요', 'No')])+'</tr>').join('')
function paint(){
 const w=$('fig').clientWidth,h=w<500?254:310
 const key=$('price').value+'_'+$('measure').value
 const values=panel.map(e=>{
  const group=panel.filter(d=>d.year===e.year&&d.F20===e.F20)
  return e[key]-($('demean').checked?group.reduce((s,x)=>s+x[key],0)/group.length:0)
 })
 const step=$('demean').checked?.25:$('measure').value==='CF20'?2:.5
 const min=Math.floor(Math.min(0,...values)/step)*step,max=Math.ceil(Math.max(...values)/step)*step
 const x=i=>49+(w-67)*i/14,y=v=>18+(h-52)*(max-v)/(max-min)
 let svg='<svg viewBox="0 0 '+w+' '+h+'">'
 for(let i=0;i<=14;i++)svg+='<line x1="'+x(i)+'" x2="'+x(i)+'" y1="18" y2="'+(h-34)+'" stroke="#ecf0f3"/><text text-anchor="middle" x="'+x(i)+'" y="'+(h-11)+'">'+i+'</text>'
 for(let v=min;v<=max;v+=step)svg+='<line x1="38" x2="'+w+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="'+(v?'#dce5ec':'#7990a3')+'"/><text text-anchor="end" x="35" y="'+(y(v)+4)+'">'+v+'</text>'
 panel.forEach((d,i)=>{
  const col={2008:'#a34c25',2020:'#087867',2026:'#24568d'}[d.year]
  const shape=d.year===2008?'<circle r="5"/>':d.year===2020?'<path d="M0 -6L6 5H-6Z"/>':'<rect x="-4" y="-4" width="8" height="8"/>'
  svg+='<g transform="translate('+(x(d.F20)+({2008:-3,2020:0,2026:3}[d.year]))+' '+y(values[i])+')" data-idx="'+i+'" fill="'+col+'" fill-opacity=".8" stroke="white" stroke-width=".6" style="cursor:pointer" role="button" tabindex="0" aria-label="'+d.date+'">'+shape+'</g>'
 })
 $('fig').innerHTML=svg+'</svg>'
 function hint(i){
  const d=panel[i]
  $('hint').innerHTML='<b>'+d.date+' '+label(d)+'</b>　F20 '+d.F20+studyText('회　', ' triggers　')+$('measure').value+' '+f(d[key])+($('demean').checked?studyText('　편차 ', '　Deviation ')+f(values[i]):'')+'　'+link(d)
 }
 $('fig').querySelectorAll('g').forEach(g=>{
  g.onmouseenter=g.onfocus=g.onclick=()=>hint(+g.dataset.idx)
  g.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')hint(+g.dataset.idx)}
 })
 hint(panel.findIndex(d=>d.date==='2008-11-06'))
}
function render(){
 const a=panel.filter(e=>(!$('year').value||e.year==$('year').value)&&(!$('side').value||e.side===$('side').value)&&(!$('early').checked||e.early)).reverse()
 $('count').textContent=a.length+studyText(' / 98건', ' / 98 events')
 $('rows').innerHTML=a.map(e=>'<tr>'+tr(['<button>'+e.date+(e.cb_day?' †':'')+'</button>',e.kst,label(e),f(e.futures_pct,2),f(100*e.W,1),f(100*e.open_C,1),f(100*e.open_E,1),e.F20,f(e.open_CF20),f(e.open_EF20),link(e)])+'</tr>').join('')
 function show(i){
  const d=a[i]
  $('detail').innerHTML=d?'<b>'+d.date+'　'+d.kst+'　'+label(d)+'</b>　'+link(d)+(d.press&&d.source!==d.press?'　<a href="'+d.press+studyText('">거래소 발표 ↗</a>', '">Exchange release ↗</a>'):'')+'<br>'+companyName(d.leader1)+' '+f(d.open_leader1_pct,2)+'% · '+companyName(d.leader2)+' '+f(d.open_leader2_pct,2)+studyText('%<br>바스켓 ', '%<br>basket ')+f(d.open_basket_pct,2)+studyText('% · 두 기업 제외 ', '% · Excluding both leaders ')+f(d.open_ex2_pct,2)+studyText('% · 동조율 ', '% · Breadth ')+f(d.open_breadth_pct,1)+studyText('%<br>누적 초과 집중도 ', '%<br>Cumulative excess concentration ')+f(d.open_EF20)+studyText(' · 현재 E ', ' · Current E ')+f(d.open_E)+(d.open_ok?'':studyText('<br>시가와 발동 방향이 다릅니다.', '<br>Opening move is opposite to the trigger.')):studyText('조건에 맞는 사건이 없습니다.', 'No events match these filters.')
  Array.from($('rows').children).forEach((t,k)=>t.classList.toggle('chosen',k===i))
 }
 $('rows').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>show(i));show(0)
}
$('year').onchange=$('side').onchange=$('early').onchange=render
$('price').onchange=$('measure').onchange=$('demean').onchange=window.onresize=paint
render();paint()
