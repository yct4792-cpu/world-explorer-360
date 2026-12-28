"""画应用图标：icon-192.png、icon-512.png、icon-mask-512.png、apple-touch-icon.png
用法: python3 make_icons.py <页面文件夹> <图案> <背景色>
图案: crescent coin usa greece ukflag sun globe eustars chakra letter rings hibiscus chip"""
import sys, math
from PIL import Image, ImageDraw

def star(d, cx, cy, R, fill, rot=-90, ratio=0.382):
    pts = []
    for i in range(10):
        a = math.radians(rot + i * 36)
        r = R if i % 2 == 0 else R * ratio
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    d.polygon(pts, fill=fill)

def draw(kind, S, bg, k):
    """k: 图案缩放（可遮罩图标用较小的值，让图案留在安全区内）"""
    im = Image.new('RGB', (S, S), bg); d = ImageDraw.Draw(im); c = S / 2
    if kind == 'crescent':
        r1 = S*.30*k; cx = c - S*.07*k
        d.ellipse([cx-r1, c-r1, cx+r1, c+r1], fill='white')
        r2 = S*.24*k; cx2 = cx + S*.075*k
        d.ellipse([cx2-r2, c-r2, cx2+r2, c+r2], fill=bg)
        star(d, c + S*.16*k, c, S*.10*k, 'white', rot=180)
    elif kind == 'coin':  # 方孔铜钱
        r = S*.34*k; gold = (226, 178, 72)
        d.ellipse([c-r, c-r, c+r, c+r], fill=gold)
        r2 = S*.29*k; d.ellipse([c-r2, c-r2, c+r2, c+r2], outline=bg, width=max(2, int(S*.015)))
        h = S*.09*k; d.rectangle([c-h, c-h, c+h, c+h], fill=bg)
    elif kind == 'usa':
        n = 7; sh = S / n
        for i in range(n):
            d.rectangle([0, i*sh, S, (i+1)*sh], fill=(178, 34, 52) if i % 2 == 0 else 'white')
        d.ellipse([c-S*.30*k, c-S*.30*k, c+S*.30*k, c+S*.30*k], fill=bg)
        star(d, c, c + S*.02*k, S*.22*k, 'white')
    elif kind == 'greece':
        n = 9; sh = S / n; blue = bg
        for i in range(n):
            d.rectangle([0, i*sh, S, (i+1)*sh], fill=blue if i % 2 == 0 else 'white')
        cw = sh * 5; d.rectangle([0, 0, cw, cw], fill=blue)
        d.rectangle([cw/2 - sh/2, 0, cw/2 + sh/2, cw], fill='white')
        d.rectangle([0, cw/2 - sh/2, cw, cw/2 + sh/2], fill='white')
    elif kind == 'ukflag':
        red = (200, 16, 46); w1 = S*.20; w2 = S*.07
        d.line([0, 0, S, S], fill='white', width=int(S*.18)); d.line([0, S, S, 0], fill='white', width=int(S*.18))
        d.line([0, 0, S, S], fill=red, width=int(S*.06)); d.line([0, S, S, 0], fill=red, width=int(S*.06))
        d.rectangle([c-w1/2-S*.04, 0, c+w1/2+S*.04, S], fill='white'); d.rectangle([0, c-w1/2-S*.04, S, c+w1/2+S*.04], fill='white')
        d.rectangle([c-w1/2, 0, c+w1/2, S], fill=red); d.rectangle([0, c-w1/2, S, c+w1/2], fill=red)
    elif kind == 'rings':  # 三环（三个传统）
        r = S*.19*k; w = max(3, int(S*.045*k))
        for dx, dy, col in ((-.11, -.07, (96, 165, 250)), (.11, -.07, (196, 181, 253)), (0, .12, (134, 239, 172))):
            x, y = c + S*dx*k, c + S*dy*k; d.ellipse([x-r, y-r, x+r, y+r], outline=col, width=w)
    elif kind == 'sun':
        r = S*.30*k; d.ellipse([c-r, c-r, c+r, c+r], fill=(188, 0, 45))
    elif kind == 'globe':
        r = S*.32*k; w = max(3, int(S*.025)); col = 'white'
        d.ellipse([c-r, c-r, c+r, c+r], outline=col, width=w)
        for f in (.45, .8):
            d.ellipse([c-r*f, c-r, c+r*f, c+r], outline=col, width=w)
        d.line([c, c-r, c, c+r], fill=col, width=w)
        for y in (-.5, 0, .5):
            hw = r*math.sqrt(1-y*y); d.line([c-hw, c+y*r, c+hw, c+y*r], fill=col, width=w)
        star(d, c + r*.95, c - r*.95, S*.09*k, (255, 204, 0))
    elif kind == 'eustars':
        R = S*.29*k
        for i in range(12):
            a = math.radians(i*30 - 90)
            star(d, c + R*math.cos(a), c + R*math.sin(a), S*.055*k, (255, 204, 0))
    elif kind == 'chakra':  # 三色底加法轮
        d.rectangle([0, 0, S, S/3], fill=(255, 153, 51)); d.rectangle([0, S/3, S, S*2/3], fill='white'); d.rectangle([0, S*2/3, S, S], fill=(19, 136, 8))
        navy = (6, 3, 141); r = S*.27*k; w = max(3, int(S*.028*k))
        d.ellipse([c-r-S*.03*k, c-r-S*.03*k, c+r+S*.03*k, c+r+S*.03*k], fill='white')
        d.ellipse([c-r, c-r, c+r, c+r], outline=navy, width=w)
        for i in range(24):
            a = math.radians(i*15)
            d.line([c, c, c+(r-w/2)*math.cos(a), c+(r-w/2)*math.sin(a)], fill=navy, width=max(2, int(S*.009*k)))
        h = S*.05*k; d.ellipse([c-h, c-h, c+h, c+h], fill=navy)
    elif kind == 'hibiscus':  # 大红花（马来西亚国花）
        R = S*.19*k; red = (214, 30, 46)
        for i in range(5):
            a = math.radians(i*72 - 90)
            x, y = c + S*.17*k*math.cos(a), c + S*.17*k*math.sin(a)
            d.ellipse([x-R, y-R, x+R, y+R], fill=red, outline=(150, 12, 30), width=max(2, int(S*.008)))
        h = S*.09*k; d.ellipse([c-h, c-h, c+h, c+h], fill=(130, 8, 28))
        yellow = (255, 204, 0); tx, ty = c + S*.23*k, c - S*.23*k
        d.line([c, c, tx, ty], fill=yellow, width=max(3, int(S*.028*k)))
        for dx, dy in ((0, 0), (-.05, -.02), (.02, .05), (.05, -.04), (-.01, -.07), (.07, .01)):
            r = S*.022*k; x, y = tx + S*dx*k, ty + S*dy*k; d.ellipse([x-r, y-r, x+r, y+r], fill=yellow)
    elif kind == 'chip':  # 芯片：方形封装、引脚、中间叠层纳米片
        h = S*.25*k; gold = (242, 190, 66); w = max(3, int(S*.032*k))
        for i in range(-1, 2):
            o = i*S*.13*k
            for a, b in ((c-h-S*.09*k, c-h), (c+h, c+h+S*.09*k)):
                d.rectangle([c+o-w, a, c+o+w, b], fill=gold); d.rectangle([a, c+o-w, b, c+o+w], fill=gold)
        d.rounded_rectangle([c-h, c-h, c+h, c+h], radius=S*.04*k, fill='white')
        for i in (-1, 0, 1):
            y = c + i*S*.12*k; d.rounded_rectangle([c-S*.16*k, y-S*.035*k, c+S*.16*k, y+S*.035*k], radius=S*.02*k, fill=bg)
    return im

def make(folder, kind, bg):
    bg = tuple(int(bg.lstrip('#')[i:i+2], 16) for i in (0, 2, 4))
    big = 2048
    full = draw(kind, big, bg, 1.0)
    mask = draw(kind, big, bg, 0.78)
    full.resize((512, 512), Image.LANCZOS).save(f'{folder}/icon-512.png')
    full.resize((192, 192), Image.LANCZOS).save(f'{folder}/icon-192.png')
    full.resize((180, 180), Image.LANCZOS).save(f'{folder}/apple-touch-icon.png')
    mask.resize((512, 512), Image.LANCZOS).save(f'{folder}/icon-mask-512.png')

if __name__ == '__main__':
    make(sys.argv[1], sys.argv[2], sys.argv[3])
