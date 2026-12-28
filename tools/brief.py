#!/usr/bin/env python3
"""Print the source facts a profile writer needs: python3 -I brief.py ISO3 [ISO3...] (run from project root)."""
import json, sys
KEYS = ['capitalFB','climate','terrain','highest','lowest','resources','hazards','ethnic','languages','religions','govType','headState','headGov','independence','holiday','symbols','colors','industries','agri','expGoods','impGoods','expPartners','impPartners','envIssues','overview']
for k in sys.argv[1:]:
    d = json.load(open(f'data/base/{k}.json'))
    print(f"\n=== {k} | {d['name']} | {d['zh']} | capital: {', '.join(d['capital'])} | status: {d['status']}")
    for f in KEYS:
        v = d['fb'].get(f)
        if v:
            v = str(v).replace('\n', ' ')
            print(f"{f}: {v[:450]}")
    if d['unesco']: print('UNESCO: ' + '; '.join(f"{s['id']}={s['name']}" for s in d['unesco']))
