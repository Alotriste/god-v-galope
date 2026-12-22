#!/usr/bin/env node
/* Проверка и съёмка превью v3 через Chrome DevTools Protocol.
   Запуск: node _dev/capture_v3.js [путь-к-index.html] [--previews=папка]
   Нужен установленный Chrome; сервер и интернет не используются. */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');

const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const args = process.argv.slice(2);
const targetArg = args.find(a => !a.startsWith('--'));
const previewArg = args.find(a => a.startsWith('--previews='));
const TARGET = path.resolve(targetArg || path.join(__dirname, '..', 'index.html'));
const OUT = path.resolve(previewArg ? previewArg.slice('--previews='.length) : path.join(__dirname, '..', 'previews'));
const PROFILE = path.join(__dirname, '..', '.chrome-profile');
const PORT = Number(process.env.CAPTURE_PORT || 9233);
const URL = pathToFileURL(TARGET).href;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
fs.mkdirSync(OUT, { recursive: true });

let chromeErr = '';
let chrome = null;
if (!args.includes('--attach')) {
  fs.rmSync(PROFILE, { recursive: true, force: true });
  chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--disable-crash-reporter', '--disable-breakpad', '--no-first-run', '--disable-extensions',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
    '--window-size=1920,1080', 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  chrome.stderr.on('data', chunk => { chromeErr += String(chunk); });
  chrome.on('error', err => { chromeErr += String(err); });
  chrome.on('exit', code => { if (code && code !== 0) console.error('chrome exit', code, chromeErr.slice(-1500)); });
}

let ws;
const pending = new Map();
const events = [];
let msgId = 0;
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) throw new Error(`JS exception: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
  return res.result?.value;
}
async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  fs.writeFileSync(path.join(OUT, name), Buffer.from(res.data, 'base64'));
  console.log('shot', name);
}
async function viewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await sleep(450);
}
async function go(viewId, scrollSelector = null, offset = 18) {
  await evaluate(`activate(${JSON.stringify(viewId)})`);
  await sleep(500);
  if (scrollSelector) {
    await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(scrollSelector)}); if (!el) return false; const y = el.getBoundingClientRect().top + window.scrollY - ${offset}; window.scrollTo({ top: Math.max(0, y), left: 0, behavior: 'instant' }); return true; })()`);
    await sleep(650);
  }
}
function report(label, value) { console.log(`${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`); }

async function main() {
  let version;
  for (let i = 0; i < 60; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; }
    catch { await sleep(250); }
  }
  if (!version) throw new Error('DevTools endpoint unavailable: ' + chromeErr.slice(-1200));
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = targets.find(t => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
  ws.addEventListener('message', event => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error))); else p.resolve(msg.result);
    } else if (msg.method) events.push(msg);
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await viewport(1920, 1080);
  await send('Page.navigate', { url: URL });
  await sleep(3200);
  await evaluate('document.fonts.ready.then(() => true)');
  await sleep(350);

  report('target', TARGET);
  report('title', await evaluate('document.title'));
  report('font-manrope', await evaluate(`document.fonts.check('16px Manrope')`));
  const initial = await evaluate(`JSON.stringify({
    active: document.querySelector('.view.is-active')?.dataset.view,
    views: document.querySelectorAll('.view').length,
    people: document.querySelectorAll('.crew-card').length,
    projects: document.querySelectorAll('.project-card').length,
    awards: document.querySelectorAll('.award').length,
    stories: document.querySelectorAll('.story-card').length,
    achievementsTotal: document.querySelectorAll('.ach-card').length,
    projectCards: [...document.querySelectorAll('.project-card')].map(x => x.dataset.project),
    metrics: [...document.querySelectorAll('#view-team .kpi-main .big-number, #view-team .kpi-people .big-number, #view-team .kpi-horseshoes .big-number, #view-team .kpi-barriers .big-number')].map(x => x.textContent.trim()),
    overflow: document.documentElement.scrollWidth - innerWidth
  })`);
  report('initial', initial);

  // Natural reveal: before scrolling the below-fold blocks are waiting for IntersectionObserver.
  report('reveal-before-scroll', await evaluate(`JSON.stringify({visible:[...document.querySelectorAll('#view-team .reveal')].filter(x=>x.classList.contains('is-visible')).length,total:document.querySelectorAll('#view-team .reveal').length})`));
  await evaluate(`document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'))`);
  await viewport(1920, 1080);
  await go('team');
  await shot('01-team-hero.png');
  await go('team', '#pulse');
  await shot('02-team-dashboard.png');
  await go('team', '#crew');
  await shot('03-team-crew.png');
  await go('team', '#projects');
  await shot('04-team-projects.png');
  await go('team', '#timeline');
  await shot('05-team-timeline.png');
  await go('team', '#barriers');
  await shot('06-team-barriers.png');

  // Interaction: chart slice + legend filter.
  await go('team', '#pulse');
  const chartResult = await evaluate(`(() => {
    const s = document.getElementById('activityPerson');
    s.value = 'p03'; s.dispatchEvent(new Event('change', { bubbles: true }));
    const nonzero = [...document.querySelectorAll('#activityChart .ac-col:not(.is-zero)')].map(x => x.querySelector('.ac-month').textContent);
    const insight = document.getElementById('activityInsight').textContent;
    s.value = 'all'; s.dispatchEvent(new Event('change', { bubbles: true }));
    return JSON.stringify({nonzero, insight, restored: document.querySelectorAll('#activityChart .ac-col:not(.is-zero)').length});
  })()`);
  report('chart-slice', chartResult);
  const filterResult = await evaluate(`(() => {
    document.querySelector('.legend-btn[data-filter-state="done"]').click();
    const visible = [...document.querySelectorAll('#projectGrid .project-card')].map(x => x.dataset.project);
    const activeFilter = document.querySelector('#projectFilters .filter-btn.is-active')?.textContent.trim();
    const scrollYAfterLegend = Math.round(window.scrollY);
    setProjectFilter('all');
    return JSON.stringify({visible, activeFilter, cardsAfterReset: document.querySelectorAll('#projectGrid .project-card').length, scrollYAfterLegend});
  })()`);
  report('project-filter', filterResult);
  await sleep(550);
  await shot('07-team-dashboard-scrolled-projects.png');

  // Profiles.
  await go('p03');
  await shot('08-profile-ruslan-hero.png');
  await go('p03', '#profile-p03');
  await shot('09-profile-ruslan-dashboard.png');
  await go('p03', '#achievements-p03');
  await shot('10-profile-ruslan-achievements.png');
  await go('p03', '#storyline-p03');
  await shot('11-profile-ruslan-timeline.png');
  await go('p01');
  await shot('12-profile-andrey-hero.png');
  await go('p06');
  await shot('13-profile-ira-hero.png');
  report('p03-achievements', await evaluate(`document.querySelectorAll('#view-p03 .ach-card').length`));

  // New personal dashboards: portfolio projects, focus chart, filters and life outside work.
  report('profile-dashboards', await evaluate(`JSON.stringify({
    projects: document.querySelectorAll('#view-p03 .pf-card').length,
    filters: [...document.querySelectorAll('#view-p03 .pf-filter')].map(b => b.textContent.trim()),
    offtime: [...document.querySelectorAll('#view-p03 .offtime-card')].map(c => c.querySelector('.offtime-title').textContent),
    chartModes: document.querySelectorAll('#view-p03 .chart-switch-btn').length
  })`));
  await go('p03', '#projects-p03');
  await shot('27-profile-projects.png');
  await go('p03', '#profile-p03', 100);
  await evaluate(`document.querySelector('#view-p03 [data-chart-mode="projects"]').click()`);
  await sleep(500);
  report('profile-focus-chart', await evaluate(`JSON.stringify({title:document.querySelector('#view-p03 [data-profile-chart-title]').textContent, rows:[...document.querySelectorAll('#view-p03 .focus-row')].map(r => r.textContent.replace(/\\s+/g,' ').trim()), insight:document.querySelector('#view-p03 [data-profile-insight]').textContent})`));
  await shot('28-profile-focus-chart.png');
  await evaluate(`document.querySelector('#view-p03 [data-chart-mode="months"]').click()`);
  await go('p03', '#projects-p03');
  await evaluate(`document.querySelector('#view-p03 [data-pf-state="done"]').click()`);
  await sleep(500);
  report('profile-project-filter', await evaluate(`JSON.stringify({cards:[...document.querySelectorAll('#view-p03 .pf-card')].map(x => x.querySelector('.pf-name').textContent), active:document.querySelector('#view-p03 .pf-filter.is-active').textContent.trim()})`));
  await shot('29-profile-projects-filtered.png');
  await evaluate(`document.querySelector('#view-p03 [data-pf-state="all"]').click()`);
  await sleep(250);
  report('profile-project-filter-reset', await evaluate(`document.querySelectorAll('#view-p03 .pf-card').length`));
  await go('p03', '#offtime-p03');
  await shot('30-profile-offtime.png');
  await go('p01', '#offtime-p01');
  await shot('31-profile-offtime-andrey.png');

  // Personal stories.
  await go('personal');
  await shot('14-personal-hero.png');
  await go('personal', '#stories');
  await shot('15-personal-stories.png');

  // Finale.
  await go('final');
  await shot('16-final-hero.png');
  await go('final', '#awards');
  await shot('17-final-awards.png');
  await go('final', '.closing');
  await shot('18-final-closing.png');

  // Keyboard navigation.
  await go('team');
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { code:'ArrowRight', key:'ArrowRight', bubbles:true, cancelable:true }))`);
  await sleep(500);
  const afterArrow = await evaluate(`document.querySelector('.view.is-active')?.dataset.view`);
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { code:'Digit0', key:'0', bubbles:true, cancelable:true }))`);
  await sleep(400);
  const afterZero = await evaluate(`document.querySelector('.view.is-active')?.dataset.view`);
  report('keyboard', { afterArrow, afterZero });
  await evaluate(`document.getElementById('crewBtn').click()`);
  report('crew-menu-open', await evaluate(`document.getElementById('crewBtn').getAttribute('aria-expanded')`));
  await evaluate(`document.querySelector('#crewDropdown [data-goto="p08"]').click()`);
  await sleep(500);
  report('crew-menu-navigation', await evaluate(`JSON.stringify({view:document.querySelector('.view.is-active')?.dataset.view,expanded:document.getElementById('crewBtn').getAttribute('aria-expanded')})`));

  // Viewports + horizontal overflow checks for each view.
  const allViews = await evaluate(`JSON.stringify([...document.querySelectorAll('.view')].map(v => v.dataset.view))`);
  for (const [w, h, label] of [[1440, 900, '1440'], [1366, 768, '1366'], [390, 844, '390']]) {
    await viewport(w, h);
    const overflows = JSON.parse(await evaluate(`JSON.stringify(${allViews}.map(id => { activate(id); return [id, document.documentElement.scrollWidth - innerWidth]; }))`)).filter(([, n]) => n > 0);
    report('overflow-' + label, overflows.length ? overflows : 'none');
    await viewport(1920, 1080); // keep capture stable; set requested below
    await viewport(w, h);
    await go('team');
    if (w === 1440) {
      await shot('19-team-1440.png');
      await go('team', '#pulse'); await shot('20-dashboard-1440.png');
    } else if (w === 1366) {
      await shot('21-team-1366.png');
      await go('team', '#pulse'); await shot('22-dashboard-1366.png');
    } else {
      await shot('23-team-mobile.png');
      await go('team', '#pulse', 116); await shot('24-dashboard-mobile.png');
      await go('p03'); await shot('25-profile-mobile.png');
      await go('p03', '#projects-p03', 116); await shot('32-profile-projects-mobile.png');
      await go('p03', '#offtime-p03', 116); await shot('33-profile-offtime-mobile.png');
      await evaluate(`window.scrollBy({ top: 440, behavior: 'instant' })`); await sleep(300);
      await shot('34-profile-offtime-cards-mobile.png');
    }
    await viewport(1920, 1080);
  }
  await go('p03'); await viewport(1440, 900); await go('p03'); await shot('26-profile-1440.png'); await viewport(1920, 1080);

  report('images', await evaluate(`JSON.stringify({total:document.images.length, broken:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length, photosLeft:[...document.images].filter(i=>/\\.jpg(?:$|\\?)/.test(i.src)).length})`));
  const errors = events.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && ['error','warning'].includes(e.params?.entry?.level)));
  report('console-errors', errors.length ? errors.map(e => e.params?.entry?.text || e.params?.exceptionDetails?.exception?.description || e.params?.exceptionDetails?.text).slice(0, 8) : 'none');
  const failed = events.filter(e => e.method === 'Network.loadingFailed');
  report('network-failed', failed.length ? failed.map(e => e.params.errorText).slice(0, 5) : 'none');
  await send('Browser.close').catch(() => {});
  ws.close();
  if (chrome) chrome.kill();
}

main().catch(async err => {
  console.error(err);
  try { ws?.close(); } catch {}
  try { if (chrome) chrome.kill(); } catch {}
  process.exit(1);
});
