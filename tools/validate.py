#!/usr/bin/env python3
"""Check profile files: python3 -I validate.py ISO3 [ISO3...] (run from project root)."""
import json, sys, re
def pair(x): return isinstance(x, list) and len(x) == 2 and all(isinstance(s, str) and s.strip() for s in x)
ok = True
for k in sys.argv[1:]:
    errs = []
    try: d = json.load(open(f'data/profiles/{k}.json'))
    except Exception as e: print(k, 'ERROR', e); ok = False; continue
    base = json.load(open(f'data/base/{k}.json'))
    def need(cond, msg):
        if not cond: errs.append(msg)
    need(d.get('iso3') == k, 'iso3')
    need(pair(d.get('intro')), 'intro')
    h = d.get('history') or []
    need(len(h) >= 6 and all(len(e) == 5 and all(isinstance(s, str) and s for s in e) for e in h), 'history: >=6 of [year,titleEn,titleZh,textEn,textZh]')
    for sec, keys in [('politics',['system','relations','challenges']),('society',['customs','education','health']),('culture',['dress','architecture','music','arts','lifestyle']),('nature',['ecosystems','challenges'])]:
        for q in keys: need(pair((d.get(sec) or {}).get(q)), f'{sec}.{q}')
    fest = d.get('festivals') or []
    need(len(fest) >= 2 and all(len(e) == 6 and isinstance(e[2], int) and 0 <= e[2] <= 12 for e in fest), 'festivals [en,zh,month,textEn,textZh,wiki]')
    for sec, n, extra in [('food',4,['type']),('landmarks',4,['lat','lon']),('gems',2,['lat','lon']),('wildlife',2,[]),('parks',1,['lat','lon']),('people',4,['cat','life'])]:
        a = d.get(sec) or []
        need(len(a) >= n or (k == 'VAT' and sec in ('parks','wildlife')), f'{sec}: >={n}')
        for it in a:
            need(pair(it.get('n')) and pair(it.get('d')) and isinstance(it.get('wiki'), str) and all(e in it for e in extra), f'{sec} item {it.get("n")}')
            if 'lat' in extra:
                need(isinstance(it.get('lat'), (int, float)) and -90 <= it['lat'] <= 90 and isinstance(it.get('lon'), (int, float)) and -180 <= it['lon'] <= 180, f'{sec} coords {it.get("n")}')
    need(pair(d.get('ingredients')) and pair(d.get('cuisines')), 'ingredients/cuisines')
    t = d.get('travel') or {}
    need(pair(t.get('season')) and pair(t.get('transport')), 'travel.season/transport')
    it = t.get('itinerary') or []
    need(len(it) >= 3 and all(len(e) == 3 for e in it), 'travel.itinerary [days,en,zh]')
    b = t.get('budget')
    need(isinstance(b, list) and len(b) == 3 and all(isinstance(x, (int, float)) for x in b) and b[0] <= b[1] <= b[2], 'travel.budget [low,mid,high]')
    need(isinstance(d.get('zh'), dict) and len(d['zh']) >= 10, 'zh translations')
    uz = d.get('unescoZh') or {}
    miss = [s['id'] for s in base['unesco'] if s['id'] not in uz]
    need(not miss, f'unescoZh missing {miss[:8]}')
    v = d.get('video')
    need(v is None or (isinstance(v, dict) and re.fullmatch(r'[A-Za-z0-9_-]{11}', v.get('id','')) and v.get('title')), 'video')
    if errs: ok = False; print(k, 'FAIL', errs[:8])
    else: print(k, 'OK')
sys.exit(0 if ok else 1)
