#!/usr/bin/env node
/* Проверка и съёмка превью отчёта с живыми данными 2026.
   Запуск из корня проекта: node demo/v4/_dev/capture_live.js
   Нужен установленный Chrome; интернет и сервер не используются. */
const { spawn } = require('node:child_process');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { pathToFileURL } = require('node:url');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TARGET = process.argv[2] || path.join(ROOT, 'demo', 'index.html');
const OUT = process.argv[3] || path.join(__dirname, '..', 'previews');
const PORT = Number(process.env.QA_PORT || 9371);
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
const profile = path.join(os.tmpdir(), 'dsh-god-v-galope-capture-live'); fs.rmSync(profile, { recursive: true, force: true });
const chrome = spawn(CHROME, ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars','--disable-extensions','--no-first-run',`--remote-debugging-port=${PORT}`,`--user-data-dir=${profile}`,'--window-size=1920,1080','about:blank'], { stdio: ['ignore','ignore','pipe'] });
let chromeErr=''; chrome.stderr.on('data', c => { chromeErr += String(c); });
let ws, id=0; const pending=new Map(); const events=[];
const send=(method,params={})=>new Promise((resolve,reject)=>{ const n=++id; pending.set(n,{resolve,reject}); ws.send(JSON.stringify({id:n,method,params})); });
async function evaluate(expression){ const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text); return r.result?.value; }
async function viewport(w,h){ await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<600}); await sleep(350); }
async function shot(name){ const r=await send('Page.captureScreenshot',{format:'png',fromSurface:true}); fs.writeFileSync(path.join(OUT,name),Buffer.from(r.data,'base64')); console.log('shot',name); }
async function go(viewId, selector=null, offset=18){
  await evaluate(`activate(${JSON.stringify(viewId)})`); await sleep(500);
  await evaluate(`window.scrollTo({top:0,left:0,behavior:'instant'})`); await sleep(150);
  await evaluate(`document.querySelectorAll('.reveal').forEach(el=>el.classList.add('is-visible'))`);
  if(selector){ await evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return false; const y=el.getBoundingClientRect().top+scrollY-${offset}; window.scrollTo({top:Math.max(0,y),behavior:'instant'}); return true; })()`); await sleep(500); }
}
(async()=>{
  let v; for(let i=0;i<80;i++){ try{ v=await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; }catch{ await sleep(250); } }
  if(!v) throw new Error('CDP unavailable '+chromeErr.slice(-500));
  const page=(await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t=>t.type==='page');
  ws=new WebSocket(page.webSocketDebuggerUrl); await new Promise((res,rej)=>{ws.addEventListener('open',res);ws.addEventListener('error',rej);});
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data); if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);} else if(m.method) events.push(m);});
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
  await viewport(1920,1080); await send('Page.navigate',{url:pathToFileURL(TARGET).href}); await sleep(2500); await evaluate('document.fonts.ready.then(()=>true)'); await sleep(250);
  console.log('opened',TARGET,'|',await evaluate('document.title'));
  const init=await evaluate(`JSON.stringify({active:document.querySelector('.view.is-active')?.dataset.view,views:document.querySelectorAll('.view').length,crew:document.querySelectorAll('.crew-card').length,projects:document.querySelectorAll('.rpr-card').length,teamTimeline:!!document.querySelector('#timeline'),memes:document.querySelectorAll('.game-slot').length,dataCards:document.querySelectorAll('.dmap-card').length,overflow:document.documentElement.scrollWidth-innerWidth,images:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length,textBad:/undefined|NaN/.test(document.getElementById('app').innerText)})`);
  console.log('init',init);
  await shot('live-01-hero.png');
  await go('team','#pulse'); await shot('live-02-pulse.png');
  console.log('premium-team', await evaluate(`JSON.stringify([...document.querySelectorAll('#activityChart .ac-col')].filter(c=>c.querySelector('.ac-premium')).map(c=>c.querySelector('.ac-month').textContent+': '+c.querySelector('.ac-value').textContent))`));
  // chart select p03
  console.log('activity-test', await evaluate(`(() => { const s=document.getElementById('activityPerson'); s.value='p03'; s.dispatchEvent(new Event('change',{bubbles:true})); const r={nonzero:[...document.querySelectorAll('#activityChart .ac-col:not(.is-zero)')].map(x=>x.querySelector('.ac-month').textContent),insight:document.getElementById('activityInsight').textContent}; s.value='all'; s.dispatchEvent(new Event('change',{bubbles:true})); return JSON.stringify(r); })()`));
  console.log('activity-danil', await evaluate(`(() => { const s=document.getElementById('activityPerson'); s.value='p02'; s.dispatchEvent(new Event('change',{bubbles:true})); const r=document.getElementById('activityInsight').textContent; s.value='all'; s.dispatchEvent(new Event('change',{bubbles:true})); return r; })()`));
  console.log('status-legend', await evaluate(`JSON.stringify([...document.querySelectorAll('.legend-btn')].map(x=>x.textContent.trim()))`));
  await go('team','#crew'); await shot('live-03-crew.png');
  await go('team','#projects'); await shot('live-04-projects.png');
  console.log('projects-info', await evaluate(`JSON.stringify({filters:[...document.querySelectorAll('#projectFilters .filter-btn')].map(x=>x.textContent.trim()),cards:[...document.querySelectorAll('#projectGrid .rpr-card')].slice(0,3).map(x=>({title:x.querySelector('.rpr-title').textContent,code:x.querySelector('.rpr-code').textContent,status:x.querySelector('.rpr-state').textContent.trim()}))})`));
  console.log('header-owner-chip',await evaluate(`(() => { const b=document.querySelector('#view-team .rpr-owner'); const t=b?.textContent.trim(); return t; })()`));
  await go('personal'); await shot('live-07-personal.png');
  await go('personal','#stories'); await shot('live-08-stories.png');
  await go('final'); await shot('live-09-final-hero.png');
  await go('final','#datamap'); await shot('live-10-datamap.png');
  await go('final','.closing'); await shot('live-11-closing.png');
  // click each profile via crew card from team
  for(let i=1;i<=9;i++){
    await go('team');
    const got=await evaluate(`(() => { const c=document.querySelectorAll('.crew-card')[${i-1}]; if(!c)return null; const id=c.dataset.goto; c.click(); return id; })()`);
    await sleep(400);
    const rep=JSON.parse(await evaluate(`JSON.stringify((() => { const v=document.querySelector('.view.is-active'); const p=v.querySelector('.profile-view'); return {active:v.dataset.view,name:p?.querySelector('.profile-name')?.textContent,projects:p?.querySelectorAll('.pf-card').length||0,kpi:p?.querySelectorAll('.kcard').length||0,events:p?.querySelectorAll('#storyline-'+v.dataset.view+' .event-card').length||0,offtime:p?.querySelectorAll('.offtime-card').length||0,life:p?.querySelectorAll('.life-list li').length||0,empty:p?.querySelectorAll('.empty-panel').length||0,premium:p?.querySelectorAll('.ac-premium').length||0}; })())`));
    console.log('profile',i,got,JSON.stringify(rep));
  }
  // detailed p03
  await go('p03'); await shot('live-12-ruslan-hero.png');
  await go('p03','#profile-p03',100); await shot('live-13-ruslan-rhythm.png');
  console.log('p03-project-state', await evaluate(`JSON.stringify([...document.querySelectorAll('#view-p03 .pf-filter')].map(x=>x.textContent.trim()))`));
  await evaluate(`document.querySelector('#view-p03 [data-chart-mode="projects"]').click()`); await sleep(350);
  console.log('p03-focus', await evaluate(`JSON.stringify({title:document.querySelector('#view-p03 [data-profile-chart-title]').textContent,rows:[...document.querySelectorAll('#view-p03 .focus-row')].map(x=>x.textContent.replace(/\\s+/g,' ').trim()),insight:document.querySelector('#view-p03 [data-profile-insight]').textContent})`));
  await shot('live-14-ruslan-focus.png');
  await evaluate(`document.querySelector('#view-p03 [data-chart-mode="months"]').click()`);
  await go('p03','#projects-p03'); await shot('live-15-ruslan-projects.png');
  await evaluate(`document.querySelector('#view-p03 [data-pf-state="done"]').click()`); await sleep(350);
  console.log('p03-filter-done', await evaluate(`JSON.stringify({cards:[...document.querySelectorAll('#view-p03 .pf-card')].map(x=>x.querySelector('.pf-name').textContent),active:document.querySelector('#view-p03 .pf-filter.is-active').textContent.trim()})`));
  await evaluate(`document.querySelector('#view-p03 [data-pf-state="all"]').click()`);
  await go('p03','#achievements-p03'); await shot('live-16-ruslan-kpi.png');
  await go('p03','#storyline-p03'); await shot('live-17-ruslan-timeline.png');
  await go('p03','#offtime-p03'); await shot('live-18-ruslan-no-offtime.png');
  // p07 offtime
  await go('p07','#achievements-p07'); await shot('live-19-yaroslav-kpi.png');
  await go('p07','#storyline-p07'); await shot('live-20-yaroslav-timeline.png');
  await go('p07','#offtime-p07',100); await shot('live-21-yaroslav-offtime.png');
  await evaluate(`window.scrollBy({top:650,behavior:'instant'})`); await sleep(300); await shot('live-22-yaroslav-lifeevents.png');
  await go('p05','#offtime-p05',100); await shot('live-23-loboddina-offtime.png');
  await go('p06','#offtime-p06',100); await shot('live-24-frolova-offtime.png');
  await go('p09'); await shot('live-25-margarita-hero.png');
  console.log('margarita-hero', await evaluate(`JSON.stringify({vitals:[...document.querySelectorAll('#view-p09 .vital')].map(x=>x.innerText.replace(/\\s+/g,' ').trim()),quote:document.querySelector('#view-p09 .quote-text')?.innerText,bad:/undefined|NaN/.test(document.querySelector('#view-p09').innerText)})`));
  await go('p09','#projects-p09',100); await shot('live-26-margarita-help-projects.png');
  console.log('margarita-help', await evaluate(`JSON.stringify({cards:document.querySelectorAll('#view-p09 .help-project').length,with:[...document.querySelectorAll('#view-p09 .help-project-with')].map(x=>x.innerText),titles:[...document.querySelectorAll('#view-p09 .help-project h3')].map(x=>x.innerText),officialProjects:document.querySelectorAll('#view-p09 .pf-card').length})`));
  await go('p09','#achievements-p09',100); await shot('live-48-margarita-kpi.png');
  console.log('margarita-kpi', await evaluate(`JSON.stringify({cards:document.querySelectorAll('#view-p09 .kcard').length,custom:document.querySelectorAll('#view-p09 .kcard--custom').length,tags:[...document.querySelectorAll('#view-p09 .kcard-tag')].map(x=>x.innerText),note:document.querySelector('#achievements-p09 .section-note')?.innerText})`));
  await go('p09','#storyline-p09',100); await shot('live-49-margarita-timeline.png');
  console.log('margarita-timeline', await evaluate(`JSON.stringify({events:document.querySelectorAll('#view-p09 #storyline-p09 .event-card').length,titles:[...document.querySelectorAll('#view-p09 #storyline-p09 .event-title')].map(x=>x.innerText),note:document.querySelector('#view-p09 #storyline-p09 .section-note')?.innerText,bad:/undefined|NaN/.test(document.querySelector('#view-p09').innerText)})`));
  await go('p02'); await shot('live-27-danil-hero.png');
  await go('p02','#achievements-p02',100); await shot('live-29-danil-achievements.png');
  console.log('danil-achievements', await evaluate(`JSON.stringify({cards:document.querySelectorAll('#view-p02 .kcard').length,custom:document.querySelectorAll('#view-p02 .kcard--custom').length,hasMentorship:[...document.querySelectorAll('#view-p02 .kcard-tag')].some(x=>x.textContent.trim()==='Наставничество'),customText:document.querySelector('#view-p02 .kcard--custom .kcard-text')?.textContent})`));
  await go('p02','#storyline-p02',100); await shot('live-33-danil-work-event.png');
  console.log('danil-event', await evaluate(`JSON.stringify([...document.querySelectorAll('#view-p02 #storyline-p02 .event-card')].map(x=>x.innerText.replace(/\\s+/g,' ').trim()))`));
  await go('p05','#timelog-p05',100); await shot('live-34-lobodina-timelog.png');
  console.log('timelog-p05-closed', await evaluate(`JSON.stringify({open:document.querySelector('#timelog-p05 .log-record--year').open,summary:document.querySelector('#timelog-p05 .log-record--year > summary').innerText.replace(/\\s+/g,' ').trim()})`));
  await evaluate(`document.querySelector('#timelog-p05 .log-record--year > summary').click()`); await sleep(350); await shot('live-41-lobodina-timelog-expanded.png');
  console.log('timelog-p05-opened', await evaluate(`JSON.stringify({open:document.querySelector('#timelog-p05 .log-record--year').open,task:document.querySelector('#timelog-p05 .log-task-detail strong')?.innerText,activity:document.querySelector('#timelog-p05 .log-facts span:nth-child(3)')?.innerText.replace(/\\s+/g,' ').trim()})`));
  await go('p07','#timelog-p07',100); await shot('live-35-yaroslav-timelog.png');
  console.log('timelog-p07-closed', await evaluate(`JSON.stringify({open:document.querySelector('#timelog-p07 .log-record--year').open,summary:document.querySelector('#timelog-p07 .log-record--year > summary').innerText.replace(/\\s+/g,' ').trim()})`));
  await evaluate(`document.querySelector('#timelog-p07 .log-record--year > summary').click()`); await sleep(350); await shot('live-42-yaroslav-timelog-expanded.png');
  console.log('timelog-p07-opened', await evaluate(`JSON.stringify({task:document.querySelector('#timelog-p07 .log-task-detail strong')?.innerText,comment:document.querySelector('#timelog-p07 .log-comment')?.innerText})`));
  await go('p03','#timelog-p03',100); await shot('live-43-ruslan-zero-hours.png');
  console.log('timelog-p03-zero', await evaluate(`JSON.stringify({hours:document.querySelector('#timelog-p03 .log-hours')?.innerText.replace(/\\s+/g,' ').trim(),open:document.querySelector('#timelog-p03 .log-record--year').open})`));
  await evaluate(`document.querySelector('#timelog-p03 .log-record--year > summary').click()`); await sleep(300);
  console.log('timelog-p03-zero-open', await evaluate(`document.querySelector('#timelog-p03 .year-log-empty')?.innerText.replace(/\\s+/g,' ').trim()`));
  await go('p09','#offtime-p09',100); await shot('live-36-margarita-offtime.png');
  await go('team','#humor',100); await shot('live-44-humor.png');
  console.log('memes-game-idle', await evaluate(`JSON.stringify({state:document.querySelector('#humor').dataset.gameState,timer:document.querySelector('[data-meme-timer]')?.textContent,startVisible:!document.querySelector('[data-meme-start]').hidden,startLabel:document.querySelector('[data-meme-start]')?.textContent,finishHidden:document.querySelector('[data-meme-finish]').hidden,resetHidden:document.querySelector('[data-meme-reset]').hidden,goals:[...document.querySelectorAll('#humor .game-goal-item')].map(x=>x.innerText.replace(/\\s+/g,' ').trim()),open:[...document.querySelectorAll('#humor details.game-slot')].filter(d=>d.open).length,visibleTitles:[...document.querySelectorAll('#humor .game-answer-title')].filter(el=>el.checkVisibility()).length,bank:document.querySelector('[data-meme-bank]')?.textContent,found:document.querySelector('[data-meme-found]')?.textContent,resultHidden:document.querySelector('[data-meme-result]').hidden})`));
  await evaluate(`document.querySelector('#humor details.game-slot > summary').click()`); await sleep(250);
  console.log('memes-idle-click-blocked', await evaluate(`JSON.stringify({open:[...document.querySelectorAll('#humor details.game-slot')].filter(d=>d.open).length,state:document.querySelector('#humor').dataset.gameState})`));
  await evaluate(`document.querySelector('[data-meme-start]').click()`); await sleep(1200);
  console.log('memes-game-running', await evaluate(`JSON.stringify({state:document.querySelector('#humor').dataset.gameState,timer:document.querySelector('[data-meme-timer]')?.textContent,startHidden:document.querySelector('[data-meme-start]').hidden,finishVisible:!document.querySelector('[data-meme-finish]').hidden,resetVisible:!document.querySelector('[data-meme-reset]').hidden,max:MEME_MAX_POINTS,threshold:MEME_WIN_THRESHOLD,percent:document.querySelector('[data-meme-result-percent]').textContent,open:[...document.querySelectorAll('#humor details.game-slot')].filter(d=>d.open).length})`));
  await evaluate(`document.querySelector('#humor details.game-slot > summary').click()`); await sleep(350); await evaluate(`document.querySelector('#humor details.game-slot[open]').scrollIntoView({block:'center'})`); await sleep(250); await shot('live-45-meme-expanded.png');
  console.log('memes-game-opened', await evaluate(`JSON.stringify({open:[...document.querySelectorAll('#humor details.game-slot')].filter(d=>d.open).length,title:document.querySelector('#humor details.game-slot[open] .game-answer-title')?.textContent,mentions:document.querySelector('#humor details.game-slot[open] .game-answer-mentions')?.textContent,bank:document.querySelector('[data-meme-bank]')?.textContent,found:document.querySelector('[data-meme-found]')?.textContent,progress:document.querySelector('[data-meme-progress]')?.style.width,image:[...document.querySelectorAll('#humor details.game-slot[open] .game-answer-picture img')].map(i=>({ok:i.complete&&i.naturalWidth>0,src:i.src.slice(0,30)}))})`));
  await go('team','#humor',100);
  await evaluate(`document.querySelector('#humor details.game-slot[data-game-rank="20"] > summary').click()`); await sleep(350);
  await evaluate(`document.querySelector('#humor details.game-slot[data-game-rank="20"]').scrollIntoView({block:'center'})`); await sleep(250); await shot('live-47-meme-1000.png');
  console.log('memes-game-last', await evaluate(`JSON.stringify({rank:document.querySelector('#humor details.game-slot[data-game-rank="20"]').dataset.gameRank,points:document.querySelector('#humor details.game-slot[data-game-rank="20"]').dataset.points,title:document.querySelector('#humor details.game-slot[data-game-rank="20"] .game-answer-title')?.textContent,bank:document.querySelector('[data-meme-bank]')?.textContent,found:document.querySelector('[data-meme-found]')?.textContent})`));
  await evaluate(`document.querySelector('#humor .game-bonus > summary').click()`); await sleep(350);
  await evaluate(`document.querySelector('#humor .game-bonus').scrollIntoView({block:'center'})`); await sleep(250); await shot('live-46-karbysh.png');
  console.log('karbysh', await evaluate(`JSON.stringify({open:document.querySelector('#humor .game-bonus').open,title:document.querySelector('#humor .game-bonus .game-answer-title')?.textContent,def:document.querySelector('#humor .game-bonus .game-answer-def')?.innerText,links:[...document.querySelectorAll('#humor .game-bonus .game-answer-sources a')].map(a=>a.href),bonusImage:[...document.querySelectorAll('#humor .game-bonus .game-answer-picture img')].map(i=>i.complete&&i.naturalWidth>0)})`));
  await evaluate(`MEME_GAME_STATE.endsAt = Date.now() + 450`); await sleep(1100);
  await evaluate(`document.querySelector('[data-meme-result]').scrollIntoView({block:'center',behavior:'instant'})`); await sleep(200); await shot('live-50-meme-result-lose.png');
  console.log('memes-game-auto-lose', await evaluate(`JSON.stringify({state:document.querySelector('#humor').dataset.gameState,timer:document.querySelector('[data-meme-timer]')?.textContent,resultHidden:document.querySelector('[data-meme-result]').hidden,resultClass:document.querySelector('[data-meme-result]').className,kicker:document.querySelector('[data-meme-result-kicker]')?.textContent,title:document.querySelector('[data-meme-result-title]')?.textContent,text:document.querySelector('[data-meme-result-text]')?.textContent,bank:document.querySelector('[data-meme-result-bank]')?.textContent,percent:document.querySelector('[data-meme-result-percent]')?.textContent,startLabel:document.querySelector('[data-meme-start]')?.textContent,startVisible:!document.querySelector('[data-meme-start]').hidden,finishHidden:document.querySelector('[data-meme-finish]').hidden,resetVisible:!document.querySelector('[data-meme-reset]').hidden})`));
  await evaluate(`document.querySelector('#humor details.game-slot:not([open]) > summary').click()`); await sleep(250);
  console.log('memes-finished-click-blocked', await evaluate(`JSON.stringify({open:[...document.querySelectorAll('#humor details.game-slot')].filter(d=>d.open).length})`));
  await evaluate(`document.querySelector('[data-meme-start]').click()`); await sleep(400);
  console.log('memes-restarted', await evaluate(`JSON.stringify({state:document.querySelector('#humor').dataset.gameState,timer:document.querySelector('[data-meme-timer]')?.textContent,open:[...document.querySelectorAll('#humor details.game-slot')].filter(d=>d.open).length,bank:document.querySelector('[data-meme-bank]')?.textContent,resultHidden:document.querySelector('[data-meme-result]').hidden})`));
  await evaluate(`[...document.querySelectorAll('#humor details.game-slot > summary')].forEach(s=>s.click())`); await sleep(600);
  console.log('memes-all-open', await evaluate(`JSON.stringify({bank:document.querySelector('[data-meme-bank]')?.textContent,found:document.querySelector('[data-meme-found]')?.textContent,progress:document.querySelector('[data-meme-progress]')?.style.width,open:[...document.querySelectorAll('#humor details.game-slot')].filter(d=>d.open).length})`));
  await evaluate(`document.querySelector('[data-meme-finish]').click()`); await sleep(500);
  await evaluate(`document.querySelector('[data-meme-result]').scrollIntoView({block:'center',behavior:'instant'})`); await sleep(250); await shot('live-51-meme-result-win.png');
  console.log('memes-game-manual-win', await evaluate(`JSON.stringify({state:document.querySelector('#humor').dataset.gameState,timer:document.querySelector('[data-meme-timer]')?.textContent,resultClass:document.querySelector('[data-meme-result]').className,kicker:document.querySelector('[data-meme-result-kicker]')?.textContent,title:document.querySelector('[data-meme-result-title]')?.textContent,text:document.querySelector('[data-meme-result-text]')?.textContent,extra:document.querySelector('[data-meme-result-extra]')?.textContent,bank:document.querySelector('[data-meme-result-bank]')?.textContent,percent:document.querySelector('[data-meme-result-percent]')?.textContent})`));
  await evaluate(`document.querySelector('[data-meme-reset]').click()`); await sleep(350);
  console.log('memes-game-reset', await evaluate(`JSON.stringify({state:document.querySelector('#humor').dataset.gameState,timer:document.querySelector('[data-meme-timer]')?.textContent,open:[...document.querySelectorAll('#humor details')].filter(d=>d.open).length,bank:document.querySelector('[data-meme-bank]')?.textContent,found:document.querySelector('[data-meme-found]')?.textContent,resultHidden:document.querySelector('[data-meme-result]').hidden,startLabel:document.querySelector('[data-meme-start]')?.textContent})`));
  // просмотрщик фото
  await go('p09','#offtime-p09',100);
  await evaluate(`document.querySelector('#view-p09 .offtime-photo').click()`); await sleep(500);
  console.log('lightbox', await evaluate(`JSON.stringify({open:document.querySelector('#photoLightbox')?.open,loaded:(()=>{const i=document.querySelector('#photoLightbox .photo-lightbox-img');return {w:i.naturalWidth,h:i.naturalHeight,alt:i.alt};})(),caption:document.querySelector('#photoLightbox .photo-lightbox-caption')?.innerText})`));
  await shot('live-38-photo-lightbox.png');
  await evaluate(`document.querySelector('#photoLightbox .photo-lightbox-close').click()`); await sleep(250);
  console.log('lightbox-after-close', await evaluate(`document.getElementById('photoLightbox').open`));
  // empty states screenshot maybe p01
  await go('p01','#achievements-p01',100); await shot('live-28-andrey-no-kpi.png');
  await go('p01','#offtime-p01',100); await shot('live-39-andrey-offtime.png');
  console.log('andrey-personal', await evaluate(`JSON.stringify({offtime:document.querySelectorAll('#offtime-p01 .offtime-card').length,life:document.querySelectorAll('#offtime-p01 .life-list li').length,titles:[...document.querySelectorAll('#offtime-p01 .offtime-title')].map(x=>x.textContent),lifeTexts:[...document.querySelectorAll('#offtime-p01 .life-list li')].map(x=>x.innerText.replace(/\\s+/g,' ').trim())})`));
  await go('p02','#projects-p02',100); await shot('live-40-danil-portfolio-empty.png');
  console.log('danil-portfolio', await evaluate(`JSON.stringify({cards:document.querySelectorAll('#projects-p02 .pf-card').length,note:document.querySelector('#projects-p02 .empty-panel p')?.textContent,hasUkrk:document.querySelector('#view-p02').innerText.includes('УРКК')})`));
  // mobile checks all views
  for(const [w,h,lbl] of [[1440,900,'1440'],[1366,768,'1366'],[390,844,'390']]){
    await viewport(w,h);
    const res=JSON.parse(await evaluate(`JSON.stringify([...document.querySelectorAll('.view')].map(v=>{ activate(v.dataset.view); return [v.dataset.view, document.documentElement.scrollWidth-innerWidth]; }))`));
    console.log('overflow-'+lbl, JSON.stringify(res.filter(([,o])=>o>0)));
    await viewport(1920,1080);
  }
  await viewport(390,844); await go('p07','#offtime-p07',110); await shot('live-30-offtime-mobile.png'); await evaluate(`window.scrollBy({top:530,behavior:'instant'})`); await sleep(250); await shot('live-31-offtime-mobile-cards.png');
  await go('team'); await shot('live-32-hero-mobile.png');
  await viewport(1920,1080);
  // images after lazy load: visit all profiles and scroll? count
  for(const id of ['p01','p02','p03','p04','p05','p06','p07','p08','p09']) await go(id,'#offtime-'+id,100);
  for(const id of ['team','personal','final']) await go(id);
  await sleep(500);
  console.log('images', await evaluate(`JSON.stringify({total:document.images.length,broken:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length})`));
  const errs=events.filter(e=>e.method==='Runtime.exceptionThrown'||(e.method==='Log.entryAdded'&&['error','warning'].includes(e.params?.entry?.level))).map(e=>e.params?.entry?.text||e.params?.exceptionDetails?.exception?.description||e.params?.exceptionDetails?.text);
  console.log('console-errors',errs.length?errs.slice(0,10):'none');
  const failed=events.filter(e=>e.method==='Network.loadingFailed'); console.log('network-failed',failed.length?failed.slice(0,5).map(e=>e.params.errorText):'none');
  await send('Browser.close').catch(()=>{}); try{chrome.kill();}catch{}
})().catch(e=>{console.error(e);try{chrome.kill();}catch{}process.exit(1);});
