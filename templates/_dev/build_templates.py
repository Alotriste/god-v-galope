#!/usr/bin/env python3
"""Сборка шаблонов «Год в галопе» v4: личные отчёты, общий шаблон и витрина."""
from __future__ import annotations

import base64
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
V4 = ROOT / 'demo' / 'v4'
ASSETS = V4 / 'assets'
TEMPLATES = ROOT / 'templates'
DEMO = json.loads((Path(__file__).resolve().parent / 'demo_data.json').read_text(encoding='utf-8'))
DATA = DEMO['DATA']

SLUGS = {
    'p01': '01-andrey',
    'p02': '02-danil',
    'p03': '03-ruslan',
    'p04': '04-rita',
    'p05': '05-ira-blacklists',
    'p06': '06-ira-vk-teams',
    'p07': '07-yaroslav',
    'p08': '08-alexander',
    'p09': '09-margarita',
}


def data_uri(path: Path, mime: str) -> str:
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def css_inline() -> str:
    css = (ASSETS / 'styles.css').read_text(encoding='utf-8')
    for name in ('manrope-cyrillic.woff2', 'manrope-latin.woff2'):
        p = ASSETS / 'fonts' / name
        css = css.replace(f"url('fonts/{name}')", f"url('{data_uri(p, 'font/woff2')}')")
        if f'fonts/{name}' in css:
            raise SystemExit(f'Font not inlined: {name}')
    return css


def app_inline(extra_art: dict[str, str] | None = None) -> str:
    js = (ASSETS / 'app.js').read_text(encoding='utf-8')
    js = js.replace('</script', '<\\/script')
    return js


def embed_art_refs(js: str) -> str:
    def repl(m: re.Match) -> str:
        rel = m.group(0)
        p = ASSETS / rel.removeprefix('assets/')
        if not p.exists():
            raise SystemExit(f'Missing art: {p}')
        return data_uri(p, 'image/svg+xml')
    js = re.sub(r'assets/art/[a-z0-9/_-]+\.svg', repl, js)
    if 'assets/art/' in js:
        raise SystemExit('Unembedded art references remain')
    return js


def js_const(name: str, value) -> str:
    return f'const {name} = {json.dumps(value, ensure_ascii=False, indent=2)};'


def data_block(person_ids: list[str], data: dict, art: dict, avatars: dict, covers: dict, media: dict,
               ach_counts: dict, team_size: int, heading: str, featured: dict | None = None) -> str:
    """Собрать редактируемый блок данных для автономной страницы."""
    orig = (ASSETS / 'data.js').read_text(encoding='utf-8')
    a = orig.index('/* --------------------------------------------------------------------------\n   Утилиты')
    b = orig.index('/* --------------------------------------------------------------------------\n   Рисованные лошади v4')
    utils = orig[a:b].rstrip()
    lines = [
        '/* ==========================================================================',
        f'   {heading}',
        '   Меняйте значения ниже. После правок просто сохраните и обновите страницу.',
        '   ========================================================================== */',
        js_const('DATA', data),
        '',
        utils,
        '',
        js_const('FEATURED', featured) if featured is not None else 'const FEATURED = {};',
        '',
        js_const('ART', art),
        js_const('AVATARS', avatars),
        js_const('COVERS', covers),
        js_const('MEDIA', media),
        js_const('ACH_ICON', DEMO['ACH_ICON']),
        js_const('ICON_BOX', DEMO['ICON_BOX']),
        js_const('ART_CREDITS', DEMO['ART_CREDITS']),
    ]
    return '\n'.join(lines)


def manager_source(person: dict, heading: str, ach_counts: dict, team_size: int) -> tuple[str, dict]:
    pid = person['id']
    data = {
        'team': DATA['team'],
        'achievements': {k: DATA['achievements'][k] for k in person['achievements']},
        'people': [person],
        'teamEvents': [],
        'barriers': [],
        'nominations': [],
        'achCounts': {k: ach_counts[k] for k in person['achievements']},
        'teamSize': team_size,
    }
    return data_block([pid], data, {pid: DEMO['ART'][pid]}, {}, {}, {}, ach_counts, team_size, heading), data


def render_manager(person: dict, *, template_path: Path, heading: str, ach_counts: dict, team_size: int) -> str:
    pid = person['id']
    source, _ = manager_source(person, heading, ach_counts, team_size)
    template = template_path.read_text(encoding='utf-8')
    icons = (ASSETS / 'icons.svg').read_text(encoding='utf-8').strip()
    page = template.replace('<!-- ICON_SPRITE -->', icons)
    page = page.replace('{{ID}}', pid).replace('{{NAME}}', html.escape(person['name']))
    page = page.replace(
        '<link rel="stylesheet" href="assets/styles.css">',
        '<style>\n' + css_inline() + '\n</style>',
    )
    old_scripts = '<script src="assets/data.js"></script>\n  <script src="assets/app.js"></script>'
    assert old_scripts in page
    app = embed_art_refs(app_inline())
    js = '/* ===== ДАННЫЕ ЛИЧНОГО ОТЧЁТА ============================================== */\n' + source + '\n'
    # Embedded copy behaves exactly like the editable source: ART points inside data block.
    js = embed_art_refs(js)
    new_scripts = (
        "<script>window.REPORT_MODE = 'manager'; window.REPORT_PERSON = '" + pid + "';</script>\n"
        "  <script id=\"report-data\">\n" + js + "\n  </script>\n"
        "  <script>\n" + app + "\n  </script>"
    )
    page = page.replace(old_scripts, new_scripts)
    if '{{' in page or 'src="assets/' in page or 'href="assets/' in page:
        raise SystemExit('Unresolved template placeholders or asset links')
    return page


def placeholder_person() -> dict:
    return {
        'id': 'p01', 'num': '01', 'name': 'Имя Фамилия', 'navSub': 'направление',
        'role': 'Должность · направление',
        'breed': 'Порода-метафора', 'coat': 'цвет характера', 'coatHex': '#d6ff3f',
        'breedNote': 'Пара строк о вашем рабочем стиле и суперсиле.',
        'isLeader': False,
        'stats': [
            {'value': '00', 'suffix': '', 'label': 'ключевая метрика', 'note': 'короткое пояснение'},
            {'value': '00', 'suffix': '%', 'label': 'метрика в процентах', 'note': 'короткое пояснение'},
            {'value': '00', 'suffix': '', 'label': 'ещё один результат', 'note': 'короткое пояснение'},
            {'value': '00', 'suffix': '', 'label': 'финальная метрика', 'note': 'короткое пояснение'},
        ],
        'events': [
            {'date': '12 марта', 'type': 'Старт', 'project': 'Проект 01', 'title': 'Название события',
             'desc': 'Опишите, что произошло, в одном-двух предложениях.',
             'result': 'Короткий результат события.', 'metric': '1 результат'},
            {'date': '18 июня', 'type': 'Рывок', 'project': 'Проект 01', 'title': 'Второе событие года',
             'desc': 'Ещё один важный шаг: что именно вы сделали и как это помогло команде или продукту.',
             'result': 'Короткий результат события.', 'metric': '1 результат'},
            {'date': '20 ноября', 'type': 'Финиш', 'project': 'Проект 03', 'title': 'Третье событие года',
             'desc': 'Чем закончился год: итог, релиз, защита или другое достижение.',
             'result': 'Короткий результат события.', 'metric': '1 результат'},
        ],
        'achievements': ['leader', 'gold', 'clean_run', 'oats'],
        'quote': 'Короткая цитата о годе — одна или две фразы.',
        'personal': 'Личная история вне работы — то, чем хочется поделиться.',
        'projects': [
            {'name': 'Проект 01', 'state': 'done', 'status': 'доведён', 'role': 'Роль в проекте',
             'period': 'январь — июнь 2026',
             'summary': 'Опишите задачу проекта и полученный результат в одном-двух предложениях.',
             'done': ['Что именно вы сделали — шаг 1', 'Что именно вы сделали — шаг 2', 'Что именно вы сделали — шаг 3'],
             'results': [{'value': '00', 'label': 'ключевая метрика'}, {'value': '00%', 'label': 'ещё одна метрика'}],
             'tags': ['тег проекта', 'ваша роль']},
            {'name': 'Проект 02', 'state': 'live', 'status': 'работает', 'role': 'Роль в проекте',
             'period': 'март — декабрь 2026',
             'summary': 'Опишите, что проект делает сейчас и какую пользу уже приносит.',
             'done': ['Что уже сделано', 'Что ещё в работе', 'Чем вы особенно гордитесь'],
             'results': [{'value': '00', 'label': 'текущий результат'}, {'value': '00', 'label': 'пользователи'}],
             'tags': ['продукт', 'команда']},
            {'name': 'Проект 03', 'state': 'work', 'status': 'в работе', 'role': 'Роль в проекте',
             'period': 'сентябрь — декабрь 2026',
             'summary': 'Опишите, что вы готовите к следующему году и какой результат планируете.',
             'done': ['Первый шаг', 'Второй шаг'],
             'results': [{'value': '00', 'label': 'план на 2027'}, {'value': '00', 'label': 'этапов'}],
             'tags': ['планы', '2027']},
        ],
        'offtime': [
            {'kind': 'Отпуск', 'title': 'Куда ездили', 'place': 'Город или место', 'dates': 'июль 2026', 'days': 7,
             'story': 'Короткая история об отпуске: что запомнилось и чем хочется поделиться.',
             'highlights': ['7 дней вне офиса', 'Одна яркая деталь'], 'tags': ['отпуск', 'место']},
            {'kind': 'Хобби', 'title': 'Любимое занятие', 'place': 'Где и с кем', 'dates': 'весь год',
             'story': 'Чем вы занимаетесь вне работы и что это вам даёт.',
             'highlights': ['Личная победа года'], 'tags': ['хобби', 'вдохновение']},
        ],
    }


def placeholder_team() -> tuple[dict, dict]:
    """Нейтральные демо-заглушки для общего шаблона: структура та же, тексты — под замену."""
    team = dict(DATA['team'])
    team['lead'] = 'Итоги года проектного офиса. Здесь — короткое вступление о команде, годе и главном результате.'
    team['manifesto'] = 'Короткая вводная о годе. <em>Главный вывод или настроение сезона.</em>'
    state_label = {'done': 'доведён', 'live': 'работает', 'work': 'в работе'}
    people = []
    featured = {}
    for i, src in enumerate(DATA['people'], 1):
        pid = src['id']
        events = []
        for j, e in enumerate(src['events'], 1):
            events.append({
                'date': e['date'], 'type': e['type'], 'project': f'Проект {i:02d}',
                'title': f'Событие {j:02d} года',
                'desc': 'Опишите, что произошло, в одном-двух предложениях.',
                'result': 'Короткий результат события.', 'metric': '1 результат',
            })
        p = {
            'id': pid, 'num': src['num'], 'name': f'Участник {i:02d}', 'navSub': 'направление',
            'role': 'Роль · направление',
            'breed': 'Порода-метафора', 'coat': 'цвет характера', 'coatHex': src['coatHex'],
            'breedNote': 'Опишите характер и суперсилу участника одним-двумя предложениями.',
            'isLeader': bool(src.get('isLeader')),
            'stats': [
                {'value': '00', 'suffix': '', 'label': 'ключевая метрика', 'note': 'короткое пояснение'},
                {'value': '00', 'suffix': '', 'label': 'второй результат', 'note': 'короткое пояснение'},
                {'value': '00', 'suffix': '%', 'label': 'метрика в процентах', 'note': 'короткое пояснение'},
                {'value': '00', 'suffix': '', 'label': 'финальная метрика', 'note': 'короткое пояснение'},
            ],
            'events': events,
            'achievements': list(src['achievements']),
            'quote': 'Короткая цитата о годе — одна или две фразы.',
            'personal': 'Личная история вне работы — то, чем хочется поделиться.',
        }
        people.append(p)
        feat = DEMO['FEATURED'][pid]
        featured[pid] = {
            'name': f'Проект {i:02d}', 'status': state_label.get(feat['state'], 'статус'), 'state': feat['state'],
            'stats': [{'value': '00', 'label': 'метрика'}, {'value': '00', 'label': 'метрика'}],
        }
    data = {
        'team': team,
        'achievements': DATA['achievements'],
        'people': people,
        'teamEvents': [
            {
                'date': e['date'], 'type': e['type'], 'project': 'Проект года',
                'title': f'Командное событие {j:02d}',
                'desc': 'Что произошло и почему это важно для команды.',
                'result': 'Короткий результат события.', 'metric': '1 результат',
                'people': list(e.get('people', [])),
            }
            for j, e in enumerate(DATA['teamEvents'], 1)
        ],
        'barriers': [
            {'title': f'Барьер {j:02d}', 'text': 'С какой сложностью столкнулись и как её прошли.',
             'result': 'Что изменилось в результате.'}
            for j in range(1, len(DATA['barriers']) + 1)
        ],
        'nominations': [
            {
                'title': n['title'],
                'winnerLabel': ('Команда' if len(n.get('winnerIds', [])) > 1
                                else f"Участник {int(n['winnerIds'][0][1:]):02d}"),
                'winnerIds': list(n.get('winnerIds', [])),
                'reason': 'За вклад в общий забег и характер, который запомнился команде.',
            }
            for n in DATA['nominations']
        ],
    }
    return data, featured


def build_team_template() -> None:
    team_dir = TEMPLATES / 'team'
    team_dir.mkdir(parents=True, exist_ok=True)
    data, featured = DATA, DEMO['FEATURED']
    app = (ASSETS / 'app.js').read_text(encoding='utf-8')
    app = app.replace('Год в галопе · v4 · рисованные лошади · демо-данные · 2026',
                      'Год в галопе · шаблон общего отчёта · v4')
    template = (V4 / 'index.template.html').read_text(encoding='utf-8')
    page = template.replace('<!-- ICON_SPRITE -->', (ASSETS / 'icons.svg').read_text(encoding='utf-8').strip())
    page = page.replace('<title>Год в галопе — 2026</title>', '<title>Год в галопе — общий шаблон</title>')
    page = page.replace('<meta name="description" content="Год в галопе — интерактивный отчёт проектного офиса за 2026 год: дашборды, люди, проекты и финишная прямая.">',
                        '<meta name="description" content="Общий шаблон интерактивного годового отчёта «Год в галопе»: замените демо-данные своими.">')
    page = page.replace('<link rel="stylesheet" href="assets/styles.css">', '<style>\n' + css_inline() + '\n</style>')
    js = data_block([p['id'] for p in data['people']], data, DEMO['ART'], DEMO['AVATARS'], DEMO['COVERS'],
                    DEMO['MEDIA'], DEMO['ACH_COUNTS'], len(data['people']),
                    'ОБЩИЙ ШАБЛОН · ПРИМЕР ЗАПОЛНЕНИЯ ПО КАЖДОМУ МЕНЕДЖЕРУ', featured=featured) + '\n' + app
    js = embed_art_refs(js).replace('</script', '<\\/script')
    old = '<script src="assets/data.js"></script>\n  <script src="assets/app.js"></script>'
    assert old in page
    page = page.replace(old, '<script id="report-data">\n' + js + '\n</script>')
    if 'src="assets/' in page or 'href="assets/' in page or '{{' in page:
        raise SystemExit('Unresolved asset links in team template')
    out = team_dir / 'index.html'
    out.write_text(page, encoding='utf-8')
    print('team   ', out.relative_to(ROOT), out.stat().st_size)


HUB_CSS = r"""
.hub-head{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:24px 0;flex-wrap:wrap}
.hub-brand{display:inline-flex;align-items:center;gap:12px;font-size:15px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;text-decoration:none}
.hub-brand .brand-mark{width:42px;height:42px}
.hub-head-link{font-size:13px;font-weight:800;text-decoration:none;border-bottom:1.5px solid var(--ink);padding-bottom:3px}
.hub-hero{position:relative;overflow:hidden;background:var(--lime);border-radius:0 0 52px 52px;padding:58px 0 82px}
.hub-hero::before{content:"";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(rgba(17,21,19,.28) 1.05px,transparent 1.15px);background-size:23px 23px;opacity:.45;mask-image:linear-gradient(110deg,transparent 8%,#000 75%,#000 100%)}
.hub-hero .wrap{position:relative;z-index:1}
.hub-hero h1{font-size:clamp(56px,8.3vw,152px);line-height:.84;font-weight:800;letter-spacing:-.072em;text-transform:uppercase;margin-top:24px}
.hub-hero h1 em{font-style:normal;color:var(--blue)}
.hub-lead{font-size:clamp(18px,1.5vw,24px);line-height:1.42;font-weight:500;max-width:780px;margin-top:28px;color:rgba(17,21,19,.8)}
.hub-quick{display:flex;flex-wrap:wrap;gap:11px;margin-top:32px}
.hub-note{font-size:13px;font-weight:700;margin-top:24px;color:rgba(17,21,19,.62)}
.hub-section{padding-top:96px}
.hub-team{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);align-items:stretch;background:var(--ink);color:#fff;border-radius:40px;overflow:hidden;text-decoration:none;transition:transform .28s var(--ease),box-shadow .28s}
.hub-team:hover{transform:translateY(-5px);box-shadow:0 30px 55px -35px rgba(17,21,19,.6)}
.hub-team-media{min-height:360px;background:var(--blue)}
.hub-team-media img{width:100%;height:100%;object-fit:cover;display:block}
.hub-team-copy{padding:42px 48px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center}
.hub-team-copy .eyebrow{color:var(--lime)}
.hub-team-copy .eyebrow .idx{background:var(--lime);color:var(--ink)}
.hub-team h3{font-size:clamp(38px,4.2vw,72px);line-height:.9;font-weight:800;letter-spacing:-.06em;margin-top:20px}
.hub-team-copy p{font-size:15.5px;line-height:1.55;color:rgba(255,255,255,.67);max-width:560px;margin-top:18px}
.hub-team-go{display:inline-flex;align-items:center;gap:10px;margin-top:28px;background:var(--lime);color:var(--ink);border-radius:999px;padding:14px 20px;font-size:13px;font-weight:800}
.hub-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.hub-card{display:flex;flex-direction:column;text-align:left;background:#fff;border:1px solid var(--line);border-radius:30px;padding:22px 24px 20px;text-decoration:none;position:relative;overflow:hidden;transition:transform .28s var(--ease),box-shadow .28s,border-color .28s}
.hub-card::before{content:"";position:absolute;right:-38px;top:-48px;width:160px;height:160px;border-radius:50%;background:var(--tint);transition:transform .4s var(--ease)}
.hub-card:hover{transform:translateY(-5px);border-color:var(--ink);box-shadow:0 25px 45px -32px rgba(17,21,19,.5)}
.hub-card:hover::before{transform:scale(1.15)}
.hub-card-top{display:flex;align-items:center;justify-content:space-between;position:relative;z-index:1}
.hub-num{display:inline-grid;place-items:center;height:28px;min-width:39px;padding:0 9px;border-radius:999px;background:var(--accent);font-size:11px;font-weight:800;letter-spacing:.06em}
.hub-card-go{font-size:18px;font-weight:800}
.hub-avatar{width:108px;height:108px;border-radius:31px;overflow:hidden;border:2px solid var(--ink);transform:rotate(-2.2deg);margin-top:31px;position:relative;z-index:1;flex:none}
.hub-avatar img{display:block;width:100%;height:100%;object-fit:cover}
.hub-name{font-size:clamp(27px,2.1vw,35px);line-height:.96;font-weight:800;letter-spacing:-.05em;margin-top:18px;position:relative;z-index:1}
.hub-role{font-size:12.5px;line-height:1.4;color:var(--muted);font-weight:600;margin-top:7px;position:relative;z-index:1;min-height:36px}
.hub-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding-top:15px;margin-top:20px;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;position:relative;z-index:1}
.hub-card--blank{border:1.6px dashed rgba(17,21,19,.26);background:#fff;align-items:flex-start}
.hub-card--blank .hub-blank-plus{width:108px;height:108px;border-radius:31px;background:var(--accent);display:grid;place-items:center;font-size:54px;line-height:1;font-weight:500;border:2px solid var(--ink);transform:rotate(-2.2deg);margin-top:31px;position:relative;z-index:1}
.hub-foot-note{padding:56px 0 44px;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;font-size:12px;font-weight:600;color:var(--muted)}
.hub-foot-note a{color:var(--ink);font-weight:800;text-underline-offset:2px}
@media (max-width:1180px){.hub-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hub-team-copy{padding:36px 34px}}
@media (max-width:880px){.hub-hero{padding:38px 0 58px;border-radius:0 0 34px 34px}.hub-hero h1{font-size:clamp(50px,15vw,110px)}.hub-section{padding-top:72px}.hub-team{grid-template-columns:1fr}.hub-team-media{min-height:280px}.hub-team-copy{padding:30px 25px 34px}.hub-grid{grid-template-columns:1fr}.hub-foot-note{padding-bottom:32px}}
"""


ACCENTS = {
    'p01': ('#d6ff3f', '#efffc0'), 'p02': ('#63e2ff', '#daf8ff'), 'p03': ('#ff8a4c', '#ffe1d0'),
    'p04': ('#ff9ed2', '#ffe0ef'), 'p05': ('#ffd84a', '#fff2bb'), 'p06': ('#ff7164', '#ffe0db'),
    'p07': ('#a996ff', '#e9e4ff'), 'p08': ('#59e6a8', '#d5f9e8'), 'p09': ('#f7b267', '#ffe7ca'),
}


def build_hub() -> None:
    css = css_inline() + HUB_CSS
    icons = (ASSETS / 'icons.svg').read_text(encoding='utf-8').strip()
    team_uri = data_uri(ASSETS / 'art' / 'scenes' / 'team.svg', 'image/svg+xml')
    cards = []
    for p in DATA['people']:
        pid = p['id']
        accent, tint = ACCENTS[pid]
        av = data_uri(ASSETS / 'art' / 'avatars' / f'{pid}.svg', 'image/svg+xml')
        cards.append(
            f'<a class="hub-card" href="managers/{SLUGS[pid]}.html" style="--accent:{accent};--tint:{tint}">'
            f'<span class="hub-card-top"><span class="hub-num">{p["num"]}</span><span class="hub-card-go">↗</span></span>'
            f'<span class="hub-avatar"><img src="{av}" alt=""></span>'
            f'<span class="hub-name">{html.escape(p["name"])}</span>'
            f'<span class="hub-role">{html.escape(p["role"])}</span>'
            f'<span class="hub-foot"><span>Личный шаблон</span><span>открыть →</span></span></a>'
        )
    cards.append(
        '<a class="hub-card hub-card--blank" href="managers/manager-template.html" style="--accent:#d6ff3f;--tint:#efffc0">'
        '<span class="hub-card-top"><span class="hub-num">NEW</span><span class="hub-card-go">↗</span></span>'
        '<span class="hub-blank-plus">+</span>'
        '<span class="hub-name">Пустой шаблон</span>'
        '<span class="hub-role">Лаймовая тема, поля-подсказки и место под ваши данные</span>'
        '<span class="hub-foot"><span>Для заполнения</span><span>открыть →</span></span></a>'
    )
    page = f'''<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#d6ff3f">
  <meta name="description" content="Шаблоны интерактивного годового отчёта «Год в галопе»: общий отчёт и личные шаблоны для каждого менеджера.">
  <title>Шаблоны — Год в галопе</title>
  <style>{css}</style>
</head>
<body>
  <a class="skip-link" href="#main">К содержанию</a>
  {icons}
  <div class="wrap">
    <header class="hub-head">
      <a class="hub-brand" href="index.html"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 64 64"><use href="#horseshoe"></use></svg></span>Год в галопе · шаблоны</a>
      <a class="hub-head-link" href="../demo/index.html">Смотреть готовый отчёт ↗</a>
    </header>
  </div>
  <main id="main">
    <section class="hub-hero">
      <div class="wrap">
        <span class="eyebrow"><span class="idx">v4</span>шаблоны отчёта</span>
        <h1>Тот же стиль.<br><em>Ваши данные.</em></h1>
        <p class="hub-lead">Общий отчёт команды и девять личных шаблонов — по одному на каждого менеджера. Внутри — примеры заполнения: проекты и результаты, «что сделано», подковы, хронология и жизнь вне офиса. Открывайте, смотрите дашборды и заменяйте тексты своими.</p>
        <div class="hub-quick">
          <a class="btn btn-dark" href="team/index.html">Открыть общий шаблон <span class="btn-ic">↘</span></a>
          <a class="btn btn-outline" href="managers/manager-template.html">Пустой личный шаблон <span>→</span></a>
        </div>
        <p class="hub-note">Каждый файл автономный: интернет, сервер и установка не нужны.</p>
      </div>
    </section>
    <section class="hub-section">
      <div class="wrap">
        <div class="section-head">
          <div><span class="eyebrow"><span class="idx">01</span>общий</span><h2 class="display-title">Шаблон <em>команды</em></h2></div>
          <p class="section-note">Полный интерактивный отчёт: обложка, «Пульс года», экипаж, портфель, лента событий, барьеры, личные старты и финал.</p>
        </div>
        <a class="hub-team" href="team/index.html">
          <span class="hub-team-media"><img src="{team_uri}" alt=""></span>
          <span class="hub-team-copy">
            <span class="eyebrow"><span class="idx">team</span>общий шаблон</span>
            <h3>Вся команда<br>в одном отчёте.</h3>
            <p>Пример заполнения по каждому из девяти менеджеров: нажмите на карточку участника — откроется его личный дашборд с проектами, результатами, подковами, лентой года и историями вне офиса.</p>
            <span class="hub-team-go">Открыть шаблон команды <span>→</span></span>
          </span>
        </a>
      </div>
    </section>
    <section class="hub-section">
      <div class="wrap">
        <div class="section-head">
          <div><span class="eyebrow"><span class="idx">02</span>личные</span><h2 class="display-title">Шаблоны <em>менеджеров</em></h2></div>
          <p class="section-note">У каждого — свой акцент, рисованная лошадь, портфель проектов, результаты, хронология и личные истории. Это отдельные автономные файлы: внутри только данные этого менеджера.</p>
        </div>
        <div class="hub-grid">{''.join(cards)}</div>
      </div>
    </section>
  </main>
  <footer class="wrap hub-foot-note">
    <span>Год в галопе · v4 · рисованные лошади, общие и личные шаблоны</span>
    <span>Как заполнять: <a href="README.md">templates/README.md</a> · Готовый пример: <a href="../demo/index.html">demo/index.html</a></span>
  </footer>
</body>
</html>'''
    out = TEMPLATES / 'index.html'
    out.write_text(page, encoding='utf-8')
    print('hub    ', out.relative_to(ROOT), out.stat().st_size)


def main() -> None:
    managers = TEMPLATES / 'managers'
    managers.mkdir(parents=True, exist_ok=True)
    template_path = TEMPLATES / '_dev' / 'manager.template.html'
    people = DATA['people']
    team_size = len(people)
    for person in people:
        heading = f"ЛИЧНЫЙ ОТЧЁТ · {person['name'].upper()} · {person['navSub'].upper()}"
        page = render_manager(person, template_path=template_path, heading=heading,
                              ach_counts=DEMO['ACH_COUNTS'], team_size=team_size)
        out = managers / f"{SLUGS[person['id']]}.html"
        out.write_text(page, encoding='utf-8')
        print('manager', out.relative_to(ROOT), out.stat().st_size)
    blank = placeholder_person()
    page = render_manager(blank, template_path=template_path,
                          heading='ЛИЧНЫЙ ШАБЛОН · ЗАПОЛНИТЕ ПОД СЕБЯ',
                          ach_counts={'leader': 1, 'gold': 4, 'clean_run': 5, 'oats': 3}, team_size=9)
    out = managers / 'manager-template.html'
    out.write_text(page, encoding='utf-8')
    print('blank  ', out.relative_to(ROOT), out.stat().st_size)
    build_team_template()
    build_hub()


if __name__ == '__main__':
    main()
