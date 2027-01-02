function dailySchedule(table, now) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Seoul', year:'numeric', month:'2-digit',day:'2-digit',
    hour:'2-digit', minute:'2-digit',hourCycle:'h23'
  }).formatToParts(now).map(p=>[p.type,p.value]));
  const midnight = Date.UTC(+parts.year,+parts.month-1,+parts.day);
  const minutes = +parts.hour*60 + +parts.minute;
  const toMinutes = t => Number(t.slice(0,2))*60+Number(t.slice(3));
  const day = offset => {
    const d=new Date(midnight+offset*86400000);
    const name='일월화수목금토'[d.getUTCDay()];
    const col=table.days.indexOf(name);
    const closed=(table.closedDates||[]).includes(d.toISOString().slice(0,10));
    const rows=[];
    if(col>=0 && !closed) for(const row of table.rows){
      const title=(row.cells?.[col]||'').trim();
      if(row.span || !title || /오픈매트|개인\s*PT|수업 없음|^[—-]$/.test(title)) continue;
      const [start,end]=row.time.match(/\d{1,2}:\d{2}/g)||[];
      if(!start) continue;
      const begin=toMinutes(start.padStart(5,'0'));
      const finish=end?toMinutes(end.padStart(5,'0')):begin+50;
      const status=offset||minutes<begin?'예정':minutes<finish?'수업 중':'종료';
      rows.push({title,start,end,status,begin});
    }
    rows.sort((a,b)=>a.begin-b.begin);
    return {date:(d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일 ('+name+')',closed,rows};
  };
  const today=day(0);
  const next=today.rows.find(r=>r.status==='예정');
  if(next) next.status='다음 수업';
  if(!next){
    for(let n=1;n<=35;n++){
      const later=day(n);
      if(later.rows.length){today.next={date:later.date,...later.rows[0]};break;}
    }
  }
  return today;
}
function initTrials(c){
  document.querySelectorAll('[data-book]').forEach(a=>{
    a.href=c.contact.booking[a.dataset.book];a.target='_blank';a.rel='noopener';
  });
  const buttons=[...document.querySelectorAll('.choice button')];
  function select(button){
    for(const b of buttons){
      b.setAttribute('aria-pressed',String(b===button));
      document.getElementById(b.getAttribute('aria-controls')).hidden=b!==button;
    }
  }
  buttons.forEach(b=>b.onclick=()=>select(b));
  const panel=document.getElementById('daily');
  let last='';
  function refresh(){
    const d=dailySchedule(c.timetable,new Date());
    const key=JSON.stringify(d);
    if(last===key)return;
    last=key;
    const rows=d.rows.map(r=>'<li class="'+({'종료':'done','수업 중':'ongoing','다음 수업':'soon'}[r.status]||'')+'"><time>'+esc(r.start)+'<small> – '+esc(r.end||'')+'</small></time><b>'+esc(r.title)+'</b><span>'+r.status+'</span></li>').join('');
    const current=d.rows.find(r=>r.status==='수업 중');
    const upcoming=d.rows.find(r=>r.status==='다음 수업') || d.next;
    const lead=current || upcoming;
    const period=r=>esc(r.start)+(r.end?' – '+esc(r.end):'');
    const date=r=>r.date?esc(r.date)+' ':'';
    const note=d.closed?'오늘은 휴무예요.':!rows?'오늘은 정규 그룹수업이 없어요.':
      !current && d.next?'오늘 정규 수업이 끝났어요.':'';
    const summary=lead?'<div class="classSummary'+(current?' active':'')+'">'+
      '<div class="classLabel">'+(current?'지금 수업 중':'다음 수업')+'</div>'+
      '<div class="classHeading"><strong class="nowTitle">'+esc(lead.title)+'</strong><span>'+date(lead)+period(lead)+'</span></div>'+
      (current && upcoming?'<div class="nextLine"><b>다음 수업</b> '+date(upcoming)+esc(upcoming.start)+' · '+esc(upcoming.title)+'</div>':'')+
      '</div>':'';
    panel.innerHTML='<div class="dateLine">'+d.date+'</div>'+
      (note?'<p class="dayNote">'+note+'</p>':'')+summary+(rows?'<ul>'+rows+'</ul>':'');
  }
  refresh();setInterval(refresh,15000);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
}
