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
  p05:{accent:'#ffd84a', tint:'#fff2bb'},
  p06:{accent:'#ff7164', tint:'#ffe0db'},
  p07:{accent:'#a996ff', tint:'#e9e4ff'},
  p08:{accent:'#59e6a8', tint:'#d5f9e8'},
  p09:{accent:'#f7b267', tint:'#ffe7ca'}
};
const styleOf = id => PERSON_STYLE[id] || {accent:'#d6ff3f', tint:'#efffc0'};

const STATUS_META = {
  done:{label:'Доведены', color:'#d6ff3f'},
  live:{label:'Работают', color:'#63e2ff'},
  work:{label:'В работе', color:'#ff9b52'}
};
const TYPE_STYLE = {
  'Старт':{bg:'#3155ff', fg:'#ffffff'},
  'Рывок':{bg:'#ff9b52', fg:'#111513'},
  'Барьер':{bg:'#ff7498', fg:'#111513'},
  'Финиш':{bg:'#d6ff3f', fg:'#111513'}
};
const BARRIER_ACCENTS = ['#d6ff3f','#63e2ff','#ff9b52','#ff9ed2'];
const AWARD_COLORS = ['#d6ff3f','#63e2ff','#ff9ed2','#ffb86b','#a996ff','#ffd84a'];
const PROFILE_STATE_ORDER = ['done','live','work'];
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

const RARITY_TOTALS = {gold:0, silver:0, bronze:0};
people.forEach(p => p.achievements.forEach(id => { RARITY_TOTALS[rarityKey(achCount[id] || 0)]++; }));
const STATUS_COUNTS = {done:0, live:0, work:0};
Object.values(FEATURED).forEach(f => { STATUS_COUNTS[f.state] = (STATUS_COUNTS[f.state] || 0) + 1; });
const TOTAL_EVENTS = people.reduce((sum,p) => sum + p.events.length, 0);
const TOTAL_ACH = totalAch;

/* ---------- данные графиков ---------- */
function activityCounts(personId = 'all'){
  const counts = Array(12).fill(0);
  const list = personId === 'all' ? people.flatMap(p => p.events) : (PEOPLE_MAP[personId]?.events || []);
  list.forEach(e => { const i = monthIndex(e.date); if (i >= 0) counts[i]++; });
  return counts;
}
function activitySummary(personId = 'all'){
  const counts = activityCounts(personId);
  const total = counts.reduce((a,b) => a + b, 0);
  const max = Math.max(1, ...counts);
  const tops = counts.map((n,i) => n === max && n > 0 ? i : -1).filter(i => i >= 0);
  if (personId === 'all') {
    return `${total} ${plural(total,['событие','события','событий'])} в ленте года · пик — ${MONTHS_NOM[tops[0]]} (${max})`;
  }
  const p = PEOPLE_MAP[personId];
  const label = tops.length === 1 ? `пик — ${MONTHS_NOM[tops[0]]}` : `активнее всего — ${tops.map(i => MONTHS_NOM[i]).join(', ')}`;
  return `${p.name}: ${total} ${plural(total,['событие','события','событий'])} · ${label}`;
}
function activityBars(personId = 'all'){
  const counts = activityCounts(personId);
  const max = Math.max(1, ...counts);
  return counts.map((n,i) => {
    const peak = n === max && n > 0;
    const h = n === 0 ? 0 : Math.max(8, Math.round(n / max * 100));
    return `<div class="ac-col${peak ? ' is-peak' : ''}${n === 0 ? ' is-zero' : ''}" title="${MONTHS_NOM[i]}: ${n}">
      <span class="ac-value">${n || ''}</span>
      <span class="ac-track"><i class="ac-bar" style="--h:${h}%"></i></span>
      <span class="ac-month">${MONTHS_SHORT[i]}</span>
    </div>`;
  }).join('');
}

/* ---------- личный дашборд: фокус по проектам ---------- */
function profileFocusItems(p){
  return (p.projects || [])
    .map(pr => ({name:pr.name, count:(pr.done || []).length}))
    .sort((a,b) => b.count - a.count || a.name.localeCompare(b.name, 'ru'));
}
function profileFocusBars(p){
  const items = profileFocusItems(p);
  const max = Math.max(1, ...items.map(x => x.count));
  return `<div class="focus-chart">${items.map((x,i) => `<div class="focus-row" title="${x.name}: ${x.count} ${plural(x.count,['шаг','шага','шагов'])}">
    <span class="focus-rank">${String(i + 1).padStart(2,'0')}</span>
    <span class="focus-label">${x.name}</span>
    <span class="focus-track"><i style="--w:${Math.max(8, Math.round(x.count / max * 100))}%"></i></span>
    <b class="focus-value">${x.count}</b>
  </div>`).join('')}</div>`;
}
function profileFocusSummary(p){
  const items = profileFocusItems(p);
  const total = items.reduce((sum,x) => sum + x.count, 0);
  const top = items[0];
  return `${total} ${plural(total,['шаг','шага','шагов'])} по проектам${top ? ` · больше всего — ${top.name} (${top.count})` : ''}`;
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
  return `<article class="pf-card reveal" data-pf-card data-state="${state}" style="--delay:${i * 55}ms;--state-color:${meta.color}">
    <div class="pf-card-top"><span class="pf-card-idx">проект ${String(i + 1).padStart(2,'0')}</span><span class="pf-state"><i></i>${pr.status || meta.label}</span></div>
    <h3 class="pf-name">${pr.name}</h3>
    <div class="pf-meta"><span>${pr.role || ''}</span><span>${pr.period || ''}</span></div>
    <p class="pf-desc">${pr.summary || ''}</p>
    ${done.length ? `<div class="pf-done"><div class="pf-done-title">Что сделано</div><ul>${done.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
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
  if (!total) return '';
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
function offtimeCard(item, i){
  const st = OFFTIME_KIND[item.kind] || OFFTIME_KIND['Хобби'];
  const isTrip = item.kind === 'Отпуск';
  const highlights = item.highlights || [];
  const tags = item.tags || [];
  return `<article class="offtime-card${isTrip ? ' offtime-card--trip' : ''} reveal" style="--kind-bg:${st.bg};--delay:${i * 60}ms">
    <div class="offtime-top">
      <span class="offtime-kind">${symbol(st.icon)}${item.kind}</span>
      <span class="offtime-dates">${item.dates || ''}</span>
    </div>
    <h3 class="offtime-title">${item.title}</h3>
    <div class="offtime-place">${symbol('ic-route')}${item.place || ''}</div>
    <p class="offtime-story">${item.story || ''}</p>
    <div class="offtime-foot">
      <div class="offtime-highlights">${highlights.map(h => `<span>${h}</span>`).join('')}</div>
      ${isTrip && item.days ? `<span class="offtime-days"><strong>${item.days}</strong>${plural(item.days,['день','дня','дней'])}</span>` : ''}
    </div>
    ${tags.length ? `<div class="offtime-tags">${tags.map(t => `<span>#${t}</span>`).join('')}</div>` : ''}
  </article>`;
}
function renderOfftime(p){
  const items = p.offtime || [];
  if (!items.length) return '';
  const trips = items.filter(x => x.kind === 'Отпуск');
  const days = trips.reduce((sum,x) => sum + (Number(x.days) || 0), 0);
  return `<section class="section offtime-section" id="offtime-${p.id}">
    <div class="offtime-band">
      <div class="offtime-head">
        <div><span class="eyebrow"><span class="idx">вне трассы</span>жизнь после работы</span><h2 class="display-title">Отдых <em>и хобби</em></h2></div>
        <div class="offtime-kpis" aria-label="Итоги вне работы">
          <div class="offtime-kpi"><strong>${trips.length}</strong><span>${plural(trips.length,['отпуск','отпуска','отпусков'])}</span></div>
          <div class="offtime-kpi"><strong>${days}</strong><span>${plural(days,['день','дня','дней'])} вне офиса</span></div>
          <div class="offtime-kpi"><strong>${items.length}</strong><span>${plural(items.length,['история','истории','историй'])}</span></div>
        </div>
      </div>
      <div class="offtime-grid">${items.map(offtimeCard).join('')}</div>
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
    `${people.length} лошадиных сил`,
    `${TOTAL_ACH} ${plural(TOTAL_ACH,['подкова','подковы','подков'])}`,
    `${TOTAL_EVENTS} ${plural(TOTAL_EVENTS,['событие','события','событий'])}`,
    '23 проекта в портфеле',
    `${DATA.barriers.length} барьера взяли`,
    '3 года в Redmine',
    '1 новая платформа',
    '0 остановок на релизе'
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
          <small>Темп сезона</small>
          <div class="hf-line"><strong>${TOTAL_EVENTS} ${plural(TOTAL_EVENTS,['событие','события','событий'])}</strong>${sparkline(counts)}</div>
          <div class="hf-sub">от первого старта до финиша</div>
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
      <div><div class="over">Ритм года</div><h3>Активность по месяцам</h3></div>
      <label class="select-pill">срез <select id="activityPerson" aria-label="Выбрать участника для графика">${options}</select></label>
    </div>
    <div class="activity-chart" id="activityChart" role="img" aria-label="${activitySummary(state.activityPerson)}">${activityBars(state.activityPerson)}</div>
    <div class="chart-insight" id="activityInsight">${activitySummary(state.activityPerson)}</div>
  </article>`;
}
function renderStatusCard(){
  const total = Object.values(STATUS_COUNTS).reduce((a,b) => a + b, 0);
  const doneEnd = (STATUS_COUNTS.done / total * 360).toFixed(1);
  const liveEnd = ((STATUS_COUNTS.done + STATUS_COUNTS.live) / total * 360).toFixed(1);
  const order = ['done','live','work'];
  return `<article class="card chart-status reveal" style="--delay:130ms">
    <div class="chart-head"><div><div class="over">Портфель</div><h3>Статус проектов</h3></div></div>
    <div class="status-body">
      <div class="donut" style="--a:${doneEnd}deg;--b:${liveEnd}deg" aria-hidden="true"><div class="donut-center"><strong>${total}</strong><small>проектов</small></div></div>
      <div class="status-legend" aria-label="Фильтр проектов по статусу">
        ${order.map(key => {
          const meta = STATUS_META[key];
          const active = state.projectFilter === key;
          return `<button class="legend-btn${active ? ' is-active' : ''}" type="button" data-filter-state="${key}" data-jump-projects="1" aria-pressed="${active}"><i style="--c:${meta.color}"></i>${meta.label}<b>${STATUS_COUNTS[key]}</b></button>`;
        }).join('')}
      </div>
    </div>
    <div class="status-hint">Нажми на статус — покажу подходящие проекты в портфеле.</div>
  </article>`;
}
function renderQuarterlyLabel(){
  return `янв — дек 2026`;
}
function renderPulse(){
  return `<section class="section" id="pulse">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">01</span>дашборд</span><h2 class="display-title">Пульс <em>года</em></h2></div>
        <p class="section-note">Не витрина достижений, а приборная панель сезона: темп, люди, проекты и то, что двигало команду вперёд.</p>
      </div>
      <div class="bento">
        <article class="card kpi-main reveal">
          <div class="kpi-deco">${symbol('ic-gauge-high')}</div>
          <div>
            <div class="card-label">Проектов в портфеле</div>
            <div class="big-number">23</div>
            <h3>проекта<br>в одном ритме</h3>
            <p class="kpi-desc">От ЦР и «Чёрных списков» до VK Teams, Redmine и ИИ-ассистента.</p>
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
          <div class="big-number">${TOTAL_ACH}</div>
          <h3>${plural(TOTAL_ACH,['подкова','подковы','подков'])} в табуне</h3>
          <div class="rarity-mini">
            <span><i style="--c:#ffd43b"></i><b>${RARITY_TOTALS.gold}</b> золотых</span>
            <span><i style="--c:#a8b8ff"></i><b>${RARITY_TOTALS.silver}</b> серебряных</span>
            <span><i style="--c:#ff9d6c"></i><b>${RARITY_TOTALS.bronze}</b> бронзовых</span>
          </div>
        </article>
        <article class="card kpi-barriers reveal" style="--delay:120ms">
          <div class="card-label">Что было сложно</div>
          <div class="big-number">${DATA.barriers.length}</div>
          <h3>барьера<br>взяли</h3>
          <p>без поиска виноватых и без остановки процесса</p>
          <svg class="watermark" viewBox="0 0 640 512" aria-hidden="true"><use href="#ic-road-barrier"></use></svg>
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
function projectCard(p,i){
  const f = FEATURED[p.id];
  if (!f) return '';
  const ps = styleOf(p.id);
  const status = STATUS_META[f.state] || STATUS_META.work;
  return `<article class="project-card reveal" style="--accent:${ps.accent};--tint:${ps.tint};--delay:${i * 35}ms" data-project="${p.id}">
    <div class="project-media">
      <img src="${COVERS[p.id]}" alt="" loading="lazy">
      <span class="status-chip status-chip--${f.state}"><i style="--c:${f.state === 'done' ? '#111513' : f.state === 'live' ? '#0f9b74' : '#e85218'}"></i>${f.status}</span>
      <span class="project-num">${p.num}</span>
    </div>
    <div class="project-body">
      <div class="project-overline">Ключевой проект · ${p.name}</div>
      <h3 class="project-title">${f.name}</h3>
      <button class="project-owner" type="button" data-goto="${p.id}" aria-label="Открыть профиль владельца: ${p.name}">
        <span class="owner-avatar"><img src="${AVATARS[p.id]}" alt="" loading="lazy"></span>${p.name}
      </button>
      <div class="project-stats">
        ${f.stats.map(s => `<div class="project-stat"><strong>${s.value}</strong><span>${s.label}</span></div>`).join('')}
      </div>
    </div>
  </article>`;
}
function projectCards(filter = state.projectFilter){
  const list = people.map((p,i) => ({p,i})).filter(({p}) => filter === 'all' || FEATURED[p.id]?.state === filter);
  if (!list.length) return `<div class="empty-state">В этом статусе пока нет проектов — выбери другой фильтр.</div>`;
  return list.map(({p,i}) => projectCard(p,i)).join('');
}
function projectFilters(){
  const opts = [{key:'all', label:'Все проекты', count:Object.keys(FEATURED).length}].concat(['done','live','work'].map(key => ({key, label:STATUS_META[key].label, count:STATUS_COUNTS[key]})));
  return opts.map(o => `<button class="filter-btn${state.projectFilter === o.key ? ' is-active' : ''}" type="button" data-filter-state="${o.key}" aria-pressed="${state.projectFilter === o.key}">${o.label}<span>${o.count}</span></button>`).join('');
}
function renderProjects(){
  return `<section class="section" id="projects">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">03</span>портфель</span><h2 class="display-title">Проекты, в которые <em>мы играли</em></h2></div>
        <p class="section-note">Девять ключевых проектов — по одному на каждого. Фильтруй по статусу и переходи к личному дашборду владельца.</p>
      </div>
      <div class="filter-row" id="projectFilters" aria-label="Фильтр проектов по статусу">${projectFilters()}</div>
      <div class="project-grid" id="projectGrid">${projectCards(state.projectFilter)}</div>
    </div>
  </section>`;
}

/* ---------- timeline ---------- */
function renderEvent(e, i, withPeople){
  const ts = TYPE_STYLE[e.type] || TYPE_STYLE['Рывок'];
  return `<article class="event-card reveal" style="--type-bg:${ts.bg};--type-fg:${ts.fg};--delay:${i * 45}ms">
    <div class="event-top"><span class="event-type">${e.type}</span><time class="event-date">${e.date}</time></div>
    <div class="event-project">${e.project}</div>
    <h3 class="event-title">${e.title}</h3>
    <p class="event-desc">${e.desc}</p>
    <div class="event-result"><span class="event-result-label">Результат</span><strong>${e.result}</strong>${e.metric ? `<span class="event-metric">${e.metric}</span>` : ''}</div>
    ${withPeople && e.people && e.people.length ? `<div class="event-people">${e.people.map(personChip).join('')}</div>` : ''}
  </article>`;
}
function renderTimelineSection(){
  return `<section class="section" id="timeline">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">04</span>хронология</span><h2 class="display-title">Лента <em>забега</em></h2></div>
        <p class="section-note">${DATA.teamEvents.length} ${plural(DATA.teamEvents.length,['командное событие','командных события','командных событий'])}. Листай вбок — и наблюдай, как разгонялся год.</p>
      </div>
      <div class="timeline-scroller" tabindex="0" aria-label="Командные события года, горизонтальная лента"><div class="timeline-track">${DATA.teamEvents.map((e,i) => renderEvent(e,i,true)).join('')}</div></div>
    </div>
  </section>`;
}

/* ---------- barriers ---------- */
function renderBarriers(){
  return `<section class="barriers-band" id="barriers">
    <div class="section-head">
      <div><span class="eyebrow eyebrow--light"><span class="idx">05</span>что было сложно</span><h2 class="display-title">Барьеры, которые <em>мы взяли</em></h2></div>
      <p class="section-note">${DATA.barriers.length} ${plural(DATA.barriers.length,['история','истории','историй'])} без поиска виноватых. Только то, как команда шла через сложное.</p>
    </div>
    <div class="barrier-grid">
      ${DATA.barriers.map((b,i) => `<article class="barrier-card reveal" style="--accent:${BARRIER_ACCENTS[i % BARRIER_ACCENTS.length]};--delay:${i * 60}ms">
        <div class="barrier-top"><span class="barrier-num">${String(i + 1).padStart(2,'0')}</span><span class="barrier-arrow" aria-hidden="true">↗</span></div>
        <h3>${b.title}</h3><p>${b.text}</p><div class="barrier-result">${b.result}</div>
      </article>`).join('')}
    </div>
  </section>`;
}
function renderTeamCta(){
  return `<section class="wrap"><div class="cta-banner reveal">
    <div class="cta-copy"><span class="eyebrow">дальше</span><h2>Год — это люди.</h2><p>Девять характеров, девять личных дашбордов и одна общая дистанция. Познакомься с каждым.</p></div>
    <div class="cta-actions"><button class="btn btn-lime" type="button" data-goto="personal">Личные старты <span class="btn-ic">→</span></button><button class="btn btn-ghost-light" type="button" data-goto="final">К финалу <span>↗</span></button></div>
  </div></section>`;
}
function renderTeam(){
  return renderHero() + renderPulse() + renderCrew() + renderProjects() + renderTimelineSection() + renderBarriers() + renderTeamCta();
}

/* ---------- profile ---------- */
function renderVital(s,i){
  return `<article class="vital reveal" style="--delay:${i * 55}ms">
    <div class="vital-top"><span>показатель ${String(i + 1).padStart(2,'0')}</span><span class="vital-index">${i + 1}</span></div>
    <div><div class="vital-value">${s.value}${s.suffix ? `<small>${s.suffix}</small>` : ''}</div><div class="vital-label">${s.label}</div><div class="vital-note">${s.note}</div></div>
  </article>`;
}
function achievementCard(id,i){
  const info = DATA.achievements[id];
  const count = achCount[id] || 0;
  const rc = rarityKey(count);
  return `<article class="ach-card rarity-${rc} reveal" style="--delay:${i * 55}ms">
    <div class="ach-top"><div class="ach-medal">${achIcon(id)}</div><svg class="ach-stamp" viewBox="0 0 64 64" aria-hidden="true"><use href="#horseshoe"></use></svg></div>
    <h3 class="ach-title">${info.title}</h3>
    <p class="ach-desc">${info.desc}</p>
    <div class="ach-meta"><i></i>${count} из ${teamSize} · ${rarityName(count)}</div>
  </article>`;
}
function renderProfile(p, options = {}){
  const solo = options.solo === true;
  const ps = styleOf(p.id);
  const idx = people.findIndex(x => x.id === p.id);
  const prev = people[(idx - 1 + people.length) % people.length];
  const next = people[(idx + 1) % people.length];
  const uniqueProjects = new Set(p.events.map(e => e.project)).size;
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
        <div class="profile-sticker"><strong>${p.achievements.length}</strong>${plural(p.achievements.length,['подкова','подковы','подков'])}<br>в активе</div>
      </div>
    </div>
  </section>
  <div class="wrap">
    <div class="profile-vitals">${p.stats.map(renderVital).join('')}</div>
    <section class="section" id="profile-${p.id}">
      <div class="section-head section-head--compact">
        <div><span class="eyebrow"><span class="idx">личный дашборд</span>сезон 2026</span><h2 class="display-title">Ритм <em>года</em></h2></div>
        <p class="section-note">${p.events.length} ${plural(p.events.length,['событие','события','событий'])} в ленте, ${uniqueProjects} ${plural(uniqueProjects,['проект','проекта','проектов'])} и ${p.achievements.length} ${plural(p.achievements.length,['подкова','подковы','подков'])}. Личный срез общего забега.</p>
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
        <blockquote class="quote-card reveal" style="--delay:70ms">
          <div class="quote-mark" aria-hidden="true">“</div>
          <p class="quote-text">${p.quote}</p>
          <footer class="quote-foot"><i></i>${p.name} · стартовый номер ${p.num}</footer>
        </blockquote>
      </div>
    </section>
    ${renderProfileProjects(p)}
    <section class="section" id="achievements-${p.id}">
      <div class="section-head section-head--compact">
        <div><span class="eyebrow"><span class="idx">подковы</span>личные достижения</span><h2 class="display-title">Чем <em>запомнился</em></h2></div>
        <p class="section-note">${p.achievements.length} ${plural(p.achievements.length,['подкова','подковы','подков'])}. Редкость — по числу людей, у которых есть такая же.</p>
      </div>
      <div class="ach-grid">${p.achievements.map(achievementCard).join('')}</div>
    </section>
    <section class="section" id="storyline-${p.id}">
      <div class="section-head section-head--compact">
        <div><span class="eyebrow"><span class="idx">хронология</span>лента дистанции</span><h2 class="display-title">Твои <em>повороты</em></h2></div>
        <p class="section-note">${p.events.length} ${plural(p.events.length,['событие','события','событий'])} в 2026 году. Листай вбок, чтобы пройти дистанцию от первого до последнего.</p>
      </div>
      <div class="timeline-scroller" tabindex="0" aria-label="Личные события года, горизонтальная лента"><div class="timeline-track timeline-track--compact">${p.events.map((e,i) => renderEvent(e,i,false)).join('')}</div></div>
    </section>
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
        <h1><span>Личные</span><span><em>старты.</em></span></h1>
        <p class="inner-hero-lead">Вне трассы, но в том же седле. Здесь только то, чем захотели поделиться.</p>
        <p class="inner-hero-note">Участие добровольное. Без рейтингов, цифр и шуток — просто человеческие истории, которые делают табун живым.</p>
        <div class="hero-cta"><button class="btn btn-dark" type="button" data-scroll="stories">Читать истории <span class="btn-ic">↓</span></button></div>
      </div>
      <div class="inner-art" aria-hidden="true">
        <div class="orbit"></div><div class="disc"></div>
        <div class="inner-photo"><img src="${MEDIA.personal}" alt=""></div>
        <div class="inner-sticker"><strong>${people.length}</strong>историй<br>вне офиса</div>
        <div class="inner-float"><small>Вне трассы</small><strong>То, что делает нас живыми</strong></div>
      </div>
    </div>
  </section>`;
}
function renderStoryCard(p,i){
  const ps = styleOf(p.id);
  return `<button class="story-card reveal" type="button" data-goto="${p.id}" style="--accent:${ps.accent};--tint:${ps.tint};--delay:${i * 40}ms" aria-label="Открыть профиль: ${p.name}">
    <span class="story-head"><span class="story-avatar"><img src="${AVATARS[p.id]}" alt="" loading="lazy"></span><span><span class="story-name" style="display:block">${p.name}</span><span class="story-role" style="display:block">${p.role}</span></span></span>
    <span class="story-quote-mark" aria-hidden="true">“</span>
    <span class="story-text" style="display:block">${p.personal}</span>
    <span class="story-foot"><span>Личный старт · ${p.num}</span><span class="story-arrow" aria-hidden="true">↗</span></span>
  </button>`;
}
function renderPersonal(){
  const stories = people.filter(p => p.personal);
  return `${renderPersonalHero()}
  <section class="section" id="stories">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">люди</span>вне работы</span><h2 class="display-title">Карточки <em>стартов</em></h2></div>
        <p class="section-note">${stories.length} ${plural(stories.length,['история','истории','историй'])}. Маленькие личные победы, путешествия и увлечения — то, из чего тоже складывается команда.</p>
      </div>
      <div class="stories-grid">${stories.map(renderStoryCard).join('')}</div>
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
        <p class="inner-hero-lead">Шесть номинаций, девять характеров и один табун.</p>
        <p class="inner-hero-note">Главное — не скорость на одном отрезке, а то, что мы дошли до этого круга вместе. Пора раздать подковы.</p>
        <div class="hero-cta"><button class="btn btn-lime" type="button" data-scroll="awards">К номинациям <span class="btn-ic">↓</span></button><button class="btn btn-ghost-light" type="button" data-goto="personal">Личные старты <span>↗</span></button></div>
      </div>
      <div class="inner-art" aria-hidden="true">
        <div class="orbit"></div><div class="disc"></div>
        <div class="inner-photo"><img src="${MEDIA.final}" alt=""></div>
        <div class="inner-sticker"><strong>${DATA.nominations.length}</strong>номинаций<br>без рейтинга</div>
        <div class="inner-float"><small>Призовой круг</small><strong>Финиш. Аплодисменты.</strong></div>
      </div>
    </div>
  </section>`;
}
function renderAward(n,i){
  const ids = n.winnerIds || [];
  return `<article class="award reveal" style="--award-bg:${AWARD_COLORS[i % AWARD_COLORS.length]};--delay:${i * 55}ms">
    <div class="award-top"><span class="award-index">номинация ${String(i + 1).padStart(2,'0')}</span><span class="award-star" aria-hidden="true">✦</span></div>
    <h3 class="award-title">${n.title}</h3>
    <div class="award-winner">
      ${ids.length > 1 && n.winnerLabel ? `<span class="award-team">${n.winnerLabel}</span>` : ''}
      <div class="award-people">${ids.map(id => { const p = PEOPLE_MAP[id]; if (!p) return ''; return `<button class="winner-chip" type="button" data-goto="${id}" style="--accent:${styleOf(id).accent}" aria-label="Победитель: ${p.name}. Открыть профиль"><i>${initials(p.name)}</i>${p.name}</button>`; }).join('')}</div>
    </div>
    <p class="award-reason">${n.reason}</p>
  </article>`;
}
function renderFinal(){
  const credits = ART_CREDITS.map(c => {
    const license = c.licenseUrl ? `<a href="${c.licenseUrl}" target="_blank" rel="noreferrer">${c.license}</a>` : c.license;
    const title = c.url ? `<a href="${c.url}" target="_blank" rel="noreferrer">${c.title}</a>` : c.title;
    return `<li><strong>${c.role}:</strong> ${title} — ${c.author}, ${license}</li>`;
  }).join('');
  return `${renderFinalHero()}
  <section class="section" id="awards">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow"><span class="idx">призовой круг</span>финал 2026</span><h2 class="display-title">Шесть <em>номинаций</em></h2></div>
        <p class="section-note">Шесть равноправных номинаций. Без рейтинга и звания «лучший» — только признание характера и вклада в общий забег.</p>
      </div>
      <div class="awards-grid">${DATA.nominations.map(renderAward).join('')}</div>
    </div>
  </section>
  <section class="closing reveal">
    <h2><span class="lime">${people.length} лошадиных сил</span><span class="sub">Одна команда.</span></h2>
    <p>Спасибо за год. Спасибо, что были в седле. Дальше — только вперёд.</p>
    <div class="lineup">${people.map(p => `<button class="lineup-person" type="button" data-goto="${p.id}" style="--accent:${styleOf(p.id).accent}" aria-label="Открыть профиль: ${p.name}"><span class="lineup-avatar"><img src="${AVATARS[p.id]}" alt="" loading="lazy"></span><span class="lineup-name">${p.name}</span><span class="lineup-num">№ ${p.num}</span></button>`).join('')}</div>
    <div class="closing-actions"><button class="btn btn-lime" type="button" data-goto="team">К началу <span class="btn-ic">↑</span></button><button class="btn btn-ghost-light" type="button" data-goto="personal">Личные старты <span>↗</span></button></div>
    <details class="photo-credits"><summary>Иллюстрации, шрифты и лицензии</summary><ul>${credits}</ul><small>Иллюстрации лошадей — рисованные векторные переработки Twemoji (Twitter/X, CC BY 4.0): изменены цвета и пропорции сцен, добавлены плакатные фоны, обложки и сюжеты. Шрифт Manrope — SIL OFL. Иконки — <a href="https://fontawesome.com/license/free" target="_blank" rel="noreferrer">Font Awesome Free 6.7.2</a>, CC BY 4.0, и собственная подкова проекта. Демо-данные, цифры и истории — заглушки для примерки дизайна.</small></details>
    <div class="credits">Год в галопе · v4 · рисованные лошади · демо-данные · 2026</div>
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

document.addEventListener('change', e => {
  if (e.target && e.target.id === 'activityPerson') updateActivity(e.target.value);
});

document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);
document.addEventListener('keydown', e => {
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
