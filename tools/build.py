#!/usr/bin/env python3
"""Assemble World Explorer 360 into one HTML file and an installable app folder.
Usage (from the project folder):  python3 -I tools/build.py
Add or edit a country: change data/profiles/<ISO3>.json (see tools/PROFILE_SPEC.md), then build again."""
import base64, glob, json, os, re, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
rd = lambda p: open(p, encoding='utf-8').read()
js = lambda p: json.loads(rd(p))

leaders = js('data/leaders.json'); checked = leaders.pop('_checked', '')
fixes = js('data/fixes.json')

def read_rulers():
    out = {}
    for line in rd('data/rulers.txt').splitlines():
        if not line.strip() or line.startswith('#'): continue
        p = line.split('|')
        people = [{'role': p[i], 'n': p[i + 1], 'zh': p[i + 2], 'w': (p[i + 3] if i + 3 < len(p) else '') or p[i + 1]} for i in range(1, len(p) - 2, 4) if p[i]]
        out[p[0]] = people
    return out
rulers = read_rulers()

def num(text):
    """First number in a Factbook string, with million/billion/trillion, plus the year it refers to."""
    if not text: return None
    t = str(text)
    m = re.search(r'(-?)\$?\s?(\d[\d,]*(?:\.\d+)?)\s*(trillion|billion|million)?', t)
    if not m: return None
    v = float(m.group(2).replace(',', ''))
    v *= {'trillion': 1e12, 'billion': 1e9, 'million': 1e6, None: 1}[m.group(3)]
    if m.group(1) or t[:m.start()].strip().endswith('-'): v = -v
    y = re.search(r'\((?:FY)?\s?(\d{4})(?:/\d{2,4})?\s*(?:est\.)?\)', t)
    return [v, y.group(1) if y else '']

IND = ['population', 'areaTotal', 'gdp', 'gdpPPP', 'gdpPC', 'growth', 'inflation', 'unemp', 'debt', 'exportsVal', 'lifeExp', 'infantMort',
       'fertility', 'medianAge', 'literacy', 'eduExp', 'healthExp', 'physicians', 'internet', 'urban', 'electricity', 'co2', 'military']

countries = {}
for f in sorted(glob.glob('data/base/*.json')):
    b = js(f); k = b['iso3']
    pf = f'data/profiles/{k}.json'
    p = js(pf) if os.path.exists(pf) else None
    fx = fixes.get(k, {})
    fb = b['fb']
    fb.update(fx.get('fb', {}))
    for field, old, new in fx.get('replace', []):
        if field in fb: fb[field] = fb[field].replace(old, new)
    if p:
        p.setdefault('zh', {}).update(fx.get('zhfb', {}))
        if p['zh'].get('highest'):
            for field, old, new in fx.get('replace', []):
                if field in p['zh']: p['zh'][field] = p['zh'][field].replace(old, new)
    if 'currencies' in fx: b['currencies'] = fx['currencies']
    if fx.get('note'): b['fixNote'] = [fx['note'], fx.get('noteZh', fx['note'])]
    if k in leaders: b['lead'] = leaders[k]
    if k in rulers: b['ruler'] = rulers[k]
    ind = {}
    for key in IND:
        r = num(fb.get(key))
        if r: ind[key] = r
    if 'population' in ind and 'areaTotal' in ind and ind['areaTotal'][0] > 0:
        ind['density'] = [ind['population'][0] / ind['areaTotal'][0], ind['population'][1]]
    ind['unesco'] = [len(b['unesco']), '2026']
    ind['neighbours'] = [len(b['borders']), '']
    b['ind'] = ind
    b['p'] = p
    countries[k] = b

flags = {b['iso2']: rd(f"vendor/flags/{b['iso2'].lower()}.svg") for b in countries.values()}
uri = lambda p, mime: f'data:{mime};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
data = {
    'built': '2027-01-02', 'leadersChecked': checked, 'c': countries, 'flags': flags,
    'topo': js('vendor/countries.topo.json'), 'water': js('vendor/water.json'),
    'disputed': js('vendor/disputed.json'), 'places': js('vendor/places.json'),
}
blob = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
libs = '\n'.join(rd(f'vendor/{n}') for n in ['d3-array.min.js', 'd3-geo.min.js', 'topojson-client.min.js'])
app = '\n'.join(rd(f'src/{n}') for n in ['core.js', 'popup.js', 'globe.js', 'maps.js', 'country.js', 'leaders.js', 'pages.js'])
html = rd('src/index.html')
for key, val in {'/*CSS*/': rd('src/style.css'), '/*LIBS*/': libs, '/*APP*/': app,
                 '"__DATA__"': blob(data), '"__TEX__"': blob({'earth': uri('vendor/earth.jpg', 'image/jpeg'), 'topo': uri('vendor/topo.png', 'image/png')})}.items():
    assert html.count(key) == 1, key
    html = html.replace(key, val)

os.makedirs('dist', exist_ok=True); os.makedirs('app', exist_ok=True)
open('dist/world-explorer-360.html', 'w', encoding='utf-8').write(html)
missing = [k for k, v in countries.items() if not v['p']]
print(len(countries), 'countries,', len(missing), 'without profile', missing[:10])
print('html MB', round(os.path.getsize('dist/world-explorer-360.html') / 1e6, 2))

# installable phone app: the same page plus manifest, icons and service worker
import subprocess, sys
shutil.copy('dist/world-explorer-360.html', 'app/index.html')
subprocess.run([sys.executable, '-I', 'tools/add_pwa.py', 'app', 'World Explorer 360', 'World 360', '#1f6fb2', 'globe', '#1f6fb2'], check=True)
