const COLORS={rood:'#dc2626',zwart:'#111827',geel:'#facc15',blauw:'#2563eb',groen:'#16a34a',roze:'#ec4899',wit:'#ffffff'};
const THEMES={redlions:{bg:'linear-gradient(145deg,#5f0f17 0%,#b91c1c 48%,#1f2937 100%)',panel:'rgba(255,255,255,0.86)',text:'#111827',overlay:'RED\nLIONS',logo:'Red Lions.png'},ducks:{bg:'linear-gradient(145deg,#14532d 0%,#16a34a 48%,#052e16 100%)',panel:'rgba(255,255,255,0.86)',text:'#111827',overlay:'WATERLOO\nDUCKS',logo:'DUCK.jpg'},neutral:{bg:'linear-gradient(145deg,#f8fafc 0%,#ffffff 48%,#e5e7eb 100%)',panel:'rgba(255,255,255,0.92)',text:'#111827',overlay:'HOCKEY\nBOARD',logo:''}};
const TEAMS=['A','B','C','D'];
const state={theme:'redlions',teamCount:2,teamAName:'Team A',teamBName:'Team B',teamCName:'Team C',teamDName:'Team D',teamAColor:'rood',teamBColor:'zwart',teamCColor:'blauw',teamDColor:'wit',teamAScore:0,teamBScore:0,teamCScore:0,teamDScore:0,teamAPC:0,teamBPC:0,teamCPC:0,teamDPC:0,teamABonus:0,teamBBonus:0,teamCBonus:0,teamDBonus:0,pcThreshold:3,horn:true,mainDuration:900,mainRemaining:900,mainRunning:false,eventDuration:30,eventRemaining:30,eventRunning:false,eventLabel:'Event aftelklok',showEventClock:true,matchCurrent:1,matchTotal:3,cards:{A:{yellowCount:0,greenCount:0,yellowDuration:300,greenDuration:120,yellowRemaining:0,greenRemaining:0},B:{yellowCount:0,greenCount:0,yellowDuration:300,greenDuration:120,yellowRemaining:0,greenRemaining:0}}};
let mainInterval=null,eventInterval=null,cardInterval=null,presenterWindow=null;
const el=id=>document.getElementById(id),nameKey=t=>`team${t}Name`,colorKey=t=>`team${t}Color`,scoreKey=t=>`team${t}Score`,pcKey=t=>`team${t}PC`,bonusKey=t=>`team${t}Bonus`;
function activeTeams(){return TEAMS.slice(0,Number(state.teamCount||2));}
function populateColorSelect(id,sel){const s=el(id);if(!s)return;s.innerHTML=Object.keys(COLORS).map(k=>`<option value="${k}" ${k===sel?'selected':''}>${k.charAt(0).toUpperCase()+k.slice(1)}</option>`).join('');}
function formatTime(sec){sec=Math.max(0,Math.floor(sec||0));return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;}
function saveState(){localStorage.setItem('offlineHockeyBoardStateProV7',JSON.stringify(state));}
function loadState(){const raw=localStorage.getItem('offlineHockeyBoardStateProV7')||localStorage.getItem('offlineHockeyBoardStateProV4')||localStorage.getItem('offlineHockeyBoardStatePro');if(!raw)return;try{const s=JSON.parse(raw);Object.assign(state,s);state.teamCount=Number(s.teamCount||2);state.cards=s.cards||state.cards;}catch(e){}}
function beep(duration=220,frequency=880,type='square',gainValue=.08){if(!state.horn)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.value=frequency;gain.gain.value=gainValue;osc.connect(gain);gain.connect(ctx.destination);osc.start();setTimeout(()=>{osc.stop();ctx.close();},duration);}
function hornStart(){beep(180,920,'square',.08)}function hornEnd(){beep(240,680,'sawtooth',.08);setTimeout(()=>beep(260,520,'sawtooth',.08),280)}
function applyTheme(){const t=THEMES[state.theme]||THEMES.redlions;document.documentElement.style.setProperty('--bg',t.bg);document.documentElement.style.setProperty('--panel',t.panel);document.documentElement.style.setProperty('--text',t.text);el('brandOverlay').innerText=t.overlay;const logo=el('bgLogo');if(t.logo){logo.src=t.logo;logo.classList.remove('hidden')}else logo.classList.add('hidden');}
function teamColorStyle(k){const b=COLORS[k]||'#374151';return k==='wit'?'linear-gradient(145deg,#ffffff,#e5e7eb)':`linear-gradient(145deg,${b},color-mix(in srgb, ${b} 68%, black))`;}
function teamTextColor(k){return k==='wit'||k==='geel'?'#111827':'#ffffff';}
function renderTeamVisibility(){const c=Number(state.teamCount||2);document.querySelectorAll('.team-c-only,.team-c-card').forEach(n=>n.classList.toggle('hidden',c<3));document.querySelectorAll('.team-d-only,.team-d-card').forEach(n=>n.classList.toggle('hidden',c<4));document.body.classList.toggle('multi-team-mode',c!==2);}
function renderCards(){['A','B'].forEach(t=>{const c=state.cards[t],p=`team${t}`;el(`${p}YellowCount`).textContent=c.yellowCount;el(`${p}GreenCount`).textContent=c.greenCount;el(`${p}YellowTimer`).textContent=formatTime(c.yellowRemaining);el(`${p}GreenTimer`).textContent=formatTime(c.greenRemaining);el(`${p}YellowDuration`).value=c.yellowDuration;el(`${p}GreenDuration`).value=c.greenDuration;});el('teamACardsTitle').textContent=`${state.teamAName} kaarten`;el('teamBCardsTitle').textContent=`${state.teamBName} kaarten`;}
function updateLeader(){const teams=activeTeams().map(t=>({t,score:state[scoreKey(t)],name:state[nameKey(t)]}));const max=Math.max(...teams.map(x=>x.score));const leaders=teams.filter(x=>x.score===max);el('leaderText').textContent=(leaders.length===teams.length||leaders.length>1)?'Gelijk':`${leaders[0].name} voor`;el('totalPoints').textContent=teams.map(x=>x.score).join(' - ');el('pcRuleText').textContent=`${state.pcThreshold} PC = +1`;}
function render(){applyTheme();renderTeamVisibility();el('themeSelect').value=state.theme;el('teamCount').value=String(state.teamCount);TEAMS.forEach(t=>{if(el(`team${t}Name`))el(`team${t}Name`).value=state[nameKey(t)];if(el(`team${t}NameDisplay`))el(`team${t}NameDisplay`).textContent=state[nameKey(t)];if(el(`team${t}Color`))el(`team${t}Color`).value=state[colorKey(t)];if(el(`team${t}Score`))el(`team${t}Score`).textContent=state[scoreKey(t)];if(el(`team${t}PC`))el(`team${t}PC`).textContent=state[pcKey(t)];if(el(`team${t}Bonus`))el(`team${t}Bonus`).textContent=state[bonusKey(t)];const card=el(`team${t}Card`);if(card){card.style.background=teamColorStyle(state[colorKey(t)]);card.style.color=teamTextColor(state[colorKey(t)]);}});el('pcThreshold').value=String(state.pcThreshold);el('mainClock').textContent=formatTime(state.mainRemaining);el('eventClock').textContent=formatTime(state.eventRemaining);el('mainMinutes').value=Math.floor(state.mainDuration/60);el('mainSeconds').value=state.mainDuration%60;el('eventMinutes').value=Math.floor(state.eventDuration/60);el('eventSeconds').value=state.eventDuration%60;el('hornToggle').value=state.horn?'on':'off';el('eventLabelDisplay').textContent=state.eventLabel||'Event aftelklok';el('eventLabelInput').value=state.eventLabel||'Event aftelklok';el('eventVisibility').value=state.showEventClock?'on':'off';el('eventVisibilityTop').value=state.showEventClock?'on':'off';el('eventPanel').classList.toggle('event-off',!state.showEventClock);el('matchCurrent').value=state.matchCurrent||1;el('matchTotal').value=state.matchTotal||1;el('matchIndicator').textContent=`${state.matchCurrent||1}/${state.matchTotal||1}`;renderCards();updateLeader();renderPresenter();saveState();}
function addPoints(t,pts){state[scoreKey(t)]+=pts;render()}function minusPoint(t){state[scoreKey(t)]=Math.max(0,state[scoreKey(t)]-1);render()}function addPC(t){state[pcKey(t)]++;if(state[pcKey(t)]>=state.pcThreshold){state[scoreKey(t)]++;state[bonusKey(t)]++;state[pcKey(t)]=0;hornStart()}render()}function resetPC(t){state[pcKey(t)]=0;render()}
function setupMainFromInputs(){const m=Math.max(0,parseInt(el('mainMinutes').value||'0',10)),s=Math.max(0,Math.min(59,parseInt(el('mainSeconds').value||'0',10)));state.mainDuration=m*60+s;state.mainRemaining=state.mainDuration;render()}function setupEventFromInputs(){const m=Math.max(0,parseInt(el('eventMinutes').value||'0',10)),s=Math.max(0,Math.min(59,parseInt(el('eventSeconds').value||'0',10)));state.eventDuration=m*60+s;state.eventRemaining=state.eventDuration;render()}
function startMainTimer(){if(state.mainRunning)return;if(state.mainRemaining<=0)setupMainFromInputs();state.mainRunning=true;hornStart();mainInterval=setInterval(()=>{state.mainRemaining--;if(state.mainRemaining<=0){state.mainRemaining=0;stopMainTimer();hornEnd();setTimeout(()=>{state.mainRemaining=state.mainDuration;render()},800)}render()},1000);render()}function stopMainTimer(){state.mainRunning=false;clearInterval(mainInterval);mainInterval=null;render()}function resetMainTimer(){stopMainTimer();setupMainFromInputs()}
function startEventTimer(){if(!state.showEventClock||state.eventRunning)return;if(state.eventRemaining<=0)setupEventFromInputs();state.eventRunning=true;eventInterval=setInterval(()=>{state.eventRemaining--;if(state.eventRemaining<=0){state.eventRemaining=0;stopEventTimer();hornEnd()}render()},1000);render()}function stopEventTimer(){state.eventRunning=false;clearInterval(eventInterval);eventInterval=null;render()}function resetEventTimer(){stopEventTimer();setupEventFromInputs()}
function addCard(t,type){if(Number(state.teamCount)!==2)return;const c=state.cards[t];if(type==='yellow'){c.yellowCount++;c.yellowRemaining=Math.max(1,Number(c.yellowDuration||300))}else{c.greenCount++;c.greenRemaining=Math.max(1,Number(c.greenDuration||120))}hornStart();ensureCardTicker();render()}function resetCards(t){const c=state.cards[t];if(!c)return;c.yellowRemaining=0;c.greenRemaining=0;c.yellowCount=0;c.greenCount=0;render()}
function ensureCardTicker(){if(cardInterval)return;cardInterval=setInterval(()=>{if(Number(state.teamCount)!==2)return;const any=['A','B'].some(t=>state.cards[t].yellowRemaining>0||state.cards[t].greenRemaining>0);if(!any)return;['A','B'].forEach(t=>{const c=state.cards[t];if(c.yellowRemaining>0)c.yellowRemaining--;if(c.greenRemaining>0)c.greenRemaining--});render()},1000)}
function resetScoresOnly(){TEAMS.forEach(t=>{state[scoreKey(t)]=0;state[pcKey(t)]=0;state[bonusKey(t)]=0});resetCards('A');resetCards('B');render()}function resetAll(){stopMainTimer();stopEventTimer();resetScoresOnly();state.mainRemaining=state.mainDuration;state.eventRemaining=state.eventDuration;render()}function swapTeams(){[state.teamAName,state.teamBName]=[state.teamBName,state.teamAName];[state.teamAColor,state.teamBColor]=[state.teamBColor,state.teamAColor];[state.teamAScore,state.teamBScore]=[state.teamBScore,state.teamAScore];[state.teamAPC,state.teamBPC]=[state.teamBPC,state.teamAPC];[state.teamABonus,state.teamBBonus]=[state.teamBBonus,state.teamABonus];[state.cards.A,state.cards.B]=[state.cards.B,state.cards.A];render()}function enableFullscreen(){if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen()}
function activeCardsHtml(t){if(Number(state.teamCount)!==2)return'';const c=state.cards[t],a=[];if(c.greenRemaining>0)a.push(`<div>🟩 ${formatTime(c.greenRemaining)}</div>`);if(c.yellowRemaining>0)a.push(`<div>🟨 ${formatTime(c.yellowRemaining)}</div>`);return a.join('')}
function presenterTeamHtml(t){return `<div class="team" id="pTeam${t}" style="background:${teamColorStyle(state[colorKey(t)])};color:${teamTextColor(state[colorKey(t)])}"><div class="name" id="p${t}Name">${state[nameKey(t)]}</div><div class="score" id="p${t}Score">${state[scoreKey(t)]}</div><div class="meta"><div class="box"><div><div class="label">PC</div><div class="value" id="p${t}PC">${state[pcKey(t)]}</div></div></div>${Number(state.teamCount)===2?`<div class="box card-box-output"><div class="cards" id="p${t}Cards">${activeCardsHtml(t)}</div></div>`:''}</div></div>`}
function presenterHtml(){
  const n=Number(state.teamCount||2);
  return `<!DOCTYPE html><html lang="nl"><head><meta charset="UTF-8"><title>Scorebord Output</title>
  <style>
    *{box-sizing:border-box}
    body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:#0f172a;color:white;overflow:hidden}
    .wrap{
      height:100vh;
      width:100vw;
      padding:24px;
      display:grid;
      grid-template-rows:32vh 7vh ${state.showEventClock ? '12vh' : '2vh'} 1fr;
      gap:12px;
      background:${THEMES[state.theme].bg};
    }
    .main{
      height:100%;
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:clamp(150px,28vw,340px);
      font-weight:900;
      line-height:.78;
      text-align:center;
      font-variant-numeric:tabular-nums;
      letter-spacing:-0.06em;
    }
    .match{
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:clamp(34px,5vw,72px);
      font-weight:900;
      text-align:center;
      font-variant-numeric:tabular-nums;
      opacity:.95;
    }
    .event{
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:clamp(42px,6vw,92px);
      font-weight:900;
      text-align:center;
      font-variant-numeric:tabular-nums;
      min-height:1em;
    }
    .teams{
      display:grid;
      grid-template-columns:repeat(${n===4?4:(n===3?3:2)},minmax(0,1fr));
      gap:18px;
      min-height:0;
    }
    .team{
      min-width:0;
      border-radius:30px;
      padding:20px;
      box-shadow:0 14px 40px rgba(0,0,0,.22);
      display:grid;
      grid-template-rows:auto 1fr auto;
      gap:8px;
    }
    .name{
      text-align:center;
      font-size:clamp(26px,3vw,56px);
      font-weight:900;
      white-space:nowrap;
      overflow:hidden;
      text-overflow:ellipsis;
    }
    .score{
      display:flex;
      align-items:center;
      justify-content:center;
      text-align:center;
      font-size:${n===2?'clamp(130px,18vw,260px)':'clamp(90px,12vw,200px)'};
      font-weight:900;
      line-height:.85;
      font-variant-numeric:tabular-nums;
    }
    .meta{
      display:grid;
      grid-template-columns:${n===2?'1fr 1fr':'1fr'};
      gap:12px;
    }
    .box{
      background:rgba(255,255,255,.18);
      border-radius:22px;
      padding:12px;
      text-align:center;
      min-height:84px;
      display:flex;
      align-items:center;
      justify-content:center;
    }
    .label{
      font-size:clamp(14px,1.4vw,22px);
      text-transform:uppercase;
      letter-spacing:.06em;
      font-weight:800;
      opacity:.9;
    }
    .value{
      font-size:clamp(48px,5vw,92px);
      font-weight:900;
      line-height:1;
      font-variant-numeric:tabular-nums;
    }
    .cards{
      display:flex;
      flex-direction:column;
      gap:10px;
      align-items:center;
      justify-content:center;
      font-size:clamp(34px,3.8vw,60px);
      font-weight:900;
      line-height:1.05;
      text-align:center;
      font-variant-numeric:tabular-nums;
    }
    .hidden{display:none!important}
  </style></head><body><div class="wrap">
    <div class="main" id="pMain">${formatTime(state.mainRemaining)}</div>
    <div class="match" id="pMatch">${state.matchCurrent||1}/${state.matchTotal||1}</div>
    <div class="event" id="pEvent">${state.showEventClock?`${state.eventLabel||'Event aftelklok'}: ${formatTime(state.eventRemaining)}`:''}</div>
    <div class="teams" id="pTeams">${activeTeams().map(presenterTeamHtml).join('')}</div>
  </div></body></html>`;
}

function openPresenter(){presenterWindow=window.open('','scoreboard_output_window','width=1400,height=900');if(!presenterWindow)return;presenterWindow.document.open();presenterWindow.document.write(presenterHtml());presenterWindow.document.close();renderPresenter()}function renderPresenter(){if(!presenterWindow||presenterWindow.closed)return;const d=presenterWindow.document,set=(id,v)=>{const n=d.getElementById(id);if(n)n.textContent=v},html=(id,v)=>{const n=d.getElementById(id);if(n)n.innerHTML=v},style=(id,p,v)=>{const n=d.getElementById(id);if(n)n.style[p]=v};if(d.getElementById('pTeams')?.children.length!==activeTeams().length){d.getElementById('pTeams').innerHTML=activeTeams().map(presenterTeamHtml).join('')}set('pMain',formatTime(state.mainRemaining));set('pMatch',`${state.matchCurrent||1}/${state.matchTotal||1}`);set('pEvent',state.showEventClock?`${state.eventLabel||'Event aftelklok'}: ${formatTime(state.eventRemaining)}`:'');activeTeams().forEach(t=>{set(`p${t}Name`,state[nameKey(t)]);set(`p${t}Score`,state[scoreKey(t)]);set(`p${t}PC`,state[pcKey(t)]);html(`p${t}Cards`,activeCardsHtml(t));const cb=d.getElementById(`p${t}Cards`)?.closest('.box');if(cb)cb.classList.toggle('hidden',activeCardsHtml(t)==='');style(`pTeam${t}`,'background',teamColorStyle(state[colorKey(t)]));style(`pTeam${t}`,'color',teamTextColor(state[colorKey(t)]));});const wrap=d.querySelector('.wrap');if(wrap)wrap.style.background=THEMES[state.theme].bg}
function bindEvents(){el('themeSelect').addEventListener('change',e=>{state.theme=e.target.value;render()});el('teamCount').addEventListener('change',e=>{state.teamCount=Number(e.target.value);if(state.teamCount!==2){resetCards('A');resetCards('B')}render()});TEAMS.forEach(t=>{if(el(`team${t}Name`))el(`team${t}Name`).addEventListener('input',e=>{state[nameKey(t)]=e.target.value||`Team ${t}`;render()});if(el(`team${t}Color`))el(`team${t}Color`).addEventListener('change',e=>{state[colorKey(t)]=e.target.value;render()})});el('pcThreshold').addEventListener('change',e=>{state.pcThreshold=Number(e.target.value);render()});el('hornToggle').addEventListener('change',e=>{state.horn=e.target.value==='on';render()});el('mainMinutes').addEventListener('change',setupMainFromInputs);el('mainSeconds').addEventListener('change',setupMainFromInputs);el('eventMinutes').addEventListener('change',setupEventFromInputs);el('eventSeconds').addEventListener('change',setupEventFromInputs);el('eventLabelInput').addEventListener('input',e=>{state.eventLabel=e.target.value||'Event aftelklok';render()});el('eventVisibility').addEventListener('change',e=>{state.showEventClock=e.target.value==='on';if(!state.showEventClock)stopEventTimer();render()});el('eventVisibilityTop').addEventListener('change',e=>{state.showEventClock=e.target.value==='on';if(!state.showEventClock)stopEventTimer();render()});el('matchCurrent').addEventListener('change',e=>{state.matchCurrent=Math.max(1,Number(e.target.value||1));render()});el('matchTotal').addEventListener('change',e=>{state.matchTotal=Math.max(1,Number(e.target.value||1));render()});el('mainStartBtn').addEventListener('click',startMainTimer);el('mainPauseBtn').addEventListener('click',stopMainTimer);el('mainResetBtn').addEventListener('click',resetMainTimer);el('eventStartBtn').addEventListener('click',startEventTimer);el('eventPauseBtn').addEventListener('click',stopEventTimer);el('eventResetBtn').addEventListener('click',resetEventTimer);el('resetScoresBtn').addEventListener('click',resetScoresOnly);el('resetAllBtn').addEventListener('click',resetAll);el('swapTeamsBtn').addEventListener('click',swapTeams);el('openPresenterBtn').addEventListener('click',openPresenter);el('fullscreenBtn').addEventListener('click',enableFullscreen);document.querySelectorAll('[data-team]').forEach(b=>b.addEventListener('click',()=>addPoints(b.dataset.team,Number(b.dataset.points))));document.querySelectorAll('[data-pc-team]').forEach(b=>b.addEventListener('click',()=>addPC(b.dataset.pcTeam)));document.querySelectorAll('[data-minus-team]').forEach(b=>b.addEventListener('click',()=>minusPoint(b.dataset.minusTeam)));document.querySelectorAll('[data-pc-reset-team]').forEach(b=>b.addEventListener('click',()=>resetPC(b.dataset.pcResetTeam)));el('teamAAddYellow').addEventListener('click',()=>addCard('A','yellow'));el('teamAAddGreen').addEventListener('click',()=>addCard('A','green'));el('teamBAddYellow').addEventListener('click',()=>addCard('B','yellow'));el('teamBAddGreen').addEventListener('click',()=>addCard('B','green'));el('teamAResetCards').addEventListener('click',()=>resetCards('A'));el('teamBResetCards').addEventListener('click',()=>resetCards('B'));el('teamAYellowDuration').addEventListener('change',e=>{state.cards.A.yellowDuration=Number(e.target.value||300);saveState()});el('teamAGreenDuration').addEventListener('change',e=>{state.cards.A.greenDuration=Number(e.target.value||120);saveState()});el('teamBYellowDuration').addEventListener('change',e=>{state.cards.B.yellowDuration=Number(e.target.value||300);saveState()});el('teamBGreenDuration').addEventListener('change',e=>{state.cards.B.greenDuration=Number(e.target.value||120);saveState()})}
TEAMS.forEach(t=>populateColorSelect(`team${t}Color`,state[colorKey(t)]));loadState();TEAMS.forEach(t=>populateColorSelect(`team${t}Color`,state[colorKey(t)]));bindEvents();ensureCardTicker();render();