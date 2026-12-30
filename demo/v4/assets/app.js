/* ==========================================================================
   Год в галопе · v4
   Рендер из DATA / FEATURED / ART / AVATARS / COVERS / MEDIA из assets/data.js.
   Здесь только представление и интерактив — данные остаются в data.js.
   ========================================================================== */

const app = document.getElementById('app');
const PEOPLE_MAP = Object.fromEntries(people.map(p => [p.id, p]));
const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MONTHS_SHORT = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const MONTHS_NOM = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];

/* Цветовые роли участников: ярко, но у каждого свой характер. */
const PERSON_STYLE = {
  p01:{accent:'#d6ff3f', tint:'#efffc0'},
  p02:{accent:'#63e2ff', tint:'#daf8ff'},
  p03:{accent:'#ff8a4c', tint:'#ffe1d0'},
  p04:{accent:'#ff9ed2', tint:'#ffe0ef'},
  p05:{accent:'#ff7164', tint:'#ffe0db'},
  p06:{accent:'#f7b267', tint:'#ffe7ca'},
  p07:{accent:'#a996ff', tint:'#e9e4ff'},
  p08:{accent:'#59e6a8', tint:'#d5f9e8'},
  p09:{accent:'#ffd84a', tint:'#fff2bb'}
};
const styleOf = id => PERSON_STYLE[id] || {accent:'#d6ff3f', tint:'#efffc0'};

const STATUS_META = {
  done:{label:'Завершено', color:'#d6ff3f'},
  work:{label:'В работе', color:'#ff9b52'},
  live:{label:'Работают', color:'#63e2ff'}
};
const STATUS_KEYS = ['done','work'];
const TYPE_STYLE = {
  'Релиз':{bg:'#3155ff', fg:'#ffffff'},
  'CR':{bg:'#ff9b52', fg:'#111513'},
  'История':{bg:'#63e2ff', fg:'#111513'},
  'Эпик':{bg:'#a996ff', fg:'#111513'},
  'Баг':{bg:'#ff7498', fg:'#111513'},
  'Ошибка':{bg:'#ff7498', fg:'#111513'},
  'Задача':{bg:'#d6ff3f', fg:'#111513'},
  'Процесс':{bg:'#59e6a8', fg:'#111513'},
  'Помощь':{bg:'#ffd84a', fg:'#111513'}
};
const BARRIER_ACCENTS = ['#d6ff3f','#63e2ff','#ff9b52','#ff9ed2'];
const AWARD_COLORS = ['#d6ff3f','#63e2ff','#ff9ed2','#ffb86b','#a996ff','#ffd84a'];
const PROFILE_STATE_ORDER = ['done','work'];
const OFFTIME_KIND = {
  'Отпуск': {icon:'ic-route', bg:'var(--accent)'},
  'Хобби': {icon:'ic-heart', bg:'#63e2ff'},
  'Личный старт': {icon:'ic-flag-checkered', bg:'#ff9ed2'}
};

const state = { view:'team', activityPerson:'all', projectFilter:'all' };
/* team — общий отчёт; manager — автономный личный отчёт одного участника. */
const REPORT_MODE = window.REPORT_MODE === 'manager' ? 'manager' : 'team';
const SOLO_ID = window.REPORT_PERSON || null;
const SOLO_PERSON = REPORT_MODE === 'manager' && SOLO_ID ? PEOPLE_MAP[SOLO_ID] : null;

function plural(n, forms){
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (b === 1 && a !== 11) return forms[0];
  if (b >= 2 && b <= 4 && (a < 10 || a >= 20)) return forms[1];
  return forms[2];
}
function rarityKey(count){ return count === 1 ? 'gold' : count <= 4 ? 'silver' : 'bronze'; }
function rarityName(count){ return count === 1 ? 'золотая' : count <= 4 ? 'серебряная' : 'бронзовая'; }
function monthIndex(date){
  const name = String(date).trim().toLowerCase().split(/\s+/).pop();
  return MONTHS.indexOf(name);
}
function initials(name){ return String(name).trim().slice(0,1).toUpperCase(); }
function escapeHtml(value){
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function fmtHours(n){ n = Number(n) || 0; return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100).replace('.', ','); }
function photoCount(p){
  const a = (p.offtime || []).reduce((n,x) => n + (Array.isArray(x.photos) ? x.photos.length : 0), 0);
  const b = (p.lifeEvents || []).reduce((n,x) => n + (x && typeof x === 'object' && Array.isArray(x.photos) ? x.photos.length : 0), 0);
  return a + b;
}

const STATUS_COUNTS = {done:0, live:0, work:0};
projects.forEach(pr => { STATUS_COUNTS[pr.state] = (STATUS_COUNTS[pr.state] || 0) + 1; });
const TOTAL_PROJECTS = projects.length;
const TOTAL_KPI = people.reduce((sum,p) => sum + (p.kpi || []).length, 0);
const KPI_FILLED = people.filter(p => (p.kpi || []).length).length;
const MATRIX_KPI = people.reduce((sum,p) => sum + (p.kpi || []).filter(it => !it.custom).length, 0);
const CUSTOM_KPI_COUNT = TOTAL_KPI - MATRIX_KPI;
const KPI_FACTOR_COUNT = new Set(people.flatMap(p => (p.kpi || []).filter(it => !it.custom).map(it => it.num))).size;
const TASKS_FILLED = people.filter(p => p.taskStats).length;
const PERSONAL_FILLED = people.filter(p => p.personal).length;
const TIMELOG_FILLED = people.filter(p => p.timelog).length;
const TOTAL_TASKS = people.reduce((sum,p) => sum + (p.taskStats ? p.taskStats.total : 0), 0);
const TOTAL_CLOSED = people.reduce((sum,p) => sum + (p.taskStats ? p.taskStats.closed : 0), 0);
const TOTAL_PHOTOS = people.reduce((sum,p) => sum + photoCount(p), 0);
const TOTAL_TIMELOG_HOURS = people.reduce((sum,p) => sum + (p.timelog ? p.timelog.hours : 0), 0);
const TOTAL_ACH = TOTAL_KPI;
const MEME_GAME_META = DATA.memesGame || {};
const MEME_MAX_POINTS = (DATA.memes || []).reduce((sum,m) => sum + Number(m.points || 0), 0);
const MEME_TIME_LIMIT = Number(MEME_GAME_META.timeLimit) || 1800;
const MEME_WIN_PERCENT = Number(MEME_GAME_META.winPercent) || 60;
const MEME_WIN_THRESHOLD = MEME_MAX_POINTS * MEME_WIN_PERCENT / 100;
const MEME_GAME_STATE = {status:'idle',remaining:MEME_TIME_LIMIT,endsAt:0,timerId:null};

/* ---------- данные графиков ---------- */
function activityCounts(personId = 'all'){
  if (personId === 'all') return people.reduce((acc,p) => {
    if (p.taskStats) p.taskStats.monthly.forEach((n,i) => { acc[i] += n; });
    return acc;
  }, Array(12).fill(0));
  const p = PEOPLE_MAP[personId];
  return p && p.taskStats ? p.taskStats.monthly.slice() : Array(12).fill(0);
}
function activitySummary(personId = 'all'){
  const counts = activityCounts(personId);
  const total = counts.reduce((a,b) => a + b, 0);
  const max = Math.max(1, ...counts);
  const tops = counts.map((n,i) => n === max && n > 0 ? i : -1).filter(i => i >= 0);
  const p = personId === 'all' ? null : PEOPLE_MAP[personId];
  if (p && !p.taskStats) return `${p.name}: ${p.taskStatsNote || 'выгрузка авторских задач пока не заполнена'}`;
  if (total === 0) return `${p ? p.name + ': ' : 'Команда: '}закрытых задач в выгрузке пока нет`;
  if (personId === 'all') {
    return `${total} ${plural(total,['закрытая задача','закрытые задачи','закрытых задач'])} в выгрузках · пик — ${MONTHS_NOM[tops[0]]} (${max})`;
  }
  const label = tops.length === 1 ? `пик — ${MONTHS_NOM[tops[0]]}` : `активнее всего — ${tops.map(i => MONTHS_NOM[i]).join(', ')}`;
  return `${p.name}: ${total} ${plural(total,['закрытая задача','закрытые задачи','закрытых задач'])} · ${label}`;
}
function activityBars(personId = 'all'){
  const counts = activityCounts(personId);
  const max = Math.max(1, ...counts);
  return counts.map((n,i) => {
    const peak = n === max && n > 0;
    const h = n === 0 ? 0 : Math.max(8, Math.round(n / max * 100));
    const premiumMonth = i === 7 || i === 11;
    return `<div class="ac-col${peak ? ' is-peak' : ''}${n === 0 ? ' is-zero' : ''}" title="${MONTHS_NOM[i]}: ${n}">
      ${premiumMonth ? '<span class="ac-premium" aria-hidden="true">премия</span>' : ''}
      <span class="ac-value">${n || ''}</span>
      <span class="ac-track"><i class="ac-bar" style="--h:${h}%"></i></span>
      <span class="ac-month">${MONTHS_SHORT[i]}</span>
    </div>`;
  }).join('');
}

/* ---------- личный дашборд: фокус по проектам ---------- */
function profileFocusItems(p){
  if (!p.taskStats) return [];
  return p.taskStats.byProject.slice(0, 6).map(x => ({name:x.name, count:x.count}));
}
function profileFocusBars(p){
  const items = profileFocusItems(p);
  if (!items.length) return `<div class="focus-empty">${p.taskStats ? 'В выгрузке пока нет задач по проектам.' : (p.taskStatsNote || 'Выгрузка авторских задач пока не заполнена — данные ещё собираются.')}</div>`;
  const max = Math.max(1, ...items.map(x => x.count));
  return `<div class="focus-chart">${items.map((x,i) => `<div class="focus-row" title="${x.name}: ${x.count} ${plural(x.count,['задача','задачи','задач'])}">
    <span class="focus-rank">${String(i + 1).padStart(2,'0')}</span>
    <span class="focus-label">${x.name}</span>
    <span class="focus-track"><i style="--w:${Math.max(8, Math.round(x.count / max * 100))}%"></i></span>
    <b class="focus-value">${x.count}</b>
  </div>`).join('')}</div>`;
}
function profileFocusSummary(p){
  if (!p.taskStats) return `${p.name}: ${p.taskStatsNote || 'выгрузка авторских задач пока не заполнена'}`;
  const items = profileFocusItems(p);
  const total = p.taskStats.total;
  const closed = p.taskStats.closed;
  const top = items[0];
  const base = `${total} ${plural(total,['задача','задачи','задач'])} в выгрузке · ${closed} ${plural(closed,['закрыта','закрыты','закрыто'])}`;
  return `${base}${top ? ` · больше всего — ${top.name} (${top.count})` : ''}`;
}

/* ---------- личный дашборд: портфель проектов ---------- */
function profileStateCounts(p){
  const counts = {all:0, done:0, live:0, work:0};
  (p.projects || []).forEach(pr => {
    const s = PROFILE_STATE_ORDER.includes(pr.state) ? pr.state : 'work';
    counts[s]++; counts.all++;
  });
  return counts;
}
function profileProjectFilters(p){
  const counts = profileStateCounts(p);
  const opts = [{key:'all', label:'Все проекты', count:counts.all}]
    .concat(PROFILE_STATE_ORDER.map(key => ({key, label:STATUS_META[key].label, count:counts[key]})));
  return opts.map(o => `<button class="pf-filter${o.key === 'all' ? ' is-active' : ''}" type="button" data-pf-state="${o.key}" aria-pressed="${o.key === 'all'}">${o.label}<b>${o.count}</b></button>`).join('');
}
function profileProjectCard(pr, i, p){
  const state = PROFILE_STATE_ORDER.includes(pr.state) ? pr.state : 'work';
  const meta = STATUS_META[state];
  const results = pr.results || [];
  const tags = pr.tags || [];
  const done = pr.done || [];
  const description = pr.description || '';
  return `<article class="pf-card reveal" data-pf-card data-state="${state}" style="--delay:${i * 55}ms;--state-color:${meta.color}">
    <div class="pf-card-top"><span class="pf-card-idx">${pr.code ? '#' + pr.code : 'проект ' + String(i + 1).padStart(2,'0')}</span><span class="pf-state"><i></i>${pr.status || meta.label}</span></div>
    <h3 class="pf-name">${pr.name}</h3>
    <div class="pf-meta"><span>${pr.role || (pr.ownersRaw ? 'Ответственный' : '')}</span><span>${pr.period || ''}</span></div>
    ${pr.summary && !description ? `<p class="pf-desc">${pr.summary}</p>` : ''}
    ${done.length ? `<div class="pf-done"><div class="pf-done-title">Что сделано</div><ul>${done.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
    ${description ? `<div class="pf-done pf-done--text"><div class="pf-done-title">Результат по годовому отчёту</div><p class="pf-report-text">${description}</p></div>` : ''}
    ${results.length ? `<div class="pf-results">${results.map(r => `<div class="pf-result"><strong>${r.value}</strong><span>${r.label}</span></div>`).join('')}</div>` : ''}
    ${tags.length ? `<div class="pf-tags">${tags.map(t => `<span>#${t}</span>`).join('')}</div>` : ''}
  </article>`;
}
function profileProjectCards(p, filter = 'all'){
  const list = (p.projects || []).map((pr,i) => ({pr,i}))
    .filter(({pr}) => filter === 'all' || (PROFILE_STATE_ORDER.includes(pr.state) ? pr.state : 'work') === filter);
  if (!list.length) return `<div class="empty-state pf-empty">В этом статусе пока нет проектов — выбери другой.</div>`;
  return list.map(({pr,i}) => profileProjectCard(pr, i, p)).join('');
}
function renderProfileProjects(p){
  const total = (p.projects || []).length;
  const help = p.helpProjects || [];
  if (!total && help.length) return `<section class="section profile-projects profile-projects--help" id="projects-${p.id}">
    <div class="section-head section-head--compact">
      <div><span class="eyebrow"><span class="idx">командный вклад</span>в помощь коллегам</span><h2 class="display-title">Мой <em>вклад</em></h2></div>
      <p class="section-note">${p.projectsNote || 'Официальных проектов в портфеле пока нет — здесь помощь коллегам и вклад в общие задачи.'}</p>
    </div>
    <div class="help-projects">
      ${help.map((h,i) => `<article class="help-project reveal" style="--delay:${i * 45}ms">
        <div class="help-project-top"><span class="help-project-with">${h.with}</span><span class="help-project-mark">${symbol('ic-heart')}</span></div>
        <h3>${h.title}</h3>
        <p>${h.text}</p>
      </article>`).join('')}
    </div>
  </section>`;
  if (!total) return `<section class="section profile-projects" id="projects-${p.id}">
    <div class="section-head section-head--compact">
      <div><span class="eyebrow"><span class="idx">портфель</span>мои проекты</span><h2 class="display-title">Мой <em>портфель</em></h2></div>
      <p class="section-note">${p.projectsNote || 'В годовом отчёте УРИТ пока нет проектов, где этот участник указан ответственным.'}</p>
    </div>
    <div class="empty-panel"><div class="empty-panel-mark">${symbol('ic-route')}</div><div><h3>Портфель пока пуст</h3><p>${p.projectsEmptyText || p.projectsNote || 'В годовом отчёте УРИТ ещё нет проектов с этим ответственным. Если данные появятся — карточки проектов и фильтры заполнятся автоматически.'}</p></div></div>
  </section>`;
  const counts = profileStateCounts(p);
  const doneEnd = (counts.done / total * 360).toFixed(1);
  const liveEnd = ((counts.done + counts.live) / total * 360).toFixed(1);
  return `<section class="section profile-projects" id="projects-${p.id}">
    <div class="section-head section-head--compact">
      <div><span class="eyebrow"><span class="idx">портфель</span>мои проекты</span><h2 class="display-title">Мой <em>портфель</em></h2></div>
      <p class="section-note">${total} ${plural(total,['проект','проекта','проектов'])} в личном портфеле: что сделано и какой результат получился. Нажми на статус, чтобы отфильтровать проекты.</p>
    </div>
    <div class="pf-summary reveal">
      <div class="pf-donut" style="--a:${doneEnd}deg;--b:${liveEnd}deg" aria-hidden="true"><div class="pf-donut-center"><strong>${total}</strong><small>${plural(total,['проект','проекта','проектов'])}</small></div></div>
      <div class="pf-summary-copy">
        <div class="pf-summary-over">Статус портфеля</div>
        <h3>Проекты года в одном месте</h3>
        <div class="pf-filters" role="group" aria-label="Фильтр личных проектов по статусу">${profileProjectFilters(p)}</div>
      </div>
      <div class="pf-summary-note"><span>Нажми на статус —<br>покажу только такие проекты.</span><b>${counts.done}/${total}</b><small>доведено</small></div>
    </div>
    <div class="pf-grid" data-pf-grid="${p.id}" aria-live="polite">${profileProjectCards(p, 'all')}</div>
  </section>`;
}

/* ---------- личный дашборд: жизнь вне трассы ---------- */
function photoButton(ph, cls = 'photo-thumb'){
  const alt = escapeHtml(ph.alt || 'Фото из личного архива');
  const pos = ph.position ? ` style="object-position:${escapeHtml(ph.position)}"` : '';
  return `<button class="${cls}${ph.portrait ? ' ' + cls + '--portrait' : ''}" type="button" data-lightbox="${escapeHtml(ph.src)}" data-photo-caption="${alt}" aria-label="Открыть фото: ${alt}"><img src="${escapeHtml(ph.src)}" alt="${alt}" loading="lazy"${pos}></button>`;
}
function offtimeCard(item, i){
  const st = OFFTIME_KIND[item.kind] || OFFTIME_KIND['Хобби'];
  const isTrip = item.kind === 'Отпуск';
  const highlights = item.highlights || [];
  const tags = item.tags || [];
  const photos = item.photos || [];
  const hasFoot = highlights.length || (isTrip && item.days);
  return `<article class="offtime-card${isTrip ? ' offtime-card--trip' : ''} reveal" style="--kind-bg:${st.bg};--delay:${i * 60}ms">
    <div class="offtime-top">
      <span class="offtime-kind">${symbol(st.icon)}${item.kind}</span>
      ${item.dates ? `<span class="offtime-dates">${item.dates}</span>` : ''}
    </div>
    <h3 class="offtime-title">${item.title}</h3>
    ${item.place ? `<div class="offtime-place">${symbol('ic-route')}${item.place}</div>` : ''}
    <p class="offtime-story">${item.story || ''}</p>
    ${photos.length ? `<div class="offtime-gallery offtime-gallery--${photos.length === 1 ? 'single' : 'multi'}">${photos.map(ph => photoButton(ph, 'offtime-photo')).join('')}</div>` : ''}
    ${hasFoot ? `<div class="offtime-foot">
      <div class="offtime-highlights">${highlights.map(h => `<span>${h}</span>`).join('')}</div>
      ${isTrip && item.days ? `<span class="offtime-days"><strong>${item.days}</strong>${plural(item.days,['день','дня','дней'])}</span>` : ''}
    </div>` : ''}
    ${tags.length ? `<div class="offtime-tags">${tags.map(t => `<span>#${t}</span>`).join('')}</div>` : ''}
  </article>`;
}
function renderOfftime(p){
  const items = p.offtime || [];
  const life = (p.lifeEvents || []).map(x => typeof x === 'string' ? { text:x, photos:[] } : x);
  if (!items.length && !life.length) return `<section class="section offtime-section" id="offtime-${p.id}">
    <div class="offtime-band offtime-band--empty">
      <div class="offtime-head">
        <div><span class="eyebrow"><span class="idx">вне трассы</span>жизнь после работы</span><h2 class="display-title">Отдых <em>и хобби</em></h2></div>
      </div>
      <div class="empty-panel empty-panel--soft"><div class="empty-panel-mark">${symbol('ic-route')}</div><div><h3>Пока нет данных</h3><p>Личные события, поездки и хобби ещё не присланы. Как только информация появится, добавлю её в этот блок.</p></div></div>
    </div>
  </section>`;
  const trips = items.filter(x => x.kind === 'Отпуск');
  const days = trips.reduce((sum,x) => sum + (Number(x.days) || 0), 0);
  const totalStories = items.length + life.length;
  const totalPhotos = photoCount(p);
  const kpis = [];
  if (trips.length) kpis.push(`<div class="offtime-kpi"><strong>${trips.length}</strong><span>${plural(trips.length,['отпуск','отпуска','отпусков'])}</span></div>`);
  if (days > 0) kpis.push(`<div class="offtime-kpi"><strong>${days}</strong><span>${plural(days,['день','дня','дней'])} в отпуске</span></div>`);
  if (totalStories) kpis.push(`<div class="offtime-kpi"><strong>${totalStories}</strong><span>${plural(totalStories,['история','истории','историй'])}</span></div>`);
  if (totalPhotos) kpis.push(`<div class="offtime-kpi offtime-kpi--photos"><strong>${totalPhotos}</strong><span>фото из архива</span></div>`);
  return `<section class="section offtime-section" id="offtime-${p.id}">
    <div class="offtime-band">
      <div class="offtime-head">
        <div><span class="eyebrow"><span class="idx">вне трассы</span>жизнь после работы</span><h2 class="display-title">Отдых <em>и хобби</em></h2></div>
        <div class="offtime-kpis" aria-label="Итоги вне работы">${kpis.join('')}</div>
      </div>
      <div class="offtime-grid">${items.map(offtimeCard).join('')}</div>
      ${life.length ? `<div class="life-strip reveal">
        <div class="life-strip-head"><span>Личные события года</span><b>${life.length}</b></div>
        <ol class="life-list${life.some(x => (x.photos || []).length) ? ' life-list--photos' : ''}">${life.map((ev,i) => {
          const photos = ev.photos || [];
          return `<li class="life-item${photos.length ? ' has-photo' : ''}"><i class="life-index">${String(i + 1).padStart(2,'0')}</i><div class="life-entry"><span class="life-text">${ev.text || ''}</span>${photos.length ? `<div class="life-thumbs">${photos.map(ph => photoButton(ph, 'life-thumb')).join('')}</div>` : ''}</div></li>`;
        }).join('')}</ol>
      </div>` : ''}
    </div>
  </section>`;
}

/* ---------- SVG ---------- */
function symbol(name, cls = ''){
  return `<svg class="${cls}" aria-hidden="true"><use href="#${name}"></use></svg>`;
}
function achIcon(id){
  const iconId = ACH_ICON[id];
  const box = ICON_BOX[iconId] || '0 0 512 512';
  return `<svg viewBox="${box}" aria-hidden="true"><use href="#${iconId}"></use></svg>`;
}
function sparkline(counts){
  const w = 76, h = 28, max = Math.max(1, ...counts);
  const points = counts.map((n,i) => [i / (counts.length - 1) * w, h - 3 - n / max * (h - 8)]);
  const last = points[points.length - 1];
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${points.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"></polyline><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.7"></circle></svg>`;
}

/* ---------- shell helpers ---------- */
function avatarMini(p){
  return `<span class="mini-avatar" style="z-index:${10 - Number(p.num)}"><img src="${AVATARS[p.id]}" alt="" loading="eager"></span>`;
}
function personChip(id){
  const p = PEOPLE_MAP[id];
  if (!p) return '';
  const ps = styleOf(id);
  return `<button class="person-chip" type="button" data-goto="${id}" style="--accent:${ps.accent}" aria-label="Открыть профиль: ${p.name}, ${p.navSub}"><i>${p.num}</i>${p.name}</button>`;
}
function iconArrow(){ return '→'; }

/* ---------- team: hero ---------- */
function renderTicker(){
  const items = [
    `${TOTAL_PROJECTS} ${plural(TOTAL_PROJECTS,['проект','проекта','проектов'])} в годовом отчёте`,
    `${STATUS_COUNTS.done} завершено · ${STATUS_COUNTS.work} в работе`,
    `${TOTAL_KPI} личных достижений`,
    `${TOTAL_TASKS} задач в авторских выгрузках`,
    `${TOTAL_CLOSED} задач закрыто`,
    `${people.length} человек · один табун`,
    `${PERSONAL_FILLED === people.length ? 'все ' + people.length : PERSONAL_FILLED + ' из ' + people.length} рассказали о личном`,
    `${TASKS_FILLED} из ${people.length} выгрузок задач уже в отчёте`
  ];
  const group = `<div class="ticker-group">${items.map(t => `<span class="ticker-item"><i>✦</i>${t}</span>`).join('')}</div>`;
  return `<div class="ticker" aria-hidden="true"><div class="ticker-track">${group}${group}</div></div>`;
}
function renderHero(){
  const counts = activityCounts('all');
  return `<section class="hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <div class="hero-meta">
          <span class="hero-kicker"><i></i>${DATA.team.kicker}</span>
          <span class="hero-game"><b>2026</b> · итоги сезона</span>
        </div>
        <h1><span class="line line-1">Год</span><span class="line line-2">в галопе<span class="title-dot">.</span></span></h1>
        <p class="hero-lead">${DATA.team.lead}</p>
        <div class="hero-cta">
          <button class="btn btn-dark" type="button" data-scroll="pulse">Смотреть пульс года <span class="btn-ic">↓</span></button>
          <button class="btn btn-outline" type="button" data-scroll="projects">Проекты года <span>↘</span></button>
        </div>
        <div class="hero-proof">
          <div class="avatar-stack" aria-hidden="true">${people.map(avatarMini).join('')}</div>
          <div class="proof-copy"><strong>${people.length} человек · один табун</strong>Девять характеров, которые не сбавили темп</div>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="orbit"></div>
        <div class="blue-disc"></div>
        <div class="hero-photo">
          <img src="${MEDIA.team}" alt="">
          <span class="hero-photo-tag"><i></i>один табун · 2026</span>
        </div>
        <div class="hero-sticker"><svg viewBox="0 0 64 64"><use href="#horseshoe"></use></svg><strong>${people.length}</strong>лошадиных сил</div>
        <div class="hero-float">
          <small>Закрытые задачи · 2026</small>
          <div class="hf-line"><strong>${TOTAL_CLOSED} ${plural(TOTAL_CLOSED,['закрыта','закрыты','закрыто'])}</strong>${sparkline(counts)}</div>
          <div class="hf-sub">в авторских выгрузках команды</div>
        </div>
      </div>
    </div>
  </section>${renderTicker()}`;
}

/* ---------- team: pulse dashboard ---------- */
function renderActivityCard(){
  const options = `<option value="all"${state.activityPerson === 'all' ? ' selected' : ''}>вся команда</option>` + people.map(p => `<option value="${p.id}"${state.activityPerson === p.id ? ' selected' : ''}>${p.name} · ${p.navSub}</option>`).join('');
  return `<article class="card chart-card chart-activity reveal" style="--delay:90ms">
    <div class="chart-head">
      <div><div class="over">Задачи года</div><h3>Закрытые задачи по месяцам</h3></div>
      <label class="select-pill">срез <select id="activityPerson" aria-label="Выбрать участника для графика">${options}</select></label>
    </div>
    <div class="activity-chart" id="activityChart" role="img" aria-label="${activitySummary(state.activityPerson)}">${activityBars(state.activityPerson)}</div>
    <div class="chart-insight" id="activityInsight">${activitySummary(state.activityPerson)}</div>
  </article>`;
}
function renderStatusCard(){
  const total = TOTAL_PROJECTS;
  const doneEnd = (STATUS_COUNTS.done / total * 360).toFixed(1);
  const order = STATUS_KEYS;
  return `<article class="card chart-status reveal" style="--delay:130ms">
    <div class="chart-head"><div><div class="over">Портфель</div><h3>Статус проектов</h3></div></div>
    <div class="status-body">
      <div class="donut" style="--a:${doneEnd}deg;--b:${doneEnd}deg" aria-hidden="true"><div class="donut-center"><strong>${total}</strong><small>проектов</small></div></div>
      <div class="status-legend" aria-label="Фильтр проектов по статусу">
        ${order.map(key => {
          const meta = STATUS_META[key];
          const active = state.projectFilter === key;
          return `<button class="legend-btn${active ? ' is-active' : ''}" type="button" data-filter-state="${key}" data-jump-projects="1" aria-pressed="${active}"><i style="--c:${meta.color}"></i>${meta.label}<b>${STATUS_COUNTS[key]}</b></button>`;
        }).join('')}
      </div>
    </div>
    <div class="status-hint">${STATUS_COUNTS.done} завершено · ${STATUS_COUNTS.work} в работе. Нажми на статус — покажу проекты в портфеле.</div>
  </article>`;
}
function renderQuarterlyLabel(){
  return `янв — дек 2026`;
}
function renderPulse(){
  const mainCount = projects.filter(pr => pr.section === 'Основные задачи').length;
  const otherCount = TOTAL_PROJECTS - mainCount;
  return `<section class="section" id="pulse">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">01</span>дашборд</span><h2 class="display-title">Пульс <em>года</em></h2></div>
        <p class="section-note">Живая приборная панель сезона: проекты и задачи из рабочих файлов, личные достижения из матрицы, авторские карточки и данные, которые уже собраны.</p>
      </div>
      <div class="bento">
        <article class="card kpi-main reveal">
          <div class="kpi-deco">${symbol('ic-gauge-high')}</div>
          <div>
            <div class="card-label">Проектов в годовом отчёте</div>
            <div class="big-number">${TOTAL_PROJECTS}</div>
            <h3>проектов<br>в одном ритме</h3>
            <p class="kpi-desc">${STATUS_COUNTS.done} завершено и ${STATUS_COUNTS.work} в работе: ${mainCount} основных задач и ${otherCount} прочих — от Цифрового рубля и антифрода до Redmine, VK Teams и ИИ.</p>
          </div>
          <button class="card-link" type="button" data-filter-state="all" data-jump-projects="1"><span>Открыть портфель года</span><span>↗</span></button>
        </article>
        <article class="card kpi-people reveal" style="--delay:50ms">
          <div class="card-label">В команде</div>
          <div class="big-number">${people.length}</div>
          <h3>лошадиных сил</h3>
          <p>${people.length} человек, 1 табун</p>
          <div class="stack"><div class="avatar-stack" aria-hidden="true">${people.map(avatarMini).join('')}</div></div>
        </article>
        <article class="card kpi-horseshoes reveal" style="--delay:85ms">
          <div class="topline"><div class="card-label">Личные достижения</div><span class="sh-mark">${symbol('horseshoe')}</span></div>
          <div class="big-number">${TOTAL_KPI}</div>
          <h3>личных<br>достижений</h3>
          <div class="rarity-mini">
            <span><i style="--c:#ffd43b"></i><b>${KPI_FILLED}</b> из ${people.length} заполнили</span>
            <span><i style="--c:#a8b8ff"></i><b>${KPI_FACTOR_COUNT}</b> категорий</span>
            <span><i style="--c:#59e6a8"></i><b>${MATRIX_KPI}</b> из матрицы</span>
          </div>
        </article>
        <article class="card kpi-barriers reveal" style="--delay:120ms">
          <div class="card-label">Авторские задачи</div>
          <div class="big-number">${TOTAL_TASKS}</div>
          <h3>задач<br>в выгрузках</h3>
          <p>${TOTAL_CLOSED} закрыто · ${TASKS_FILLED} из ${people.length} менеджеров</p>
          <svg class="watermark" viewBox="0 0 448 512" aria-hidden="true"><use href="#ic-flag-checkered"></use></svg>
        </article>
        ${renderActivityCard()}
        ${renderStatusCard()}
      </div>
    </div>
  </section>`;
}

/* ---------- team: crew ---------- */
function renderCrewCard(p,i){
  const ps = styleOf(p.id);
  const first = p.stats[0];
  return `<button class="crew-card reveal" type="button" data-goto="${p.id}" style="--accent:${ps.accent};--tint:${ps.tint};--delay:${i * 45}ms" aria-label="Открыть личный дашборд: ${p.name}, ${p.role}">
    <span class="crew-top"><span class="crew-num">${p.num}</span><span class="crew-role">${p.navSub}</span></span>
    <span class="crew-main">
      <span class="crew-photo"><img src="${AVATARS[p.id]}" alt="" loading="lazy"></span>
      <span><span class="crew-name" style="display:block">${p.name}</span><span class="crew-rolefull" style="display:block">${p.role}</span></span>
    </span>
    <span class="crew-foot">
      <span><strong>${first.value}${first.suffix || ''}</strong><span class="crew-stat-label">${first.label}</span></span>
      <span class="crew-arrow" aria-hidden="true">↗</span>
    </span>
  </button>`;
}
function renderCrew(){
  return `<section class="section" id="crew">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">02</span>экипаж</span><h2 class="display-title">Девять <em>лошадиных сил</em></h2></div>
        <p class="section-note">У каждого — свой характер, стартовый номер и личный дашборд. Нажми на карточку, чтобы открыть его год.</p>
      </div>
      <div class="crew-grid">${people.map(renderCrewCard).join('')}</div>
    </div>
  </section>`;
}

/* ---------- team: projects ---------- */
function projectCard(pr,i){
  const lead = PEOPLE_MAP[pr.owners[0]] || people[0];
  const ps = styleOf(lead.id);
  const state = STATUS_KEYS.includes(pr.state) ? pr.state : 'work';
  const meta = STATUS_META[state];
  const owners = pr.owners.map(id => PEOPLE_MAP[id]).filter(Boolean);
  const coOwners = pr.coOwners || [];
  return `<article class="rpr-card reveal" data-rpr data-state="${state}" style="--accent:${ps.accent};--tint:${ps.tint};--delay:${Math.min(i,12) * 28}ms">
    <div class="rpr-top"><span class="rpr-code">${pr.code ? '#' + pr.code : pr.section}</span><span class="rpr-state" style="--state-color:${meta.color}"><i></i>${pr.status}</span></div>
    <h3 class="rpr-title">${pr.name}</h3>
    <p class="rpr-desc">${pr.summary || pr.description}</p>
    <div class="rpr-foot">
      <div class="rpr-owners">${owners.map(o => `<button class="rpr-owner" type="button" data-goto="${o.id}" aria-label="Открыть профиль: ${o.name}"><span class="owner-avatar"><img src="${AVATARS[o.id]}" alt="" loading="lazy"></span>${o.name}</button>`).join('')}${coOwners.map(name => `<span class="rpr-owner rpr-owner--plain">${escapeHtml(name)}</span>`).join('')}</div>
      <div class="rpr-tags">${(pr.tags || []).map(t => `<span>${t}</span>`).join('')}</div>
    </div>
  </article>`;
}
function projectCards(filter = state.projectFilter){
  const list = projects.map((pr,i) => ({pr,i})).filter(({pr}) => filter === 'all' || pr.state === filter);
  if (!list.length) return `<div class="empty-state">В этом статусе пока нет проектов — выбери другой фильтр.</div>`;
  return list.map(({pr,i}) => projectCard(pr,i)).join('');
}
function projectFilters(){
  const opts = [{key:'all', label:'Все проекты', count:TOTAL_PROJECTS}].concat(STATUS_KEYS.map(key => ({key, label:STATUS_META[key].label, count:STATUS_COUNTS[key]})));
  return opts.map(o => `<button class="filter-btn${state.projectFilter === o.key ? ' is-active' : ''}" type="button" data-filter-state="${o.key}" aria-pressed="${state.projectFilter === o.key}">${o.label}<span>${o.count}</span></button>`).join('');
}
function renderProjects(){
  return `<section class="section" id="projects">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">03</span>портфель</span><h2 class="display-title">Проекты <em>года</em></h2></div>
        <p class="section-note">${TOTAL_PROJECTS} ${plural(TOTAL_PROJECTS,['проект','проекта','проектов'])} годового отчёта УРИТ: ${STATUS_COUNTS.done} завершено, ${STATUS_COUNTS.work} в работе. Фильтруй по статусу и открывай профиль ответственного.</p>
      </div>
      <div class="filter-row" id="projectFilters" aria-label="Фильтр проектов по статусу">${projectFilters()}</div>
      <div class="rpr-grid" id="projectGrid">${projectCards(state.projectFilter)}</div>
    </div>
  </section>`;
}

/* ---------- timeline ---------- */
function renderEvent(e, i, withPeople){
  const ts = TYPE_STYLE[e.type] || TYPE_STYLE['Задача'];
  return `<article class="event-card reveal" style="--type-bg:${ts.bg};--type-fg:${ts.fg};--delay:${i * 45}ms">
    <div class="event-top"><span class="event-type">${e.type}</span><time class="event-date">${e.date}</time></div>
    <div class="event-project">${e.project}</div>
    <h3 class="event-title">${e.title}</h3>
    <p class="event-desc">${e.desc}</p>
    <div class="event-result"><span class="event-result-label">${e.resultLabel || 'Результат'}</span><strong>${e.result}</strong>${e.metric ? `<span class="event-metric">${e.metric}</span>` : ''}</div>
    ${withPeople && e.people && e.people.length ? `<div class="event-people">${e.people.map(personChip).join('')}</div>` : ''}
  </article>`;
}
function renderTimelineSection(){
  return `<section class="section" id="timeline">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">04</span>хронология</span><h2 class="display-title">Лента <em>забега</em></h2></div>
        <p class="section-note">${DATA.teamEvents.length} ${plural(DATA.teamEvents.length,['свежая закрытая задача','свежие закрытые задачи','свежих закрытых задач'])} — по одной от каждого, кто закрывал задачи в выгрузке. Листай вбок.</p>
      </div>
      <div class="timeline-scroller" tabindex="0" aria-label="Командные события года, горизонтальная лента"><div class="timeline-track">${DATA.teamEvents.map((e,i) => renderEvent(e,i,true)).join('')}</div></div>
    </div>
  </section>`;
}

/* ---------- списанные часы за весь год: раскрываемые записи ---------- */
function timelogDetail(row, cls = ''){
  const comment = row.comment ? `<div class="log-comment">${escapeHtml(row.comment)}</div>` : `<div class="log-comment log-comment--empty">Без комментария</div>`;
  return `<div class="log-body${cls ? ' ' + cls : ''}">
    <div class="log-task-detail"><small>На что списаны часы</small><strong>${escapeHtml(row.task)}</strong></div>
    <div class="log-facts">
      <span><small>Проект</small>${escapeHtml(row.project)}</span>
      <span><small>Дата</small>${escapeHtml(row.date)}</span>
      <span><small>Деятельность</small>${escapeHtml(row.activity)}</span>
      <span><small>Сотрудник</small>${escapeHtml(row.user)}</span>
    </div>
    <div class="log-comment-wrap"><div class="log-comment-label">Комментарий из выгрузки</div>${comment}</div>
    ${row.source ? `<div class="log-source">Источник: ${escapeHtml(row.source)}</div>` : ''}
  </div>`;
}
function timelogEntry(row){
  return `<details class="log-record" data-log-entry>
    <summary class="log-summary" aria-label="${fmtHours(row.hours)} ч — раскрыть, на что списаны часы">
      <span class="log-hours"><strong>${fmtHours(row.hours)}</strong><small>ч</small></span>
      <span class="log-toggle" aria-hidden="true">+</span>
    </summary>
    ${timelogDetail(row)}
  </details>`;
}
function renderTimelog(p){
  const t = p.timelog;
  const rows = (t && t.rows) || [];
  const hours = t ? Number(t.hours) || 0 : 0;
  const note = rows.length
    ? `В файле трудозатрат — ${rows.length} ${plural(rows.length,['запись','записи','записей'])} на ${fmtHours(hours)} ч. Пока видно только число часов: раскрой карточку, чтобы узнать, на что они списаны.`
    : 'В выгрузке трудозатрат за год — 0 ч. Раскрой карточку, чтобы убедиться.';
  return `<section class="section timelog-section" id="timelog-${p.id}">
    <div class="section-head section-head--compact">
      <div><span class="eyebrow"><span class="idx">трудозатраты</span>списанные часы за весь год</span><h2 class="display-title">Списанные часы <em>за весь год</em></h2></div>
      <p class="section-note">${note}</p>
    </div>
    <details class="log-record log-record--year reveal" data-year-log>
      <summary class="log-summary year-log-summary" aria-label="${fmtHours(hours)} ч — раскрыть подробности">
        <span class="log-hours"><strong>${fmtHours(hours)}</strong><small>ч</small></span>
        <span class="log-toggle" aria-hidden="true">+</span>
      </summary>
      ${rows.length ? rows.map(r => timelogDetail(r, 'year-log-entry')).join('') : '<div class="log-body year-log-empty"><strong>0 часов за весь год.</strong><span>За целый год — ни одного списанного часа. Совсем ничего.</span></div>'}
    </details>
  </section>`;
}

/* ---------- team: что уже собрано из данных ---------- */
function renderCoverage(){
  const noTasks = people.filter(p => !p.taskStats).map(p => p.name);
  const noKpi = people.filter(p => !(p.kpi || []).length).map(p => p.name);
  const shortName = p => p.id === 'p05' ? 'Ира Лободина' : p.id === 'p06' ? 'Ира Фролова' : p.name;
  const noPersonal = people.filter(p => !(p.offtime || []).length && !(p.lifeEvents || []).length).map(p => p.name);
  const yesPersonal = people.filter(p => (p.offtime || []).length || (p.lifeEvents || []).length).map(shortName);
  const noTimelog = people.filter(p => !p.timelog).map(p => p.name);
  const logRows = people.flatMap(p => (p.timelog && p.timelog.rows) ? p.timelog.rows : []);
  const timelogExtra = logRows.length ? `<details class="coverage-log">
    <summary><span>Раскрыть, куда списаны часы за весь год</span><b>${logRows.length} ${plural(logRows.length,['запись','записи','записей'])} · ${fmtHours(TOTAL_TIMELOG_HOURS)} ч</b></summary>
    <div class="coverage-log-list">${logRows.map(r => timelogEntry(r)).join('')}</div>
  </details>` : '';
  const cards = [
    {num:'01', title:'Авторские задачи', text:`${TOTAL_TASKS} задач, ${TOTAL_CLOSED} закрыто. Выгрузки загружены по ${TASKS_FILLED} из ${people.length} менеджеров.${noTasks.length ? ` Задачи из Redmine не выгружались: ${noTasks.join(', ')} (файл пустой).` : ''}`, foot:`${TASKS_FILLED} / ${people.length} · выгрузки задач`, filled:TASKS_FILLED, color:'#d6ff3f'},
    {num:'02', title:'Личные достижения', text:`${MATRIX_KPI} ${plural(MATRIX_KPI,['факт','факта','фактов'])} вклада из матрицы эффективности${CUSTOM_KPI_COUNT ? ` + ${CUSTOM_KPI_COUNT} ${plural(CUSTOM_KPI_COUNT,['авторская карточка','авторские карточки','авторских карточек'])} о личном и командном вкладе` : ''}. Заполнили ${KPI_FILLED} из ${people.length}.${noKpi.length ? ` Пока нет: ${noKpi.join(', ')}.` : ''}`, foot:`${KPI_FILLED} / ${people.length} · матрица заполнена`, filled:KPI_FILLED, color:'#63e2ff'},
    {num:'03', title:'Личные события', text:noPersonal.length ? `Поездки, хобби и события прислали: ${yesPersonal.join(', ')}.${noPersonal.length ? ` Ждём ещё: ${noPersonal.join(', ')}.` : ''}${TOTAL_PHOTOS ? ` В историях уже ${TOTAL_PHOTOS} фото.` : ''}` : `Личные события прислали все ${people.length} участников.${TOTAL_PHOTOS ? ` В историях уже ${TOTAL_PHOTOS} фото.` : ''}`, foot:`${PERSONAL_FILLED} / ${people.length} · истории есть`, filled:PERSONAL_FILLED, color:'#ff9b52'},
    {num:'04', title:'Списанные часы за весь год', text:`В выгрузке всего ${logRows.length} ${plural(logRows.length,['запись','записи','записей'])} на ${fmtHours(TOTAL_TIMELOG_HOURS)} ч: у Иры Лободиной — 40 ч, у Ярослава — 1 ч.${noTimelog.length ? ' У остальных — 0&nbsp;ч.' : ''}`, foot:`${TIMELOG_FILLED} / ${people.length} · выгрузка неполная`, filled:TIMELOG_FILLED, color:'#ff9ed2', extra:timelogExtra}
  ];
  return `<section class="barriers-band" id="coverage">
    <div class="section-head">
      <div><span class="eyebrow eyebrow--light"><span class="idx">05</span>данные 2026</span><h2 class="display-title">Что уже <em>собрано</em></h2></div>
      <p class="section-note">Отчёт собран только из живых данных: годовой отчёт УРИТ, матрица личного вклада, авторские задачи и личные истории. Часть информации ещё в пути — блоки покажут её, как только она появится.</p>
    </div>
    <div class="barrier-grid">
      ${cards.map((c,i) => `<article class="barrier-card reveal" style="--accent:${c.color};--delay:${i * 60}ms">
        <div class="barrier-top"><span class="barrier-num">${c.num}</span><span class="barrier-arrow" aria-hidden="true">↗</span></div>
        <h3>${c.title}</h3><p>${c.text}</p>
        <div class="coverage-meter" aria-hidden="true"><i style="width:${(c.filled / people.length * 100).toFixed(0)}%"></i></div>
        <div class="barrier-result">${c.foot}</div>
        ${c.extra || ''}
      </article>`).join('')}
    </div>
  </section>`;
}
function renderTeamCta(){
  return `<section class="wrap"><div class="cta-banner reveal">
    <div class="cta-copy"><span class="eyebrow">дальше</span><h2>Год — это люди.</h2><p>Девять характеров, девять личных дашбордов и одна общая дистанция. Познакомься с каждым.</p></div>
    <div class="cta-actions"><button class="btn btn-lime" type="button" data-goto="personal">Личные события <span class="btn-ic">→</span></button><button class="btn btn-ghost-light" type="button" data-goto="final">К финалу <span>↗</span></button></div>
  </div></section>`;
}
function renderHumor(){
  const items = DATA.memes || [];
  if (!items.length) return '';
  const source = DATA.memesSource || {};
  const game = DATA.memesGame || {};
  const bonus = DATA.memesBonus;
  const palette = [
    ['#d6ff3f','#efffc0'], ['#63e2ff','#daf8ff'], ['#ff8a4c','#ffe1d0'],
    ['#ff9ed2','#ffe0ef'], ['#ffd84a','#fff2bb'], ['#ff7164','#ffe0db'],
    ['#a996ff','#e9e4ff'], ['#59e6a8','#d5f9e8'], ['#f7b267','#ffe7ca'],
    ['#3155ff','#dfe5ff']
  ];
  const bonusHtml = bonus ? `<details class="game-bonus reveal">
    <summary class="game-bonus-summary" aria-label="Бонусный раунд вне рейтинга — раскрыть ответ">
      <span class="game-bonus-star" aria-hidden="true">★</span>
      <span class="game-bonus-label">Бонус</span>
      <span class="game-bonus-note">вне рейтинга · нажми, когда ответ назван</span>
      <span class="game-slot-plus" aria-hidden="true">+</span>
    </summary>
    <div class="game-answer">
      <figure class="game-answer-picture"><img src="${bonus.image}" alt="${bonus.imageAlt || ''}" loading="eager"></figure>
      <div class="game-answer-copy">
        <span class="game-answer-kicker">${bonus.kicker}</span>
        <h3 class="game-answer-title">${bonus.title}</h3>
        <p class="game-answer-def">${bonus.definition}</p>
        <p class="game-answer-detail">${bonus.detail}</p>
        ${bonus.sources && bonus.sources.length ? `<p class="game-answer-sources">Источники: ${bonus.sources.map(s => `<a href="${s.url}" target="_blank" rel="noreferrer">${s.label}</a>`).join(' · ')}</p>` : ''}
      </div>
    </div>
  </details>` : '';
  return `<section class="section humor-section" id="humor" data-game-state="idle">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">04</span>юмор · игра</span><h2 class="display-title">Мемы <em>года</em></h2></div>
        <p class="section-note">Небольшая игра по принципу «Сто к одному» — только про мемы 2026 года. На табло 20 позиций из рейтинга «Медиалогии»: чем популярнее мем, тем меньше баллов. У самого частого — 10, у самого редкого — 1000.</p>
      </div>
      <div class="game-intro">
        <div class="game-intro-copy">
          <span class="game-badge">${game.title || '100 к 1 · игра наоборот'}</span>
          <h3 class="game-question">Вопрос: «${game.question || 'Назовите мем 2026 года'}»</h3>
          <p class="game-rule">Ведущий читает вопрос — игроки называют мемы. Если ответ есть на табло, ведущий нажимает на его позицию и раскрывает ответ. Чем реже мем, тем дороже: <b>10 баллов</b> за самый популярный и <b>1000</b> за самый редкий. Позиции расставлены по числу упоминаний — от первого места к двадцатому.</p>
          <p class="game-rule game-rule--timer">Нажми <b>«Старт»</b> — таймер пойдёт на <b>${MEME_TIME_LIMIT / 60} минут</b>. Игра завершается кнопкой <b>«Завершить игру»</b> или когда время выйдет. Победа — набрать <b>больше ${MEME_WIN_PERCENT}%</b> от максимума.</p>
          <div class="game-goal-row">
            <div class="game-goal-item"><span>Всего можно набрать</span><strong>${MEME_MAX_POINTS} баллов</strong></div>
            <div class="game-goal-item"><span>Порог победы · ${MEME_WIN_PERCENT}% от максимума</span><strong>больше ${Math.floor(MEME_WIN_THRESHOLD)} баллов</strong></div>
          </div>
          <div class="game-progress" aria-hidden="true"><div class="game-progress-track"><i data-meme-progress></i><span class="game-progress-mark" style="left:${MEME_WIN_PERCENT}%">${MEME_WIN_PERCENT}%</span></div></div>
        </div>
        <div class="game-hud">
          <div class="game-hud-cell game-hud-cell--timer"><b data-meme-timer>${Math.floor(MEME_TIME_LIMIT / 60)}:${String(MEME_TIME_LIMIT % 60).padStart(2,'0')}</b><span>на таймере</span></div>
          <div class="game-hud-cell"><b data-meme-found>0</b><span>из ${items.length} открыто</span></div>
          <div class="game-hud-cell"><b data-meme-bank>0</b><span>баллов в банке</span></div>
          <div class="game-hud-actions">
            <button type="button" class="game-btn game-btn--start" data-meme-start>Старт</button>
            <button type="button" class="game-btn game-btn--finish" data-meme-finish hidden>Завершить игру</button>
            <button type="button" class="game-reset" data-meme-reset hidden>Сбросить игру</button>
          </div>
        </div>
      </div>
      <div class="game-result" data-meme-result hidden role="status" aria-live="polite">
        <div class="game-result-copy">
          <span class="game-result-kicker" data-meme-result-kicker>Игра завершена</span>
          <h3 class="game-result-title" data-meme-result-title></h3>
          <p class="game-result-text" data-meme-result-text></p>
          <p class="game-result-extra" data-meme-result-extra hidden></p>
        </div>
        <div class="game-result-score"><b data-meme-result-bank>0</b><span>из ${MEME_MAX_POINTS} баллов</span><em data-meme-result-percent>0%</em></div>
      </div>
      <div class="game-board" aria-label="Игровое табло: 20 мемов 2026 года">
        ${items.map((m,i) => {
          const col = palette[i % palette.length];
          return `<details class="game-slot reveal" data-game-rank="${m.rank}" data-points="${m.points}" style="--slot:${col[0]};--slot-tint:${col[1]};--delay:${Math.min(i,12) * 24}ms">
            <summary class="game-slot-summary" aria-label="Позиция ${m.rank}. ${m.points} баллов. Нажмите, чтобы открыть ответ">
              <span class="game-slot-pos"><small>позиция</small>${String(m.rank).padStart(2,'0')}</span>
              <span class="game-slot-points"><b>${m.points}</b><small>баллов</small></span>
              <span class="game-slot-plus" aria-hidden="true">+</span>
            </summary>
            <div class="game-answer">
              <figure class="game-answer-picture"><img src="${m.image}" alt="${m.imageAlt || ''}" loading="eager"></figure>
              <div class="game-answer-copy">
                <span class="game-answer-kicker">позиция ${String(m.rank).padStart(2,'0')} · ${m.points} баллов</span>
                <h3 class="game-answer-title">${m.title}</h3>
                <p class="game-answer-mentions">${m.mentions} упоминаний · «Медиалогия»</p>
                <p class="game-answer-def">${m.definition}</p>
                <p class="game-answer-detail">${m.detail}</p>
              </div>
            </div>
          </details>`;
        }).join('')}
      </div>
      ${bonusHtml}
      <div class="game-foot">
        ${source.url ? `<p class="game-source">Позиции и число упоминаний: <a href="${source.url}" target="_blank" rel="noreferrer">«${source.label}», ${source.publisher}</a> · ${source.note}. Баллы — авторские, для игры: они не равны числу упоминаний.</p>` : ''}
      </div>
    </div>
  </section>`;
}

function renderTeam(){
  return renderHero() + renderPulse() + renderCrew() + renderProjects() + renderHumor() + renderTeamCta();
}

/* ---------- profile ---------- */
function renderVital(s,i){
  return `<article class="vital reveal" style="--delay:${i * 55}ms">
    <div class="vital-top"><span>показатель ${String(i + 1).padStart(2,'0')}</span><span class="vital-index">${i + 1}</span></div>
    <div><div class="vital-value">${s.value}${s.suffix ? `<small>${s.suffix}</small>` : ''}</div><div class="vital-label">${s.label}</div><div class="vital-note">${s.note}</div></div>
  </article>`;
}
const KPI_TONE = ['#d6ff3f','#63e2ff','#ff8a4c','#ff9ed2','#a996ff','#59e6a8','#ffd84a','#ff7164'];
function kpiCard(it,i){
  const custom = !!it.custom;
  const limit = 280;
  const long = it.text.length > limit;
  let excerpt = it.text;
  if (long) {
    let end = it.text.lastIndexOf(' ', limit);
    if (end < limit * 0.55) end = limit;
    excerpt = it.text.slice(0, end).replace(/[,\s;:.]+$/, '') + '…';
  }
  return `<article class="kcard${custom ? ' kcard--custom' : ''} reveal"${custom ? ' data-kpi-custom="true"' : ''} style="--kp-color:${KPI_TONE[i % KPI_TONE.length]};--delay:${Math.min(i,8) * 40}ms">
    <div class="kcard-top"><span class="kcard-num">${custom ? (it.num || '★') : String(it.num).padStart(2,'0')}</span><span class="kcard-tag">${it.label}</span><span class="kcard-icon">${symbol(it.icon)}</span></div>
    <p class="kcard-text">${excerpt}</p>
    ${long ? `<details class="kcard-full"><summary>Читать полностью</summary><p>${it.text}</p></details>` : ''}
  </article>`;
}
function renderKpiAchievements(p){
  const items = p.kpi || [];
  if (!items.length) return `<section class="section" id="achievements-${p.id}">
    <div class="section-head section-head--compact">
      <div><span class="eyebrow"><span class="idx">достижения</span>матрица личного вклада</span><h2 class="display-title">Личные <em>достижения</em></h2></div>
      <p class="section-note">Личные достижения ещё собираются: по этому участнику матрица пока не заполнена.</p>
    </div>
    <div class="empty-panel"><div class="empty-panel-mark">${symbol('horseshoe')}</div><div><h3>Достижения ещё собираются</h3><p>Информации о личных достижениях по этому участнику пока нет. Как только она появится, блок заполнится автоматически.</p></div></div>
  </section>`;
  const matrixCount = items.filter(it => !it.custom).length;
  const customCount = items.length - matrixCount;
  const sectionEyebrow = customCount ? 'личные достижения' : 'матрица личного вклада';
  const customTail = p.id === 'p02'
    ? `${customCount === 1 ? 'авторская карточка' : 'авторские карточки'} о сборке отчёта`
    : `${customCount} ${plural(customCount,['карточка','карточки','карточек'])} о командной помощи и вкладе в общие задачи`;
  const sectionNote = customCount
    ? `${matrixCount ? `${matrixCount} ${plural(matrixCount,['факт','факта','фактов'])} вклада из матрицы эффективности + ` : ''}${customTail}. ${matrixCount ? 'Тексты из матрицы и отдельная карточка автора.' : 'Собраны по рассказам команды; это не строки официальной матрицы и не выдуманные цифры.'}`
    : `${items.length} ${plural(items.length,['факт','факта','фактов'])} вклада из матрицы эффективности. Формулировки — из исходных данных участника.`;
  return `<section class="section" id="achievements-${p.id}">
    <div class="section-head section-head--compact">
      <div><span class="eyebrow"><span class="idx">достижения</span>${sectionEyebrow}</span><h2 class="display-title">Личные <em>достижения</em></h2></div>
      <p class="section-note">${sectionNote}</p>
    </div>
    <div class="kpi-grid">${items.map(kpiCard).join('')}</div>
  </section>`;
}
function renderProfile(p, options = {}){
  const solo = options.solo === true;
  const ps = styleOf(p.id);
  const idx = people.findIndex(x => x.id === p.id);
  const prev = people[(idx - 1 + people.length) % people.length];
  const next = people[(idx + 1) % people.length];
  const projectCount = (p.projects || []).length;
  const kpiItems = p.kpi || [];
  const kpiCount = kpiItems.length;
  const hasCustomKpi = kpiItems.some(it => it.custom);
  const rhythmNote = p.rhythmNote || [
    p.taskStats ? `${p.taskStats.total} ${plural(p.taskStats.total,['задача','задачи','задач'])} в выгрузке, ${p.taskStats.closed} ${plural(p.taskStats.closed,['закрыта','закрыты','закрыто'])}` : 'задачи из Redmine не выгружались',
    projectCount ? `${projectCount} ${plural(projectCount,['проект','проекта','проектов'])} в годовом отчёте` : 'проектов в годовом отчёте пока нет',
    `${kpiCount} ${plural(kpiCount,['достижение','достижения','достижений'])}`
  ].join(' · ');
  const taskEventCount = p.events.filter(e => !e.custom).length;
  const editorialEventCount = p.events.length - taskEventCount;
  let timelineNote;
  if (p.timelineNote) {
    timelineNote = p.timelineNote;
  } else if (p.events.length) {
    const parts = [];
    if (taskEventCount) parts.push(`${taskEventCount} ${plural(taskEventCount,['закрытая задача','закрытые задачи','закрытых задач'])} из авторской выгрузки`);
    if (editorialEventCount) parts.push(editorialEventCount === 1 ? 'рабочий эпизод из личного отчёта за 1-е полугодие 2026' : `${editorialEventCount} рабочих эпизода из личного отчёта`);
    const joined = parts.join(' · ');
    timelineNote = joined.charAt(0).toUpperCase() + joined.slice(1) + '. Листай вбок, чтобы пройти по событиям года.';
  } else {
    timelineNote = p.taskStats ? 'В авторской выгрузке пока нет закрытых задач.' : 'Задачи из Redmine не выгружались — как только появится выгрузка, здесь появятся закрытые задачи.';
  }
  const pStyle = `--accent:${ps.accent};--tint:${ps.tint}`;
  return `<div class="profile-view" data-person="${p.id}" style="${pStyle}">
  <section class="profile-hero">
    <div class="wrap profile-grid">
      <div class="profile-copy">
        <span class="profile-num-pill"><i></i>стартовый номер ${p.num}</span>
        <h1 class="profile-name">${p.name}</h1>
        <p class="profile-role">${p.role}${p.isLeader ? '<span class="role-tag">вожак табуна</span>' : ''}</p>
        <div class="breed-row"><span class="breed-pill">порода · ${p.breed}</span><span class="breed-pill"><span class="swatch" style="background:${p.coatHex}"></span>масть · ${p.coat}</span></div>
        <p class="breed-note">${p.breedNote}</p>
      </div>
      <div class="profile-art" aria-hidden="true">
        <span class="watermark">${p.num}</span><div class="orbit"></div><div class="disc"></div>
        <div class="profile-frame"><img src="${ART[p.id]}" alt=""></div>
        <div class="profile-sticker"><strong>${kpiCount || '—'}</strong>${kpiCount ? plural(kpiCount,['достижение','достижения','достижений']) : 'данные<br>собираются'}<br>${kpiCount ? (hasCustomKpi ? 'в личном зачёте' : 'в матрице') : ''}</div>
      </div>
    </div>
  </section>
  <div class="wrap">
    <div class="profile-vitals">${p.stats.map(renderVital).join('')}</div>
    <section class="section" id="profile-${p.id}">
      <div class="section-head section-head--compact">
        <div><span class="eyebrow"><span class="idx">личный дашборд</span>сезон 2026</span><h2 class="display-title">Ритм <em>года</em></h2></div>
        <p class="section-note">${rhythmNote}.</p>
      </div>
      <div class="profile-dash-grid">
        <article class="card chart-card profile-activity reveal">
          <div class="chart-head">
            <div><div class="over">График года</div><h3 data-profile-chart-title>Когда был мой темп</h3></div>
            <div class="chart-switch" role="group" aria-label="Вид графика">
              <button class="chart-switch-btn is-active" type="button" data-chart-mode="months" aria-pressed="true">Месяцы</button>
              <button class="chart-switch-btn" type="button" data-chart-mode="projects" aria-pressed="false">Проекты</button>
            </div>
          </div>
          <div class="activity-chart" data-profile-chart role="img" aria-label="${activitySummary(p.id)}">${activityBars(p.id)}</div>
          <div class="chart-insight" data-profile-insight>${activitySummary(p.id)}</div>
        </article>
        <blockquote class="quote-card quote-card--fact reveal" style="--delay:70ms">
          <div class="quote-mark" aria-hidden="true">✦</div>
          <p class="quote-text">${p.highlight.text}</p>
          <footer class="quote-foot"><i></i>${p.highlight.label} · ${p.fullName}</footer>
        </blockquote>
      </div>
    </section>
    ${renderProfileProjects(p)}
    ${renderKpiAchievements(p)}
    <section class="section" id="storyline-${p.id}">
      <div class="section-head section-head--compact">
        <div><span class="eyebrow"><span class="idx">хронология</span>лента дистанции</span><h2 class="display-title">Твои <em>повороты</em></h2></div>
        <p class="section-note">${timelineNote}</p>
      </div>
      ${p.events.length ? `<div class="timeline-scroller" tabindex="0" aria-label="События года, горизонтальная лента"><div class="timeline-track timeline-track--compact${p.events.length === 1 ? ' timeline-track--single' : ''}">${p.events.map((e,i) => renderEvent(e,i,false)).join('')}</div></div>` : `<div class="empty-panel empty-panel--soft"><div class="empty-panel-mark">${symbol('ic-flag-checkered')}</div><div><h3>Закрытых задач пока нет</h3><p>${p.taskStats ? 'В авторской выгрузке пока нет задач со статусом «Закрыто».' : (p.taskStatsNote || 'Авторская выгрузка задач по этому участнику пока не загружена.')}</p></div></div>`}
    </section>
    ${renderTimelog(p)}
    ${renderOfftime(p)}
    ${solo ? `<footer class="cta-banner solo-outro reveal">
      <div class="cta-copy"><span class="eyebrow">личный финиш · 2026</span><h2>${p.name},<br>твой год.</h2><p>Спасибо за этот забег. Дальше — только вперёд.</p></div>
      <div class="cta-actions"><a class="btn btn-lime" href="#view-manager">К началу <span class="btn-ic">↑</span></a></div>
    </footer>
    <div class="solo-credits">Иллюстрация — рисованная переработка <a href="https://github.com/twitter/twemoji" target="_blank" rel="noreferrer">Twemoji</a> (Twitter/X, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>). Шрифт Manrope — SIL OFL. Иконки — <a href="https://fontawesome.com/license/free" target="_blank" rel="noreferrer">Font Awesome Free 6.7.2</a>, CC BY 4.0, и собственная подкова проекта.</div>` : `<nav class="profile-pager" aria-label="Переход между участниками">
      <button class="pager-btn" type="button" data-goto="${prev.id}" aria-label="Предыдущий участник: ${prev.name}"><span class="pager-dot" style="background:${styleOf(prev.id).accent}">←</span><span><small>предыдущий</small>${prev.name} <span style="opacity:.5">· ${prev.navSub}</span></span></button>
      <button class="pager-home" type="button" data-goto="team">Все участники</button>
      <button class="pager-btn next" type="button" data-goto="${next.id}" aria-label="Следующий участник: ${next.name}"><span><small>следующий</small>${next.name} <span style="opacity:.5">· ${next.navSub}</span></span><span class="pager-dot" style="background:${styleOf(next.id).accent}">→</span></button>
    </nav>`}
  </div>
  </div>`;
}

/* ---------- personal stories ---------- */
function renderPersonalHero(){
  return `<section class="inner-hero" style="--hero-bg:#ff8a4c;--hero-fg:#111513;--hero-note:rgba(17,21,19,.72);--hero-disc:#3155ff;--sticker-bg:#3155ff;--sticker-fg:#ffffff">
    <div class="wrap inner-hero-grid">
      <div class="inner-hero-copy">
        <span class="pill pill--ink">вне трассы</span>
        <h1><span>Личные</span><span><em>истории.</em></span></h1>
        <p class="inner-hero-lead">Вне трассы, но в том же седле. Здесь только то, чем захотели поделиться.</p>
        <p class="inner-hero-note">Участие добровольное. Без рейтингов, цифр и шуток — просто человеческие истории, которые делают табун живым.</p>
        <div class="hero-cta"><button class="btn btn-dark" type="button" data-scroll="stories">Читать истории <span class="btn-ic">↓</span></button></div>
      </div>
      <div class="inner-art" aria-hidden="true">
        <div class="orbit"></div><div class="disc"></div>
        <div class="inner-photo"><img src="${MEDIA.personal}" alt=""></div>
        <div class="inner-sticker"><strong>${PERSONAL_FILLED}</strong>из ${people.length}<br>рассказали</div>
        <div class="inner-float"><small>Вне трассы</small><strong>То, что делает нас живыми</strong></div>
      </div>
    </div>
  </section>`;
}
function renderStoryCard(p,i){
  const ps = styleOf(p.id);
  const photos = photoCount(p);
  return `<button class="story-card reveal" type="button" data-goto="${p.id}" style="--accent:${ps.accent};--tint:${ps.tint};--delay:${i * 40}ms" aria-label="Открыть профиль: ${p.name}">
    <span class="story-head"><span class="story-avatar"><img src="${AVATARS[p.id]}" alt="" loading="lazy"></span><span><span class="story-name" style="display:block">${p.name}</span><span class="story-role" style="display:block">${p.role}</span></span></span>
    <span class="story-quote-mark" aria-hidden="true">“</span>
    <span class="story-text" style="display:block">${p.personal}</span>
    <span class="story-foot"><span>Личные события · ${p.num}${photos ? ` · ${photos} фото` : ''}</span><span class="story-arrow" aria-hidden="true">↗</span></span>
  </button>`;
}
function renderPersonal(){
  const stories = people.filter(p => p.personal);
  return `${renderPersonalHero()}
  <section class="section" id="stories">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">люди</span>вне работы</span><h2 class="display-title">Личные <em>события</em></h2></div>
        <p class="section-note">${stories.length === people.length ? `Все ${people.length} участников уже поделились${TOTAL_PHOTOS ? `, а в их историях — ${TOTAL_PHOTOS} фотографий` : ''}.` : `${stories.length} из ${people.length} уже поделились${TOTAL_PHOTOS ? `, а в их историях — ${TOTAL_PHOTOS} фотографий` : ''}. Остальные истории ещё собираются.`} Поездки, хобби и маленькие личные победы — то, из чего тоже складывается команда.</p>
      </div>
      <div class="stories-grid">${stories.map(renderStoryCard).join('')}</div>
      ${stories.length < people.length ? `<div class="stories-missing"><b>Ждём истории от:</b> ${people.filter(p => !p.personal).map(p => p.name).join(', ')}.</div>` : ''}
    </div>
  </section>`;
}

/* ---------- final ---------- */
function renderFinalHero(){
  return `<section class="inner-hero inner-hero--final" style="--sticker-bg:#ff8a4c;--sticker-fg:#111513">
    <div class="wrap inner-hero-grid">
      <div class="inner-hero-copy">
        <span class="pill" style="background:var(--lime);color:var(--ink)">Финал · 2026</span>
        <h1><span>Финишная</span><span><em>прямая.</em></span></h1>
        <p class="inner-hero-lead">Девять человек, ${TOTAL_PROJECTS} ${plural(TOTAL_PROJECTS,['проект','проекта','проектов'])} и один общий финиш.</p>
        <p class="inner-hero-note">Год собран из реальных отчётов, задач и историй. Ниже — карта данных: что уже есть по каждому менеджеру и что ещё в пути.</p>
        <div class="hero-cta"><button class="btn btn-lime" type="button" data-scroll="datamap">К карте данных <span class="btn-ic">↓</span></button><button class="btn btn-ghost-light" type="button" data-goto="personal">Личные истории <span>↗</span></button></div>
      </div>
      <div class="inner-art" aria-hidden="true">
        <div class="orbit"></div><div class="disc"></div>
        <div class="inner-photo"><img src="${MEDIA.final}" alt=""></div>
        <div class="inner-sticker"><strong>${TOTAL_PROJECTS}</strong>проектов<br>в отчёте</div>
        <div class="inner-float"><small>Данные 2026</small><strong>${people.length} участников · ${TASKS_FILLED} выгрузок</strong></div>
      </div>
    </div>
  </section>`;
}
function renderDataCard(p,i){
  const ps = styleOf(p.id);
  const ts = p.taskStats;
  const stories = (p.offtime || []).length + (p.lifeEvents || []).length;
  const row = (ok, label, val) => `<span class="dmap-row ${ok ? 'is-ok' : 'is-wait'}"><i></i><span>${label}</span><b>${val}</b></span>`;
  return `<button class="dmap-card reveal" type="button" data-goto="${p.id}" style="--accent:${ps.accent};--tint:${ps.tint};--delay:${i * 35}ms" aria-label="Открыть дашборд: ${p.fullName}">
    <span class="dmap-top"><span class="dmap-num">${p.num}</span><span class="dmap-avatar"><img src="${AVATARS[p.id]}" alt="" loading="lazy"></span></span>
    <span class="dmap-name">${p.fullName}</span><span class="dmap-role">${p.role}</span>
    <span class="dmap-list">
      ${row(!!ts, 'Задачи', ts ? `${ts.total} · ${ts.closed} закрыто` : 'не выгружались')}
      ${row((p.kpi || []).length > 0, 'Достижения', (p.kpi || []).length ? `${p.kpi.length} шт.` : 'пока нет')}
      ${row(stories > 0, 'Личные события', stories > 0 ? `${stories} шт.` : 'ещё не прислали')}
      ${row(!!p.timelog, 'Списанные часы', `${fmtHours(p.timelog ? p.timelog.hours : 0)} ч`)}
    </span>
    <span class="dmap-foot"><span>Открыть дашборд</span><b>→</b></span>
  </button>`;
}
function renderFinal(){
  const totalStories = people.reduce((sum,p) => sum + (p.offtime || []).length + (p.lifeEvents || []).length, 0);
  const credits = ART_CREDITS.map(c => {
    const license = c.licenseUrl ? `<a href="${c.licenseUrl}" target="_blank" rel="noreferrer">${c.license}</a>` : c.license;
    const title = c.url ? `<a href="${c.url}" target="_blank" rel="noreferrer">${c.title}</a>` : c.title;
    return `<li><strong>${c.role}:</strong> ${title} — ${c.author}, ${license}</li>`;
  }).join('');
  return `${renderFinalHero()}
  <section class="section" id="datamap">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">данные 2026</span>что уже есть</span><h2 class="display-title">Карта <em>данных</em></h2></div>
        <p class="section-note">${TOTAL_PROJECTS} ${plural(TOTAL_PROJECTS,['проект','проекта','проектов'])}, ${TOTAL_TASKS} задач, ${TOTAL_KPI} личных достижений и ${totalStories} личных историй. Нажми на карточку — откроется дашборд участника; серые строки показывают, чего ещё ждём.</p>
      </div>
      <div class="dmap-legend" aria-hidden="true"><span><i class="is-ok"></i>данные есть</span><span><i class="is-wait"></i>ещё собираются</span></div>
      <div class="dmap-grid">${people.map(renderDataCard).join('')}</div>
    </div>
  </section>
  <section class="closing reveal">
    <h2><span class="lime">${people.length} лошадиных сил</span><span class="sub">Одна команда.</span></h2>
    <p>Спасибо за год. Спасибо, что были в седле. Дальше — только вперёд.</p>
    <div class="lineup">${people.map(p => `<button class="lineup-person" type="button" data-goto="${p.id}" style="--accent:${styleOf(p.id).accent}" aria-label="Открыть профиль: ${p.name}"><span class="lineup-avatar"><img src="${AVATARS[p.id]}" alt="" loading="lazy"></span><span class="lineup-name">${p.name}</span><span class="lineup-num">№ ${p.num}</span></button>`).join('')}</div>
    <div class="closing-actions"><button class="btn btn-lime" type="button" data-goto="team">К началу <span class="btn-ic">↑</span></button><button class="btn btn-ghost-light" type="button" data-goto="personal">Личные истории <span>↗</span></button></div>
    <details class="photo-credits"><summary>Иллюстрации, источники и лицензии</summary><ul>${credits}</ul><small>Иллюстрации лошадей — рисованные векторные переработки Twemoji (Twitter/X, CC BY 4.0): изменены цвета и пропорции сцен, добавлены плакатные фоны, обложки и сюжеты. Шрифт Manrope — SIL OFL. Иконки — <a href="https://fontawesome.com/license/free" target="_blank" rel="noreferrer">Font Awesome Free 6.7.2</a>, CC BY 4.0, и собственная подкова проекта.<br>Источники живых данных: годовой отчёт УРИТ за 2026 год, матрица личного вклада сотрудников, выгрузки авторских задач, личные события и списанные часы из папки «Отчеты за 2026». Там, где данных пока нет, интерфейс честно показывает «ещё собирается».</small></details>
    <div class="credits">Год в галопе · живые данные 2026 · рисованные лошади</div>
  </section>`;
}

/* ---------- navigation / interactivity ---------- */
const VIEW_IDS = REPORT_MODE === 'manager' ? ['manager'] : ['team', ...people.map(p => p.id), 'personal', 'final'];

function crewOptions(){
  const host = document.getElementById('crewOptions');
  if (!host) return;
  host.innerHTML = people.map(p => {
    const ps = styleOf(p.id);
    return `<button class="crew-option" type="button" role="menuitem" data-goto="${p.id}" style="--accent:${ps.accent}"><span class="co-num">${p.num}</span><span class="co-copy"><strong>${p.name}</strong><small>${p.navSub}</small></span></button>`;
  }).join('');
}
function setCrewOpen(open){
  const menu = document.getElementById('crewMenu');
  const btn = document.getElementById('crewBtn');
  if (!menu || !btn) return;
  menu.classList.toggle('is-open', open);
  btn.setAttribute('aria-expanded', String(open));
}
function updateNav(){
  document.querySelectorAll('.mainnav .nav-btn[data-goto]').forEach(b => {
    const active = b.dataset.goto === state.view;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-current', active ? 'page' : 'false');
  });
  const crewActive = state.view.startsWith('p') && Boolean(PEOPLE_MAP[state.view]);
  const crewBtn = document.getElementById('crewBtn');
  if (crewBtn) crewBtn.classList.toggle('is-active', crewActive);
}
function viewTitle(id){
  if (id === 'manager') return SOLO_PERSON ? `${SOLO_PERSON.name} — ${SOLO_PERSON.navSub}` : 'Личный отчёт';
  if (id === 'team') return 'Обзор года';
  if (id === 'personal') return 'Личные старты';
  if (id === 'final') return 'Финал';
  const p = PEOPLE_MAP[id];
  return p ? `${p.name} — ${p.navSub}` : 'Год в галопе';
}
function revealIn(root){
  root.querySelectorAll('.reveal:not(.is-visible)').forEach(el => revealObserver.observe(el));
}
function activate(id, options = {}){
  if (!VIEW_IDS.includes(id)) id = REPORT_MODE === 'manager' ? 'manager' : 'team';
  state.view = id;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('is-active', v.dataset.view === id));
  updateNav();
  setCrewOpen(false);
  if (options.push !== false) {
    try { history.replaceState(null, '', '#' + id); } catch {}
  }
  document.title = `${viewTitle(id)} — Год в галопе`;
  window.scrollTo({ top:0, left:0, behavior:'auto' });
  const active = document.getElementById('view-' + id);
  if (active) requestAnimationFrame(() => revealIn(active));
  updateScrollProgress();
}
function scrollToId(id){
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block:'start' });
}
function updateActivity(personId){
  state.activityPerson = VIEW_IDS.includes(personId) || personId === 'all' ? personId : 'all';
  const chart = document.getElementById('activityChart');
  const insight = document.getElementById('activityInsight');
  if (chart) {
    chart.innerHTML = activityBars(state.activityPerson);
    chart.setAttribute('aria-label', activitySummary(state.activityPerson));
  }
  if (insight) insight.textContent = activitySummary(state.activityPerson);
}
function setProjectFilter(filter, options = {}){
  if (!['all','done','live','work'].includes(filter)) filter = 'all';
  state.projectFilter = filter;
  const grid = document.getElementById('projectGrid');
  const filters = document.getElementById('projectFilters');
  if (grid) {
    grid.innerHTML = projectCards(filter);
    requestAnimationFrame(() => revealIn(grid));
  }
  if (filters) filters.innerHTML = projectFilters();
  document.querySelectorAll('.legend-btn[data-filter-state]').forEach(btn => {
    const active = btn.dataset.filterState === filter;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  if (options.scroll) setTimeout(() => scrollToId('projects'), 30);
}
function setProfileProjectFilter(button){
  const view = button.closest('.profile-view');
  if (!view) return;
  const p = PEOPLE_MAP[view.dataset.person];
  const grid = view.querySelector('[data-pf-grid]');
  if (!p || !grid) return;
  const filter = button.dataset.pfState;
  grid.innerHTML = profileProjectCards(p, filter);
  grid.setAttribute('data-filter', filter);
  const group = button.closest('.pf-filters');
  if (group) group.querySelectorAll('[data-pf-state]').forEach(b => {
    const active = b.dataset.pfState === filter;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  requestAnimationFrame(() => revealIn(grid));
}
function setProfileChartMode(button){
  const view = button.closest('.profile-view');
  if (!view) return;
  const p = PEOPLE_MAP[view.dataset.person];
  const chart = view.querySelector('[data-profile-chart]');
  if (!p || !chart) return;
  const mode = button.dataset.chartMode === 'projects' ? 'projects' : 'months';
  chart.classList.toggle('activity-chart--focus', mode === 'projects');
  chart.innerHTML = mode === 'projects' ? profileFocusBars(p) : activityBars(p.id);
  const summary = mode === 'projects' ? profileFocusSummary(p) : activitySummary(p.id);
  chart.setAttribute('aria-label', summary);
  const insight = view.querySelector('[data-profile-insight]');
  if (insight) insight.textContent = summary;
  const title = view.querySelector('[data-profile-chart-title]');
  if (title) title.textContent = mode === 'projects' ? 'Фокус по проектам' : 'Когда был мой темп';
  view.querySelectorAll('[data-chart-mode]').forEach(b => {
    const active = b.dataset.chartMode === mode;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });
}
let scrollTicking = false;
function updateScrollProgress(){
  const root = document.documentElement;
  const max = root.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  const bar = document.getElementById('scrollProgress');
  if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
}
function toggleFullscreen(){
  try {
    if (!document.fullscreenElement) {
      const request = document.documentElement.requestFullscreen?.();
      if (request && request.catch) request.catch(() => {});
    } else {
      const exit = document.exitFullscreen?.();
      if (exit && exit.catch) exit.catch(() => {});
    }
  } catch {}
}
function ensurePhotoLightbox(){
  let dialog = document.getElementById('photoLightbox');
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.id = 'photoLightbox';
  dialog.className = 'photo-lightbox';
  dialog.setAttribute('aria-label', 'Просмотр фотографии');
  dialog.innerHTML = '<div class="photo-lightbox-inner"><button type="button" class="photo-lightbox-close" aria-label="Закрыть фото">×</button><img class="photo-lightbox-img" src="" alt=""><div class="photo-lightbox-caption"></div></div>';
  document.body.appendChild(dialog);
  dialog.addEventListener('click', ev => { if (ev.target === dialog) dialog.close(); });
  dialog.querySelector('.photo-lightbox-close').addEventListener('click', () => dialog.close());
  return dialog;
}
function openPhotoLightbox(src, caption){
  const dialog = ensurePhotoLightbox();
  const img = dialog.querySelector('.photo-lightbox-img');
  img.src = src;
  img.alt = caption || 'Фото из личного архива';
  dialog.querySelector('.photo-lightbox-caption').textContent = caption || '';
  if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); }
  else dialog.setAttribute('open', '');
}

let revealObserver;
function renderAll(){
  revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold:0.06, rootMargin:'0px 0px -24px 0px' });
  if (REPORT_MODE === 'manager' && SOLO_PERSON) {
    app.innerHTML = `<section class="view is-active" data-view="manager" id="view-manager">${renderProfile(SOLO_PERSON, { solo:true })}</section>`;
    return;
  }
  app.innerHTML = `<section class="view" data-view="team" id="view-team">${renderTeam()}</section>` +
    people.map(p => `<section class="view" data-view="${p.id}" id="view-${p.id}">${renderProfile(p)}</section>`).join('') +
    `<section class="view" data-view="personal" id="view-personal">${renderPersonal()}</section>` +
    `<section class="view" data-view="final" id="view-final">${renderFinal()}</section>`;
  crewOptions();
}

renderAll();
const initialId = location.hash.replace(/^#\/?/,'');
activate(REPORT_MODE === 'manager' && SOLO_PERSON ? 'manager' : (VIEW_IDS.includes(initialId) ? initialId : 'team'), { push:false });
revealIn(app);

document.addEventListener('click', e => {
  const memeStart = e.target.closest('[data-meme-start]');
  if (memeStart) {
    e.preventDefault();
    startMemeGame();
    return;
  }
  const memeFinish = e.target.closest('[data-meme-finish]');
  if (memeFinish) {
    e.preventDefault();
    finishMemeGame(false);
    return;
  }
  const memeReset = e.target.closest('[data-meme-reset]');
  if (memeReset) {
    e.preventDefault();
    resetMemeGame();
    return;
  }
  const memeSummary = e.target.closest('#humor details.game-slot > summary, #humor details.game-bonus > summary');
  if (memeSummary && MEME_GAME_STATE.status !== 'running') {
    e.preventDefault();
    return;
  }
  const photoTrigger = e.target.closest('[data-lightbox]');
  if (photoTrigger) {
    e.preventDefault();
    openPhotoLightbox(photoTrigger.dataset.lightbox, photoTrigger.dataset.photoCaption || '');
    return;
  }
  const crewToggle = e.target.closest('#crewBtn');
  if (crewToggle) {
    const open = !document.getElementById('crewMenu').classList.contains('is-open');
    setCrewOpen(open);
    return;
  }
  if (!e.target.closest('#crewMenu')) setCrewOpen(false);

  const profileFilterBtn = e.target.closest('[data-pf-state]');
  if (profileFilterBtn) {
    setProfileProjectFilter(profileFilterBtn);
    return;
  }
  const chartModeBtn = e.target.closest('[data-chart-mode]');
  if (chartModeBtn) {
    setProfileChartMode(chartModeBtn);
    return;
  }
  const filterBtn = e.target.closest('[data-filter-state]');
  if (filterBtn) {
    setProjectFilter(filterBtn.dataset.filterState, { scroll:filterBtn.hasAttribute('data-jump-projects') });
    return;
  }
  const goto = e.target.closest('[data-goto]');
  if (goto) {
    e.preventDefault();
    setCrewOpen(false);
    activate(goto.dataset.goto);
    return;
  }
  const scrollBtn = e.target.closest('[data-scroll]');
  if (scrollBtn) {
    e.preventDefault();
    scrollToId(scrollBtn.dataset.scroll);
  }
});

function memeBankData(){
  const slots = [...document.querySelectorAll('#humor details.game-slot')];
  const open = slots.filter(d => d.open);
  const bank = open.reduce((sum,d) => sum + Number(d.dataset.points || 0), 0);
  const percent = MEME_MAX_POINTS ? bank / MEME_MAX_POINTS * 100 : 0;
  return {slots,open,bank,percent};
}
function formatMemeClock(seconds){
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`;
}
function updateMemeTimer(){
  const el = document.querySelector('[data-meme-timer]');
  if (el) el.textContent = formatMemeClock(MEME_GAME_STATE.remaining);
}
function updateMemeGameUI(){
  const root = document.getElementById('humor');
  if (!root) return;
  root.dataset.gameState = MEME_GAME_STATE.status;
  const start = root.querySelector('[data-meme-start]');
  const finish = root.querySelector('[data-meme-finish]');
  const reset = root.querySelector('[data-meme-reset]');
  if (start) {
    start.hidden = MEME_GAME_STATE.status === 'running';
    start.textContent = MEME_GAME_STATE.status === 'finished' ? 'Играть ещё' : 'Старт';
  }
  if (finish) finish.hidden = MEME_GAME_STATE.status !== 'running';
  if (reset) reset.hidden = MEME_GAME_STATE.status === 'idle';
  updateMemeTimer();
}
function updateMemeBank(){
  const {open,bank,percent} = memeBankData();
  const found = document.querySelector('[data-meme-found]');
  const bankEl = document.querySelector('[data-meme-bank]');
  const progress = document.querySelector('[data-meme-progress]');
  if (found) found.textContent = open.length;
  if (bankEl) bankEl.textContent = bank;
  if (progress) progress.style.width = `${Math.min(100,percent)}%`;
}
function resetMemeGame(){
  if (MEME_GAME_STATE.timerId) { clearInterval(MEME_GAME_STATE.timerId); MEME_GAME_STATE.timerId = null; }
  MEME_GAME_STATE.status = 'idle';
  MEME_GAME_STATE.remaining = MEME_TIME_LIMIT;
  MEME_GAME_STATE.endsAt = 0;
  document.querySelectorAll('#humor details').forEach(d => { d.open = false; });
  const result = document.querySelector('[data-meme-result]');
  if (result) { result.hidden = true; result.classList.remove('is-win','is-lose'); }
  updateMemeBank();
  updateMemeGameUI();
}
function tickMemeGame(){
  if (MEME_GAME_STATE.status !== 'running') return;
  MEME_GAME_STATE.remaining = Math.max(0, (MEME_GAME_STATE.endsAt - Date.now()) / 1000);
  updateMemeTimer();
  if (MEME_GAME_STATE.remaining <= 0) finishMemeGame(true);
}
function startMemeGame(){
  if (!document.getElementById('humor')) return;
  if (MEME_GAME_STATE.timerId) { clearInterval(MEME_GAME_STATE.timerId); MEME_GAME_STATE.timerId = null; }
  document.querySelectorAll('#humor details').forEach(d => { d.open = false; });
  const result = document.querySelector('[data-meme-result]');
  if (result) { result.hidden = true; result.classList.remove('is-win','is-lose'); }
  MEME_GAME_STATE.status = 'running';
  MEME_GAME_STATE.remaining = MEME_TIME_LIMIT;
  MEME_GAME_STATE.endsAt = Date.now() + MEME_TIME_LIMIT * 1000;
  updateMemeBank();
  updateMemeGameUI();
  MEME_GAME_STATE.timerId = setInterval(tickMemeGame,250);
}
function finishMemeGame(auto){
  if (MEME_GAME_STATE.status !== 'running') return;
  if (MEME_GAME_STATE.timerId) { clearInterval(MEME_GAME_STATE.timerId); MEME_GAME_STATE.timerId = null; }
  MEME_GAME_STATE.remaining = auto ? 0 : Math.max(0, (MEME_GAME_STATE.endsAt - Date.now()) / 1000);
  MEME_GAME_STATE.status = 'finished';
  const {open,bank,percent} = memeBankData();
  const win = bank > MEME_WIN_THRESHOLD;
  const result = document.querySelector('[data-meme-result]');
  if (result) {
    result.hidden = false;
    result.classList.toggle('is-win',win);
    result.classList.toggle('is-lose',!win);
    result.querySelector('[data-meme-result-kicker]').textContent = `${auto ? 'Время вышло' : 'Игра завершена'} · открыто ${open.length} из ${memeBankData().slots.length}`;
    result.querySelector('[data-meme-result-title]').textContent = win ? MEME_GAME_META.winTitle : MEME_GAME_META.loseTitle;
    result.querySelector('[data-meme-result-text]').textContent = win ? MEME_GAME_META.winText : MEME_GAME_META.loseText;
    const extra = result.querySelector('[data-meme-result-extra]');
    const extraText = win ? (MEME_GAME_META.winExtra || '') : '';
    extra.textContent = extraText;
    extra.hidden = !extraText;
    result.querySelector('[data-meme-result-bank]').textContent = bank;
    result.querySelector('[data-meme-result-percent]').textContent = `${percent.toFixed(1).replace('.0','')}%`;
  }
  updateMemeBank();
  updateMemeGameUI();
  if (result && !result.hidden) {
    requestAnimationFrame(() => result.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}));
  }
}
updateMemeBank();
updateMemeGameUI();
document.addEventListener('toggle', e => {
  if (e.target && e.target.matches && e.target.matches('#humor details.game-slot')) updateMemeBank();
}, true);

document.addEventListener('change', e => {
  if (e.target && e.target.id === 'activityPerson') updateActivity(e.target.value);
});

document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog.photo-lightbox[open]')) return;
  if (e.key === 'Escape') { setCrewOpen(false); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const a = document.activeElement;
  const tag = a && a.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
  if (REPORT_MODE === 'manager') {
    if (e.code === 'KeyF') { e.preventDefault(); toggleFullscreen(); }
    return;
  }
  if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
    const i = VIEW_IDS.indexOf(state.view);
    const d = e.code === 'ArrowRight' ? 1 : -1;
    e.preventDefault();
    activate(VIEW_IDS[(i + d + VIEW_IDS.length) % VIEW_IDS.length]);
  } else if (/^Digit[1-9]$/.test(e.code)) {
    e.preventDefault();
    activate('p0' + e.code.slice(5));
  } else if (e.code === 'Digit0' || e.code === 'Home') {
    e.preventDefault();
    activate('team');
  } else if (e.code === 'KeyL') {
    e.preventDefault();
    activate('personal');
  } else if (e.code === 'KeyF') {
    e.preventDefault();
    toggleFullscreen();
  }
});
window.addEventListener('hashchange', () => {
  const id = location.hash.replace(/^#\/?/,'');
  if (VIEW_IDS.includes(id) && id !== state.view) activate(id, { push:false });
});
window.addEventListener('scroll', () => {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => { scrollTicking = false; updateScrollProgress(); });
}, { passive:true });
window.addEventListener('resize', updateScrollProgress, { passive:true });
