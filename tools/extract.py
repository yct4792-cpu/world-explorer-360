#!/usr/bin/env python3
"""Build data/base/<ISO3>.json from the World Factbook archive + world-countries + UNESCO snapshot.
Usage: python3 -I extract.py <factbook.json dir> <world-countries countries.json> <unesco data.json> <out base dir>"""
import json, glob, re, sys, os, html
FB, WC, UN, OUT = sys.argv[1:5]
def clean(s):
    if not isinstance(s, str): return s
    s = re.sub(r'<br\s*/?>', '\n', s); s = re.sub(r'</p>\s*<p>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    return re.sub(r'[ \t]+', ' ', html.unescape(s)).strip()
def get(d, *path):
    for p in path:
        if not isinstance(d, dict) or p not in d: return None
        d = d[p]
    return d
def txt(d, *path):
    v = get(d, *path)
    if isinstance(v, dict): v = v.get('text')
    return clean(v) or None
def latest(d, sec, field):
    """Newest yearly value of a multi-year factbook field."""
    v = get(d, sec, field)
    if not isinstance(v, dict): return None
    if 'text' in v: return clean(v['text'])
    ys = sorted([k for k in v if re.search(r'\d{4}$', k)], key=lambda k: k[-4:], reverse=True)
    return txt(v, ys[0]) if ys else None
books = {}
for f in glob.glob(FB + '/*/*.json'):
    if '/meta/' in f or '/oceans/' in f or '/world/' in f: continue
    d = json.load(open(f))
    code = txt(d, 'Communications', 'Internet country code')
    if code:
        for c in re.findall(r'\.[a-z]{2}\b', code.split(';')[0]):
            books.setdefault(c, []).append((os.path.basename(f), f, d))
SPECIAL = {'GBR':'uk','PSE':'we','UNK':'kv','ESH':'wi','VAT':'vt','USA':'us','SDN':'su','SSD':'od','SRB':'ri','MNE':'mj',
           'CUB':'cu','SXM':'nn','COG':'cf','COD':'cg','TLS':'tt','TWN':'tw','CIV':'iv','MMR':'bm','PNG':'pp','FSM':'fm',
           'GNB':'pu','GNQ':'ek','ERI':'er','NRU':'nr','SOM':'so','STP':'tp','VCT':'vc','KNA':'sc','LCA':'st','BIH':'bk'}
byfile = {os.path.basename(f)[:-5]: f for f in glob.glob(FB + '/*/*.json')}
wc = json.load(open(WC))
unesco = [x['properties'] | {'lon': x['geometry']['coordinates'][0], 'lat': x['geometry']['coordinates'][1]}
          for x in json.load(open(UN))['features']] if 'features' in json.load(open(UN)) else None
if unesco is None:
    u = json.load(open(UN))
    fc = [v for v in u.values() if isinstance(v, dict) and 'features' in v] or [u]
    unesco = [x['properties'] | {'lon': x['geometry']['coordinates'][0], 'lat': x['geometry']['coordinates'][1]} for x in fc[0]['features']]
ALIAS = {'USA':['United States','United States of America'],'GBR':['United Kingdom','United Kingdom of Great Britain and Northern Ireland'],
 'RUS':['Russian Federation','Russia'],'IRN':['Iran','Iran (Islamic Republic of)'],'KOR':['Republic of Korea','South Korea'],
 'PRK':["Democratic People's Republic of Korea",'North Korea'],'SYR':['Syrian Arab Republic','Syria'],'BOL':['Bolivia','Bolivia (Plurinational State of)'],
 'VEN':['Venezuela','Venezuela (Bolivarian Republic of)'],'TZA':['United Republic of Tanzania','Tanzania'],'LAO':["Lao People's Democratic Republic",'Laos'],
 'MDA':['Republic of Moldova','Moldova'],'VNM':['Viet Nam','Vietnam'],'TUR':['Turkey','Türkiye','Turkiye'],'CZE':['Czechia','Czech Republic'],
 'MKD':['North Macedonia'],'FSM':['Micronesia (Federated States of)','Micronesia'],'PSE':['State of Palestine','Palestine'],
 'VAT':['Holy See','Vatican City State','Vatican City'],'CIV':["Côte d'Ivoire",'Ivory Coast'],'CPV':['Cabo Verde','Cape Verde'],
 'SWZ':['Eswatini','Swaziland'],'TLS':['Timor-Leste'],'MMR':['Myanmar'],'COD':['Democratic Republic of the Congo'],'COG':['Congo'],
 'NLD':['Netherlands','Netherlands (Kingdom of the)'],'GMB':['Gambia','Gambia (the)']}
STATUS = {
 'PSE':('observer','UN non-member observer State since 2012. Recognised as a state by many UN members, not by all; borders and Jerusalem are disputed.','2012年起为联合国非会员观察员国。许多联合国会员国承认其为国家，但并非全部；边界和耶路撒冷地位存在争议。'),
 'VAT':('observer','The Holy See is a UN non-member observer State; Vatican City is its territory.','教廷是联合国非会员观察员国；梵蒂冈城是其领土。'),
 'TWN':('other','Not a UN member. Governed separately from mainland China by its own government (the Republic of China). The People\'s Republic of China claims it; few states have formal diplomatic ties with Taipei. Listed here for information, without taking a position on status.','非联合国会员。由其自身政府（中华民国）管理，与中国大陆分治。中华人民共和国主张对其拥有主权；仅少数国家与台北保持正式外交关系。本书仅作资料介绍，不对其地位表态。'),
 'UNK':('other','Not a UN member. Declared independence from Serbia in 2008; recognised by around half of UN members and not by Serbia, China or Russia among others. Listed for information, without taking a position.','非联合国会员。2008年宣布脱离塞尔维亚独立；约半数联合国会员国承认，塞尔维亚、中国、俄罗斯等不承认。本书仅作资料介绍，不表态。'),
 'ESH':('other','A non-self-governing territory on the UN list. Morocco controls most of it; the Polisario Front claims it as the Sahrawi Arab Democratic Republic. Listed for information, without taking a position.','联合国非自治领土名单上的地区。摩洛哥控制大部分地区；波利萨里奥阵线主张其为阿拉伯撒哈拉民主共和国。本书仅作资料介绍，不表态。')}
os.makedirs(OUT, exist_ok=True); missing = []; n = 0
for c in wc:
    k = c['cca3']
    if not (c['unMember'] or k in STATUS): continue
    status = STATUS.get(k, ('member', '', ''))
    d = None
    if k in SPECIAL and SPECIAL[k] in byfile: d = json.load(open(byfile[SPECIAL[k]])); src = byfile[SPECIAL[k]]
    else:
        for t in c['tld']:
            if t in books and len(books[t]) == 1: src, d = books[t][0][1], books[t][0][2]; break
    if d is None: missing.append(k); d = {}; src = None
    G, P, E, S, V = 'Geography', 'People and Society', 'Economy', 'Government', 'Environment'
    f = {}
    def put(key, val):
        if val: f[key] = val
    put('background', txt(d,'Introduction','Background'))
    put('areaTotal', txt(d,G,'Area','total ') or txt(d,G,'Area','total'))
    put('climate', txt(d,G,'Climate')); put('terrain', txt(d,G,'Terrain'))
    put('highest', txt(d,G,'Elevation','highest point')); put('lowest', txt(d,G,'Elevation','lowest point')); put('meanElev', txt(d,G,'Elevation','mean elevation'))
    put('resources', txt(d,G,'Natural resources')); put('hazards', txt(d,G,'Natural hazards')); put('coast', txt(d,G,'Coastline')); put('location', txt(d,G,'Location')); put('borderKm', txt(d,G,'Land boundaries','total'))
    for u in ('agricultural land','forest','other'):
        put('land_' + u.split()[0], txt(d,G,'Land use',u))
    put('population', txt(d,P,'Population','total') or txt(d,P,'Population'))
    put('nationality', txt(d,P,'Nationality','adjective'))
    for key, name in [('ethnic','Ethnic groups'),('religions','Religions'),('medianAge','Median age'),('popGrowth','Population growth rate'),('urban','Urbanization'),('lifeExp','Life expectancy at birth'),('fertility','Total fertility rate'),('infantMort','Infant mortality rate'),('maternalMort','Maternal mortality ratio'),('healthExp','Health expenditure'),('physicians','Physician density'),('beds','Hospital bed density'),('eduExp','Education expenditure'),('literacy','Literacy'),('schoolYears','School life expectancy (primary to tertiary education)'),('water','Drinking water source'),('obesity','Obesity - adult prevalence rate')]:
        v = get(d,P,name)
        if not v: continue
        if key == 'religions' or key == 'ethnic': put(key, txt(d,P,name))
        elif key == 'urban': put(key, txt(d,P,name,'urban population'))
        elif key == 'lifeExp': put(key, txt(d,P,name,'total population'))
        elif key == 'infantMort' or key == 'medianAge': put(key, txt(d,P,name,'total'))
        elif key == 'literacy': put(key, txt(d,P,name,'total population'))
        elif key == 'schoolYears': put(key, txt(d,P,name,'total'))
        else: put(key, latest(d,P,name) or txt(d,P,name, next(iter(v))))
    lv = get(d,P,'Languages') or {}
    put('languages', txt(d,P,'Languages','Languages') or txt(d,P,'Languages'))
    for a in ('0-14 years','15-64 years','65 years and over'):
        put('age_' + a.split()[0].replace('-','_'), txt(d,P,'Age structure',a))
    put('cities', txt(d,P,'Major urban areas - population'))
    put('envIssues', txt(d,V,'Environmental issues') or txt(d,V,'Environment - current issues'))
    put('co2', txt(d,V,'Carbon dioxide emissions','total emissions'))
    put('govType', txt(d,S,'Government type')); put('capitalFB', txt(d,S,'Capital','name')); put('legal', txt(d,S,'Legal system')); put('constitution', txt(d,S,'Constitution','history'))
    put('suffrage', txt(d,S,'Suffrage')); put('admin', txt(d,S,'Administrative divisions'))
    put('headState', txt(d,S,'Executive branch','chief of state')); put('headGov', txt(d,S,'Executive branch','head of government')); put('cabinet', txt(d,S,'Executive branch','cabinet'))
    put('electionProcess', txt(d,S,'Executive branch','election/appointment process')); put('lastElection', txt(d,S,'Executive branch','most recent election date') or txt(d,S,'Executive branch','election results')); put('electionResults', txt(d,S,'Executive branch','election results')); put('nextElection', txt(d,S,'Executive branch','expected date of next election'))
    legs = []
    for sec in ('Legislative branch','Legislative branch - lower chamber','Legislative branch - upper chamber'):
        L = get(d,S,sec)
        if not isinstance(L, dict): continue
        o = {}
        for key, name in [('name','legislature name'),('name','chamber name'),('structure','legislative structure'),('seats','number of seats'),('system','electoral system'),('term','term in office'),('last','most recent election date'),('parties','parties elected and seats per party'),('next','expected date of next election'),('women','percentage of women in chamber')]:
            v = txt(d,S,sec,name)
            if v: o[key] = v
        if o: legs.append(o)
    if legs: f['legislature'] = legs
    put('judiciary', txt(d,S,'Judicial branch','highest court(s)')); put('parties', txt(d,S,'Political parties')); put('orgs', txt(d,S,'International organization participation'))
    put('independence', txt(d,S,'Independence')); put('holiday', txt(d,S,'National holiday')); put('symbols', txt(d,S,'National symbol(s)')); put('colors', txt(d,S,'National color(s)'))
    put('anthem', txt(d,S,'National anthem(s)','title')); put('flagDesc', txt(d,S,'Flag') or txt(d,S,'Flag','description'))
    put('overview', txt(d,E,'Economic overview'))
    for key, name in [('gdpPPP','Real GDP (purchasing power parity)'),('growth','Real GDP growth rate'),('gdpPC','Real GDP per capita'),('inflation','Inflation rate (consumer prices)'),('unemp','Unemployment rate'),('debt','Public debt'),('exportsVal','Exports'),('importsVal','Imports')]:
        put(key, latest(d,E,name))
    put('gdp', txt(d,E,'GDP (official exchange rate)'))
    put('industries', txt(d,E,'Industries')); put('agri', txt(d,E,'Agricultural products')); put('labor', txt(d,E,'Labor force'))
    put('poverty', txt(d,E,'Population below poverty line')); put('gini', latest(d,E,'Gini Index coefficient - distribution of family income'))
    put('expPartners', txt(d,E,'Exports - partners')); put('expGoods', txt(d,E,'Exports - commodities')); put('impPartners', txt(d,E,'Imports - partners')); put('impGoods', txt(d,E,'Imports - commodities'))
    put('currencyRate', latest(d,E,'Exchange rates'))
    for key, name in [('gdp_agri','agriculture'),('gdp_ind','industry'),('gdp_serv','services')]:
        put(key, txt(d,E,'GDP - composition, by sector of origin',name))
    put('electricity', txt(d,'Energy','Electricity access','electrification - total population'))
    gen = get(d,'Energy','Electricity generation sources')
    if isinstance(gen, dict): f['energyMix'] = {k2: clean(v.get('text')) for k2, v in gen.items() if isinstance(v, dict)}
    put('internet', txt(d,'Communications','Internet users','percent of population')); put('mobile', txt(d,'Communications','Telephones - mobile cellular','subscriptions per 100 inhabitants'))
    put('airports', txt(d,'Transportation','Airports')); put('rail', txt(d,'Transportation','Railways','total')); put('ports', txt(d,'Transportation','Ports','total ports'))
    put('military', latest(d,'Military and Security','Military expenditures'))
    put('heritageN', txt(d,S,'National heritage','total World Heritage Sites'))
    names = set([c['name']['common'], c['name']['official']] + ALIAS.get(k, []))
    def in_country(s):
        cs = s['country']
        return any(re.search(r'(^|,)\s*' + re.escape(n2) + r'\s*(,|$)', cs) for n2 in names)
    heritage = [{'id': s['id'], 'name': clean(s['name']), 'year': s['year'], 'cat': s['category'], 'url': s['url'], 'lat': round(s['lat'],3), 'lon': round(s['lon'],3), 'danger': s['danger'], 'shared': ',' in s['country']} for s in unesco if in_country(s)]
    heritage.sort(key=lambda s: (s['year'], s['name']))
    cur = [{'code': cc, 'name': v.get('name'), 'symbol': v.get('symbol')} for cc, v in (c['currencies'] or {}).items()] if isinstance(c['currencies'], dict) else []
    out = {'iso3': k, 'iso2': c['cca2'], 'num': c['ccn3'], 'name': c['name']['common'], 'official': c['name']['official'],
           'zh': c['translations'].get('zho',{}).get('common'), 'zhOfficial': c['translations'].get('zho',{}).get('official'),
           'region': c['region'], 'subregion': c['subregion'], 'capital': c['capital'], 'latlng': c['latlng'], 'area': c['area'],
           'borders': c['borders'], 'landlocked': c['landlocked'], 'currencies': cur, 'langs': list((c['languages'] or {}).values()),
           'demonym': (c.get('demonyms') or {}).get('eng',{}).get('m'), 'calling': c['idd'].get('root','') + (c['idd']['suffixes'][0] if len(c['idd'].get('suffixes') or [])==1 else ''),
           'tld': c['tld'][:2], 'status': status[0], 'statusNote': status[1], 'statusNoteZh': status[2],
           'fbFile': src.split('factbook.json/')[-1] if src else None, 'fb': f, 'unesco': heritage}
    json.dump(out, open(f'{OUT}/{k}.json','w'), ensure_ascii=False, separators=(',',':')); n += 1
print(n, 'written; no factbook:', missing)
