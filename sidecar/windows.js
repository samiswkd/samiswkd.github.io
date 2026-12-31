;(() => {
  const el = id => document.getElementById(id)
  const num = x => x.toFixed(3).replace('-', '−')
  const prob = x => x < .001 ? '< 0.001' : num(x)
  const picker = el('caseDate')
  const days = new Map(study.daily.map(d => [d.date,d]))
  function cases() {
    const group = el('cohort').value === 'screen' ? 'screen' : 'prior'
    const links = study.matches.filter(m => m.sample === group)
    const dates = [...new Set(links.map(m => m.event_date))].sort()
    const current = picker.value || '2026-07-15'
    picker.replaceChildren(...dates.map(date => new Option(date,date)))
    if (dates.includes(current)) picker.value = current
    const render = () => {
      const set = [picker.value,...links.filter(m => m.event_date === picker.value).map(m => m.comparison_date)]
      el('matchedDates').innerHTML = set.map((date,i) => {
        const d = days.get(date)
        const vals = [i?studyText('미발동', 'Control'):studyText('발동', 'Trigger'),date,num(d.gap),num(d.prior_vol20),d.F20,...[d.EF5,d.EF10,d.EF20,d.pre,d.next,d.next-d.pre].map(num)]
        return '<tr class="'+(i?'':'chosen')+'"><td>'+vals.join('</td><td>')+'</td></tr>'
      }).join('')
    }
    picker.onchange = render
    render()
  }
  function draw() {
    const sample = el('cohort').value, outcome = el('metric').value, model = el('period').value
    const match = d => d.sample === sample && d.outcome === outcome
    const rows = study.estimates.filter(d => match(d) && d.model === model).sort((a,b) => a.window-b.window)
    const bands = model === 'bands'
    const labels = bands ? [studyText('1~5일', '1~5 days'),studyText('6~10일', '6~10 days'),studyText('11~20일', '11~20 days')] : [studyText('5일', '5 days'),studyText('10일', '10 days'),studyText('20일', '20 days')]
    const p = test => prob(study.joint.find(d => match(d) && d.test === (bands?'bands_':'')+test).p)
    const info = study.samples.find(d => d.sample === sample)
    el('tests').textContent = studyText('발동 ', 'Trigger ')+info.treated+studyText('일 · 미발동 ', ' days · Control ')+info.control+studyText('일 (', ' days (')+info.pairs+studyText('쌍, 가중치 기준 유효 대조군 ', ' pairs, effective weighted control sample: ')+info.ess.toFixed(1)+studyText('일) ｜ 세 계수가 같다는 검정 p ', ' days) ｜ Equal coefficients: p ')+p('equal')+studyText('　세 계수가 모두 0이라는 검정 p ', '　All coefficients zero: p ')+p('zero')
    el('effectsRows').innerHTML = rows.map((d,i) => '<tr><td>'+labels[i]+'</td><td>'+num(d.slope)+'</td><td>['+num(d.low)+', '+num(d.high)+']</td><td>'+prob(d.p)+'</td></tr>').join('')
    const w = Math.max(260,el('intervals').clientWidth), center = (w+48)/2
    const limit = Math.ceil(2*Math.max(...rows.flatMap(d => [Math.abs(d.low),Math.abs(d.high)])))/2
    const x = v => center + v*(w-100)/(2*limit)
    const ticks = [-limit,0,limit].map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="3" y2="131" stroke="${v?'#dde5ed':'#718598'}"/><text x="${x(v)}" y="150" text-anchor="middle">${v}</text>`)
    const marks = rows.map((d,i) => `<g transform="translate(0,${23+i*44})"><text y="4">${labels[i]}</text><path d="M${x(d.low)} 0 H${x(d.high)}" stroke="#30618b" stroke-width="3" stroke-linecap="round"/><circle cx="${x(d.slope)}" r="6" fill="#143e65" stroke="white"/></g>`)
    el('intervals').innerHTML = `<svg aria-hidden="true" viewBox="0 0 ${w} 160">${ticks.join('')}${marks.join('')}</svg>`
  }
  el('cohort').onchange = () => { cases(); draw() }
  el('metric').onchange = el('period').onchange = draw
  window.addEventListener('resize',draw)
  cases()
  draw()
})()
