from pathlib import Path
import re
from xml.sax.saxutils import escape
HERE=Path(__file__).resolve().parent if '__file__' in globals() else Path(r'E:\projects\god-v-galope\demo\v4\_dev')
OUT=HERE.parent/'assets'/'art'/'memes'; OUT.mkdir(parents=True,exist_ok=True)
TW=HERE/'vendor'/'twemoji'
INK='#111513'; CREAM='#fffdf5'
def tw(code):
    s=(TW/(code+'.svg')).read_text(encoding='utf-8')
    return s[s.index('>')+1:s.rindex('</svg>')]
def emoji(code,cx,cy,size,rot=0):
    return f'<g transform="translate({cx-size/2:.1f} {cy-size/2:.1f}) scale({size/36:.5f}) rotate({rot} 18 18)">{tw(code)}</g>'
def star(cx,cy,r,fill,rot=0):
    p=f'M 0 {-r} L {r*.27} {-r*.27} L {r} 0 L {r*.27} {r*.27} L 0 {r} L {-r*.27} {r*.27} L {-r} 0 L {-r*.27} {-r*.27} Z'
    return f'<path d="{p}" fill="{fill}" transform="translate({cx} {cy}) rotate({rot})"/>'
CARDS=[
 dict(n=1,bg='#d6ff3f',fg=INK,lines=[('6–7',152),('СИКС СЕВЕН',62)],emojis=[('1f64c',715,260,255,-8)]),
 dict(n=2,bg='#63e2ff',fg=INK,lines=[('ЧЕРЕМША',82)],emojis=[('1f981',667,245,215,-7),('1f407',798,380,142,8)]),
 dict(n=3,bg='#ff8a4c',fg=INK,lines=[('БУРМАЛДА',78)],emojis=[('1f47e',695,245,210,-8),('1f3b0',823,375,140,8)]),
 dict(n=4,bg='#ffe36e',fg=INK,lines=[('БЕКРУМС',84),('THE BACKROOMS',26)],emojis=[('1f6aa',695,265,230,-4),('1f4a1',828,172,110,10)]),
 dict(n=5,bg='#ff9ed2',fg=INK,lines=[('КОТОСТЬ',86)],emojis=[('1f431',728,290,280,-7)]),
 dict(n=6,bg='#ff7164',fg=INK,lines=[('МОЖНО.',76),('А ЗАЧЕМ?',72)],emojis=[('1f697',709,310,220,-4),('1f914',826,175,125,8)]),
 dict(n=7,bg='#a996ff',fg=INK,lines=[('КОНЦЕРТ',72),('КАНЬЕ',102)],emojis=[('1f3a4',700,254,225,-8),('1f3ab',812,389,145,10)]),
 dict(n=8,bg='#59e6a8',fg=INK,lines=[('ФА ВАТАФА',59),('ПЕПЕ ШНЕЙНЕ',57)],emojis=[('1f438',707,300,245,-6),('1f4b0',818,163,125,10)]),
 dict(n=9,bg='#f7b267',fg=INK,lines=[('ВЕРНИТЕ',73),('2016',150)],emojis=[('23ea',741,335,190,-8)]),
 dict(n=10,bg='#3155ff',fg=CREAM,lines=[('СИНЯК',106),('& КО',92)],emojis=[('1f451',711,255,210,-8),('1f45c',823,384,150,8)]),
 dict(n=11,bg='#d6ff3f',fg=INK,lines=[('ДАНИЛ',92),('КОЛБАСЕНКО',49)],emojis=[('1f3ae',704,280,235,-5),('1f4e3',818,159,120,10)]),
 dict(n=12,bg='#63e2ff',fg=INK,lines=[('КОЧ',104),('БРАТАН',86)],emojis=[('1f4ac',696,245,205,-6),('1f50a',805,369,165,8)]),
 dict(n=13,bg='#ffd84a',fg=INK,lines=[('КТО',75),('ПЧЁЛОК',75),('УВАЖАЕТ',70)],emojis=[('1f41d',756,283,242,8),('1f49b',827,157,100,-8)]),
 dict(n=14,bg='#ff8a4c',fg=INK,lines=[('ВОТ ТАКАЯ',56),('ВОТ ФИГНЯ,',56),('СОБАЧКА',82)],emojis=[('1f42f',676,238,205,-7),('1f436',810,363,150,8),('1f4ac',836,158,88,7)]),
 dict(n=15,bg='#ff9ed2',fg=INK,lines=[('ВОЗЬМИ',78),('ТЕЛЕФОН,',72),('ДЕТКА',92)],emojis=[('1f4f1',717,276,215,-7),('1f3b5',827,162,110,12)]),
 dict(n=16,bg='#a996ff',fg=INK,lines=[('ОХАЕШЕЧКИ',57),('ДАТТЕБАЕШЕЧКИ',39)],emojis=[('1f440',744,275,240,-5),('2728',832,162,102,10)]),
 dict(n=17,bg='#59e6a8',fg=INK,lines=[('ДА ТЫ',88),('ШУЕШЬ',100)],emojis=[('1f436',680,270,210,-6),('1f928',810,373,150,9)]),
 dict(n=18,bg='#f7b267',fg=INK,lines=[('ЭРЛИНГ',76),('ХОЛАНД',76)],emojis=[('1f451',823,172,105,12),('26bd',717,327,250,8)]),
 dict(n=19,bg='#ff7164',fg=INK,lines=[('МУСЯ,',93),('ЭТО ТЫ?',80)],emojis=[('1f431',703,267,230,-6),('1f431',820,369,120,14)]),
 dict(n=20,bg='#63e2ff',fg=INK,lines=[('ПЛАКСИК',82)],emojis=[('1f439',690,277,235,-7),('1f62d',820,372,135,8)]),
 dict(n=21,bg='#ffd84a',fg=INK,lines=[('ХОМЯК',94),('КАРБЫШ',86)],emojis=[('1f439',699,270,230,-5),('1f620',812,373,150,10)]),
]
def make(c):
    fg=c['fg']; bg=c['bg']; stars_fill=fg; is_dark=(fg==CREAM)
    parts=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600">']
    parts.append(f'<rect width="960" height="600" fill="{bg}"/>')
    parts.append(f'<circle cx="758" cy="294" r="244" fill="{fg}"/>')
    parts.append(f'<circle cx="758" cy="294" r="216" fill="none" stroke="{bg}" stroke-width="3" stroke-dasharray="5 14" opacity=".42"/>')
    # dotted corner pattern
    parts.append('<defs><pattern id="d" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.1" fill="currentColor"/></pattern></defs>')
    parts.append(f'<rect x="0" y="0" width="310" height="154" fill="url(#d)" color="{fg}" opacity=".22"/>')
    # poster small kicker
    parts.append(f'<text x="56" y="66" font-family="Arial Black, Segoe UI Black, sans-serif" font-size="17" font-weight="900" letter-spacing="2.6" fill="{fg}" opacity=".76">МЕМ · 2026</text>')
    # emojis
    for code,cx,cy,size,rot in c['emojis']:
        parts.append(emoji(code,cx,cy,size,rot))
    # decorative stars
    parts.append(star(493,86,17,fg,8)); parts.append(star(509,122,8,bg,20)); parts.append(star(60,552,10,fg,-12))
    # text block bottom-left
    lines=c['lines']; gap=10
    baselines=[0.0]*len(lines); baselines[-1]=530.0
    for i in range(len(lines)-2,-1,-1):
        baselines[i]=baselines[i+1]-(max(lines[i][1],lines[i+1][1])*.93+gap)
    for (text,sz),y in zip(lines,baselines):
        parts.append(f'<text x="54" y="{y:.1f}" font-family="Arial Black, Segoe UI Black, sans-serif" font-size="{sz}" font-weight="900" letter-spacing="-{sz*.028:.1f}" fill="{fg}">{escape(text)}</text>')
    parts.append('</svg>')
    return ''.join(parts)
for c in CARDS:
    (OUT/f'm{c["n"]:02d}.svg').write_text(make(c),encoding='utf-8')
print('generated',len(CARDS),'posters ->',OUT)
