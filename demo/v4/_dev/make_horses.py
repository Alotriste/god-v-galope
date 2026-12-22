#!/usr/bin/env python3
"""Рисованные лошади «Год в галопе» v4.

Генерирует весь набор иллюстраций в assets/art:
  horses/p01..p09.svg   — портретные постеры для личных дашбордов
  avatars/p01..p09.svg  — аватары-головы для карточек, меню и финала
  covers/p01..p09.svg   — широкие обложки ключевых проектов
  scenes/team|personal|final.svg — сцены для больших хиро

Основа — силуэты эмодзи Twemoji (Twitter/X, CC BY 4.0), которые здесь
перекрашены под палитру отчёта и заново собраны в плакатные композиции.
Запуск из папки v4:  python _dev/make_horses.py
"""
from __future__ import annotations
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / 'vendor' / 'twemoji-horse.svg'
OUT = HERE.parent / 'assets' / 'art'

INK = '#111513'
PAPER = '#f3f0e6'
WHITE = '#ffffff'
LIME = '#d6ff3f'
BLUE = '#3155ff'
ORANGE = '#ff8a4c'
CYAN = '#63e2ff'
PINK = '#ff9ed2'
VIOLET = '#a996ff'
MINT = '#59e6a8'
YELLOW = '#ffd84a'
RED = '#ff5f6d'

# --------------------------------------------------------------------------
# Palette for each manager.  body/hair colours are deliberate screen-print
# interpretations of each horse character (not photographic coat colours).
# --------------------------------------------------------------------------
STYLES = {
 'p01': dict(bg=BLUE,      sun=LIME,   coat='#ffbe55', hair=LIME,   shade='#d17b21', hoof=INK,   detail=INK,   pop=ORANGE, flip=False, accent=LIME),
 'p02': dict(bg=INK,       sun=CYAN,   coat=PAPER,     hair=CYAN,   shade='#b8b3a3', hoof=ORANGE, detail=INK,   pop=PINK,   flip=True,  accent=CYAN),
 'p03': dict(bg=ORANGE,    sun=LIME,   coat='#27211d', hair=LIME,   shade='#44352c', hoof=INK,   detail=LIME,  pop=BLUE,   flip=False, accent=ORANGE),
 'p04': dict(bg=PINK,      sun=BLUE,   coat='#2d201a', hair=YELLOW, shade='#54352a', hoof=INK,   detail=YELLOW, pop=LIME,   flip=True,  accent=PINK),
 'p05': dict(bg=YELLOW,    sun=BLUE,   coat='#8c5a33', hair=CYAN,   shade='#5b3820', hoof=INK,   detail=PAPER, pop=PINK,   flip=False, accent=YELLOW),
 'p06': dict(bg=INK,       sun=RED,    coat='#ffc6a4', hair=RED,    shade='#cf7b5e', hoof=INK,   detail=INK,   pop=CYAN,   flip=True,  accent=RED),
 'p07': dict(bg=VIOLET,    sun=LIME,   coat='#ffd28c', hair=BLUE,   shade='#c98b3f', hoof=INK,   detail=INK,   pop=PINK,   flip=False, accent=VIOLET),
 'p08': dict(bg=MINT,      sun=PAPER,  coat=INK,       hair=ORANGE, shade='#264a3d', hoof=INK,   detail=MINT,  pop=LIME,   flip=True,  accent=MINT),
 'p09': dict(bg=INK,       sun=ORANGE, coat='#ffd877', hair=CYAN,   shade='#d79a31', hoof=ORANGE, detail=INK,  pop=PINK,   flip=False, accent=YELLOW),
}

RAW = SRC.read_text(encoding='utf-8')
SRC_FACE = HERE / 'vendor' / 'twemoji-horse-face.svg'
RAW_FACE = SRC_FACE.read_text(encoding='utf-8')
FACE_TAGS = re.findall(r'<path fill="([^"]+)" d="([^"]+)"/>', RAW_FACE)
assert len(FACE_TAGS) == 8
AVATAR_ACCENT = {'p01':LIME,'p02':CYAN,'p03':ORANGE,'p04':PINK,'p05':YELLOW,'p06':'#ff7164','p07':VIOLET,'p08':MINT,'p09':'#f7b267'}

PATHS = re.findall(r'<path fill="([^"]+)" d="([^"]+)"/>', RAW)
CIRCLE = re.search(r'<circle fill="([^"]+)" cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/>', RAW)
assert len(PATHS) == 8 and CIRCLE, len(PATHS)

def horse_group(st: dict, extra: str = '') -> str:
    fills = [st['hair'], st['shade'], st['hoof'], st['shade'], st['hoof'], st['coat'], st['hoof'], st['hair']]
    parts = []
    for (orig, d), fill in zip(PATHS, fills):
        parts.append(f'<path fill="{fill}" d="{d}"/>')
    parts.append(f'<circle fill="{st["detail"]}" cx="{CIRCLE.group(2)}" cy="{CIRCLE.group(3)}" r="{CIRCLE.group(4)}"/>')
    return f'<g {extra} stroke="{INK}" stroke-width=".24" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill">' + ''.join(parts) + '</g>'

STAR = 'M0-24C4-7 7-4 24 0C7 4 4 7 0 24C-4 7-7 4-24 0C-7-4-4-7 0-24Z'

def dots(id_, color, gap=13, r=2.3):
    return (f'<pattern id="{id_}" width="{gap}" height="{gap}" patternUnits="userSpaceOnUse">'
            f'<circle cx="{gap/2}" cy="{gap/2}" r="{r}" fill="{color}"/></pattern>')

def portrait(pid: str) -> str:
    st = STYLES[pid]
    n = int(pid[1:])
    flip = st['flip']
    # mirroring keeps composition balanced for alternating participants
    tr = 'translate(576 33) scale(-15 15)' if flip else 'translate(24 33) scale(15 15)'
    sun_x, sun_y, sun_r = 396, 252, 214
    if flip:
        sun_x = 204
    # half-tone field: lower corner away from the sun
    dots_x = 0 if flip else 438
    sun_ring_cx = sun_x
    spark_x, spark_y = (524, 100) if not flip else (74, 96)
    spark_col = st['pop']
    bottom = st['pop']
    bg = st['bg']
    # on dark backgrounds the ink outline is invisible; a light halo would only muddy it
    art = []
    art.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">')
    art.append(f'<defs>{dots("ht", st["accent"], 15, 2.6)}</defs>')
    art.append(f'<rect width="600" height="600" fill="{bg}"/>')
    # giant sun disc
    art.append(f'<circle cx="{sun_x}" cy="{sun_y}" r="{sun_r}" fill="{st["sun"]}"/>')
    art.append(f'<circle cx="{sun_x}" cy="{sun_y}" r="{sun_r - 34}" fill="none" stroke="{bg}" stroke-opacity=".28" stroke-width="2"/>')
    # halftone patch clipped as big quarter-circle, bottom corner
    art.append(f'<circle cx="{dots_x}" cy="600" r="200" fill="url(#ht)"/>')
    # orbit arc with a satellite dot
    art.append(f'<circle cx="{sun_x}" cy="{sun_y}" r="{sun_r + 38}" fill="none" stroke="{INK}" stroke-opacity=".3" stroke-width="2.5" stroke-dasharray="3 14" stroke-linecap="round"/>')
    # motion beams left or right of horse's direction
    bx = 22 if flip else 414
    for i, (bw, col) in enumerate([(95, st['pop']), (63, st['sun'])]):
        art.append(f'<rect x="{bx}" y="{412 + i*23}" width="{bw}" height="11" rx="5.5" fill="{col}" transform="rotate(-9 {bx} {412 + i*23})"/>')
    # tiny plus marks
    for cx, cy, c in [(70, 332, st['sun']), (534, 378, st['pop'])]:
        art.append(f'<path d="M{cx-9} {cy}h18M{cx} {cy-9}v18" stroke="{c}" stroke-width="4" stroke-linecap="round"/>')
    # ground swoosh
    art.append(f'<rect x="76" y="548" width="448" height="16" rx="8" fill="{st["pop"]}" transform="rotate(-3 300 556)"/>')
    # main horse
    art.append(horse_group(st, f'transform="{tr}"'))
    # sparkle & corner sticker
    art.append(f'<g transform="translate({spark_x} {spark_y}) rotate({14 if not flip else -14})"><path d="{STAR}" fill="{spark_col}"/><path d="{STAR}" fill="none" stroke="{INK}" stroke-width="1.5" transform="scale(.56)"/></g>')
    # number token
    art.append(f'<g transform="translate(60 64) rotate(-8)"><rect x="-31" y="-26" width="62" height="52" rx="15" fill="{st["pop"]}" stroke="{INK}" stroke-width="3"/><text x="0" y="12" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="34" font-weight="900" fill="{INK}">{n:02d}</text></g>')
    art.append('</svg>')
    return ''.join(art)



def avatar(pid: str) -> str:
    st = STYLES[pid]
    bg = AVATAR_ACCENT[pid]
    # [main face, forelock, mane, ear, inner ear, eye, nostril, nose highlight]
    cols = [INK, st['hair'], st['hair'], INK, st['sun'], PAPER, PAPER, st['sun']]
    parts = ''.join(f'<path fill="{c}" d="{d}"/>' for (_, d), c in zip(FACE_TAGS, cols))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">'
            f'<rect width="600" height="600" fill="{bg}"/>'
            f'<circle cx="490" cy="138" r="86" fill="{st["pop"]}" opacity=".9"/>'
            f'<circle cx="88" cy="520" r="96" fill="url(#ht)"/>'
            f'<defs>{dots("ht", INK, 15, 2.8)}</defs>'
            f'<g transform="translate(300 304) scale(16.2) translate(-18 -18)" stroke="{INK}" stroke-width=".2" stroke-linejoin="round" paint-order="stroke fill">{parts}</g>'
            f'<g transform="translate(90 100) rotate(-12)"><path d="{STAR}" fill="{PAPER}" transform="scale(.9)"/></g>'
            f'</svg>')

def cover(pid: str) -> str:
    """Широкая обложка проекта 1100×500: главное — в центральных 80% кадра."""
    st = STYLES[pid]
    n = int(pid[1:])
    bg, sun, pop, ink = st['bg'], st['sun'], st['pop'], INK
    ht = pop if pop != bg else sun
    ring = PAPER if bg == INK else INK
    sun_x = 570
    ht_x = 35
    a = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 500">',
         f'<defs>{dots("ch", ht, 16, 2.8)}</defs>',
         f'<rect width="1100" height="500" fill="{bg}"/>',
         f'<circle cx="{sun_x}" cy="242" r="202" fill="{sun}"/>',
         f'<circle cx="{sun_x}" cy="242" r="164" fill="none" stroke="{bg}" stroke-opacity=".25" stroke-width="2.5"/>',
         f'<circle cx="{sun_x}" cy="242" r="236" fill="none" stroke="{ring}" stroke-opacity=".32" stroke-width="2.5" stroke-dasharray="3 14" stroke-linecap="round"/>',
         f'<circle cx="{ht_x}" cy="505" r="200" fill="url(#ch)"/>',
         f'<rect x="228" y="372" width="126" height="12" rx="6" fill="{pop}" transform="rotate(-9 228 372)"/>',
         f'<rect x="250" y="399" width="82" height="12" rx="6" fill="{sun}" transform="rotate(-9 250 399)"/>',
         f'<rect x="300" y="445" width="480" height="15" rx="7.5" fill="{pop}" transform="rotate(-2.2 540 452)"/>',
         f'<g transform="translate(272 267) rotate(-8)"><rect x="-48" y="-40" width="96" height="80" rx="22" fill="{sun}" stroke="{INK}" stroke-width="4"/><text x="0" y="19" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="52" font-weight="900" fill="{INK}">{n:02d}</text></g>',
         horse_group(st, 'transform="translate(772 42) scale(-11.45 11.45)"'),
         f'<g transform="translate(842 112) rotate(14) scale(.9)"><path d="{STAR}" fill="{pop}"/><path d="{STAR}" fill="none" stroke="{INK}" stroke-width="2" transform="scale(.55)"/></g>',
         f'<g transform="translate(806 392) rotate(-8) scale(.55)"><path d="{STAR}" fill="{sun}"/></g>',
         f'<path d="M900 306h24M912 294v24" stroke="{sun}" stroke-width="5" stroke-linecap="round"/>',
         '</svg>']
    return ''.join(a)


def build():
    for sub in ('horses', 'avatars', 'covers', 'scenes'):
        (OUT / sub).mkdir(parents=True, exist_ok=True)
    for pid in STYLES:
        (OUT / 'horses' / f'{pid}.svg').write_text(portrait(pid), encoding='utf-8')
        (OUT / 'avatars' / f'{pid}.svg').write_text(avatar(pid), encoding='utf-8')
        (OUT / 'covers' / f'{pid}.svg').write_text(cover(pid), encoding='utf-8')
    scenes = {'team': team_a(), 'personal': personal(), 'final': final()}
    for name, svg in scenes.items():
        (OUT / 'scenes' / f'{name}.svg').write_text(svg, encoding='utf-8')
    files = sorted(OUT.rglob('*.svg'))
    print('illustrations:', len(files), '->', OUT)
    for f in files:
        print(' ', f.relative_to(OUT).as_posix(), f.stat().st_size)

def horse(st, x, y, s, flip=False):
    tr = f'translate({x + 36*s:.1f} {y}) scale({-s} {s})' if flip else f'translate({x} {y}) scale({s})'
    return horse_group(st, f'transform="{tr}"')


def spark(x, y, r, color, rot=0, outline=None):
    g = f'<g transform="translate({x} {y}) rotate({rot}) scale({r/24})"><path d="{STAR}" fill="{color}"/>'
    if outline:
        g += f'<path d="{STAR}" fill="none" stroke="{outline}" stroke-width="3" transform="scale(.62)"/>'
    return g + '</g>'


def dots_pat(id_, color, gap=14, r=2.6):
    return f'<pattern id="{id_}" width="{gap}" height="{gap}" patternUnits="userSpaceOnUse"><circle cx="{gap/2}" cy="{gap/2}" r="{r}" fill="{color}"/></pattern>'


def checker(id_, a=PAPER, b=INK, cell=20):
    return (f'<pattern id="{id_}" width="{cell*2}" height="{cell*2}" patternUnits="userSpaceOnUse">'
            f'<rect width="{cell*2}" height="{cell*2}" fill="{a}"/>'
            f'<rect width="{cell}" height="{cell}" fill="{b}"/><rect x="{cell}" y="{cell}" width="{cell}" height="{cell}" fill="{b}"/></pattern>')


def team_a():
    """Night stadium: ink field, orange sun, lime leader + cyan chaser."""
    st_back = dict(hair=ORANGE, shade='#2b8ea8', hoof=PAPER, coat=CYAN, detail=INK)
    st_mid = dict(hair=CYAN, shade='#c5c0b1', hoof=ORANGE, coat=PAPER, detail=INK)
    st_front = dict(hair=PAPER, shade='#9bc52b', hoof=ORANGE, coat=LIME, detail=INK)
    a = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">',
         f'<defs>{dots_pat("td", LIME, 16, 2.8)}{dots_pat("td2", ORANGE, 15, 2.4)}</defs>',
         f'<rect width="600" height="600" fill="{INK}"/>',
         f'<circle cx="410" cy="265" r="218" fill="{ORANGE}"/>',
         f'<circle cx="410" cy="265" r="180" fill="none" stroke="{INK}" stroke-opacity=".18" stroke-width="2.5"/>',
         f'<circle cx="410" cy="265" r="252" fill="none" stroke="{PAPER}" stroke-opacity=".34" stroke-width="2.5" stroke-dasharray="3 14" stroke-linecap="round"/>',
         f'<circle cx="0" cy="600" r="235" fill="url(#td2)"/>',
         f'<circle cx="600" cy="40" r="180" fill="url(#td)"/>',
         # track ribbon
         f'<path d="M -20 532 C 160 500 360 585 640 520" fill="none" stroke="{BLUE}" stroke-width="30" stroke-linecap="round"/>',
         f'<path d="M -20 532 C 160 500 360 585 640 520" fill="none" stroke="{PAPER}" stroke-width="3" stroke-dasharray="2 18" stroke-linecap="round"/>',
         # speed beams
         f'<rect x="29" y="410" width="125" height="11" rx="5.5" fill="{LIME}" transform="rotate(-9 29 410)"/>',
         f'<rect x="52" y="436" width="84" height="11" rx="5.5" fill="{CYAN}" transform="rotate(-9 52 436)"/>',
         horse(st_back, 20, 56, 7.1, True),
         horse(st_mid, 42, 207, 9.1, True),
         horse(st_front, 125, 186, 12.1, True),
         spark(529, 77, 21, LIME, 14),
         spark(74, 128, 15, CYAN, -10),
         spark(546, 376, 12, PAPER, 8),
         f'<path d="M52 315h24M64 303v24" stroke="{ORANGE}" stroke-width="5" stroke-linecap="round"/>',
         f'<path d="M520 480h22M531 469v22" stroke="{LIME}" stroke-width="5" stroke-linecap="round"/>',
         '</svg>']
    return ''.join(a)


def team_b():
    """Cobalt stadium, lime sun; cream lead horse with cobalt hair."""
    st_back = dict(hair=INK, shade='#c77a55', hoof=INK, coat=PINK, detail=INK)
    st_mid = dict(hair=ORANGE, shade='#2b8ea8', hoof=INK, coat=CYAN, detail=INK)
    st_front = dict(hair=LIME, shade='#c5c0b1', hoof=ORANGE, coat=PAPER, detail=INK)
    a = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">',
         f'<defs>{dots_pat("td", INK, 16, 2.8)}{dots_pat("td2", LIME, 15, 2.4)}</defs>',
         f'<rect width="600" height="600" fill="{BLUE}"/>',
         f'<circle cx="410" cy="265" r="218" fill="{LIME}"/>',
         f'<circle cx="410" cy="265" r="180" fill="none" stroke="{BLUE}" stroke-opacity=".25" stroke-width="2.5"/>',
         f'<circle cx="410" cy="265" r="252" fill="none" stroke="{INK}" stroke-opacity=".4" stroke-width="2.5" stroke-dasharray="3 14" stroke-linecap="round"/>',
         f'<circle cx="0" cy="600" r="235" fill="url(#td2)"/>',
         f'<circle cx="600" cy="40" r="180" fill="url(#td)"/>',
         f'<path d="M -20 532 C 160 500 360 585 640 520" fill="none" stroke="{INK}" stroke-width="30" stroke-linecap="round"/>',
         f'<path d="M -20 532 C 160 500 360 585 640 520" fill="none" stroke="{LIME}" stroke-width="3" stroke-dasharray="2 18" stroke-linecap="round"/>',
         f'<rect x="29" y="410" width="125" height="11" rx="5.5" fill="{PINK}" transform="rotate(-9 29 410)"/>',
         f'<rect x="52" y="436" width="84" height="11" rx="5.5" fill="{ORANGE}" transform="rotate(-9 52 436)"/>',
         horse(st_back, 20, 56, 7.1, True),
         horse(st_mid, 42, 207, 9.1, True),
         horse(st_front, 125, 186, 12.1, True),
         spark(529, 77, 21, INK, 14),
         spark(74, 128, 15, ORANGE, -10),
         spark(546, 376, 12, PINK, 8),
         f'<path d="M52 315h24M64 303v24" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>',
         f'<path d="M520 480h22M531 469v22" stroke="{PINK}" stroke-width="5" stroke-linecap="round"/>',
         '</svg>']
    return ''.join(a)


def personal():
    st = dict(hair=PINK, shade='#c5c0b1', hoof=ORANGE, coat=PAPER, detail=INK)
    a = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 556">',
         f'<defs>{dots_pat("pdots", INK, 15, 2.5)}{dots_pat("pdots2", PAPER, 15, 2.4)}</defs>',
         f'<rect width="600" height="556" fill="{CYAN}"/>',
         f'<circle cx="443" cy="177" r="155" fill="{ORANGE}"/>',
         f'<circle cx="443" cy="177" r="124" fill="none" stroke="{CYAN}" stroke-opacity=".45" stroke-width="3"/>',
         f'<circle cx="443" cy="177" r="189" fill="none" stroke="{INK}" stroke-opacity=".35" stroke-width="2.5" stroke-dasharray="3 14" stroke-linecap="round"/>',
         f'<circle cx="600" cy="0" r="173" fill="url(#pdots)"/>',
         # rolling hills
         f'<path d="M0 400 C110 330 250 330 360 376 C450 413 532 424 600 402 L600 556 L0 556Z" fill="{LIME}"/>',
         f'<path d="M0 464 C118 409 232 422 330 463 C427 504 520 517 600 504 L600 556 L0 556Z" fill="{BLUE}"/>',
         f'<path d="M0 490 C118 440 246 450 330 486 C427 526 520 536 600 521" fill="none" stroke="{INK}" stroke-width="3" stroke-dasharray="2 16" stroke-linecap="round" opacity=".5"/>',
         # motion beams sky
         f'<rect x="30" y="75" width="115" height="11" rx="5.5" fill="{PAPER}" transform="rotate(-8 30 75)"/>',
         f'<rect x="54" y="100" width="74" height="11" rx="5.5" fill="{INK}" transform="rotate(-8 54 100)"/>',
         horse(st, 82, 132, 12.2, False),
         # kite
         f'<g transform="translate(503 326) rotate(16)"><path d="M0 -58 L41 -8 L0 61 L-41 -8Z" fill="{ORANGE}" stroke="{INK}" stroke-width="4"/><path d="M0 -58V61M-41 -8H41" stroke="{INK}" stroke-width="3"/></g>',
         f'<path d="M515 384 C470 416 480 444 456 452" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>',
         # flowers on hill
         f'<g transform="translate(58 505)">{spark(0,0,18,PAPER,0,INK)}</g>',
         f'<g transform="translate(537 485)">{spark(0,0,15,ORANGE,15,INK)}</g>',
         f'<g transform="translate(555 540)">{spark(0,0,13,PAPER,0,INK)}</g>',
         f'<circle cx="80" cy="529" r="5" fill="{ORANGE}"/><circle cx="112" cy="505" r="4" fill="{INK}"/>',
         spark(398, 83, 18, LIME, 8, INK),
         '</svg>']
    return ''.join(a)


def final():
    st = dict(hair=BLUE, shade='#c5c0b1', hoof=INK, coat=PAPER, detail=INK)
    a = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 556">',
         f'<defs>{dots_pat("fdots", INK, 15, 2.6)}{checker("ck", PAPER, INK, 17)}</defs>',
         f'<rect width="600" height="556" fill="{ORANGE}"/>',
         f'<circle cx="416" cy="238" r="203" fill="{LIME}"/>',
         f'<circle cx="416" cy="238" r="165" fill="none" stroke="{ORANGE}" stroke-opacity=".34" stroke-width="3"/>',
         f'<circle cx="416" cy="238" r="233" fill="none" stroke="{INK}" stroke-opacity=".36" stroke-width="2.5" stroke-dasharray="3 14" stroke-linecap="round"/>',
         f'<circle cx="0" cy="0" r="196" fill="url(#fdots)"/>',
         # checkered ribbon looping across the bottom
         f'<path d="M-20 121 C 110 30 182 40 260 150 C 322 238 410 106 620 58" fill="none" stroke="{INK}" stroke-width="36" stroke-linecap="round" opacity=".92"/>',
         f'<path d="M-20 121 C 110 30 182 40 260 150 C 322 238 410 106 620 58" fill="none" stroke="url(#ck)" stroke-width="23" stroke-linecap="butt"/>',
         # finish tape behind horse legs
         f'<path d="M -10 474 C 140 448 422 508 610 454" fill="none" stroke="{INK}" stroke-width="17"/>',
         f'<path d="M -10 474 C 140 448 422 508 610 454" fill="none" stroke="{PAPER}" stroke-width="11" stroke-dasharray="15 15"/>',
         # beams
         f'<rect x="32" y="310" width="112" height="11" rx="5.5" fill="{PAPER}" transform="rotate(-9 32 310)"/>',
         f'<rect x="54" y="335" width="72" height="11" rx="5.5" fill="{INK}" transform="rotate(-9 54 335)"/>',
         horse(st, 120, 121, 12.6, False),
         # confetti
         f'<g transform="translate(185 138) rotate(24)"><rect x="-18" y="-7" width="36" height="14" rx="3" fill="{PINK}"/></g>',
         f'<g transform="translate(97 110) rotate(-34)"><rect x="-16" y="-7" width="32" height="14" rx="3" fill="{CYAN}"/></g>',
         f'<g transform="translate(534 96) rotate(22)"><rect x="-19" y="-8" width="38" height="16" rx="3" fill="{BLUE}"/></g>',
         f'<g transform="translate(62 228) rotate(70)"><rect x="-15" y="-7" width="30" height="14" rx="3" fill="{LIME}"/></g>',
         spark(69, 82, 23, PAPER, 10, INK),
         spark(531, 376, 16, INK, 4),
         spark(104, 286, 14, BLUE, 4, INK),
         f'<circle cx="531" cy="476" r="10" fill="{BLUE}"/><circle cx="564" cy="524" r="7" fill="{LIME}"/><circle cx="36" cy="459" r="8" fill="{PINK}"/>',
         '</svg>']
    return ''.join(a)




if __name__ == '__main__':
    build()
