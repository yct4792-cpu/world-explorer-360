// Build compact map layers from Natural Earth. node mapbuild.mjs <node_modules> <ne geojson dir> <project dir>
import fs from 'fs';
import path from 'path';
const [NM, NE, ROOT] = process.argv.slice(2);
const geo = await import(path.join(NM, 'd3-geo/dist/d3-geo.mjs'));
const { topology } = await import(path.join(NM, 'topojson-server/src/index.js'));
const simp = await import(path.join(NM, 'topojson-simplify/src/index.js'));
const read = f => JSON.parse(fs.readFileSync(path.join(NE, f + '.geojson'))).features;
const base = fs.readdirSync(path.join(ROOT, 'data/base')).map(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/base', f))));
const ids = new Set(base.map(b => b.iso3));
const ALIAS = { KOS: 'UNK', SAH: 'ESH', PSX: 'PSE', SDS: 'SSD' };
const isoOf = p => {
  for (const c of [p.ISO_A3, p.ISO_A3_EH, p.ADM0_A3]) { if (ids.has(c)) return c; if (ALIAS[c]) return ALIAS[c]; }
  return p.ADM0_A3;
};
const round = (c, k = 100) => typeof c[0] === 'number' ? [Math.round(c[0] * k) / k, Math.round(c[1] * k) / k] : c.map(x => round(x, k));

// ---- countries (ISO 3166 point of view)
const feats = read('ne_10m_admin_0_countries_iso').filter(f => f.properties.ADM0_A3 !== 'ATA').map(f => ({
  type: 'Feature', geometry: f.geometry,
  properties: { i: isoOf(f.properties), n: f.properties.NAME_LONG || f.properties.NAME, z: f.properties.NAME_ZH || null }
}));
const ant = read('ne_10m_admin_0_countries_iso').find(f => f.properties.ADM0_A3 === 'ATA');
if (ant) feats.push({ type: 'Feature', geometry: ant.geometry, properties: { i: 'ATA', n: 'Antarctica', z: '南极洲' } });
const kos = read('ne_50m_admin_0_countries').find(f => f.properties.ADM0_A3 === 'KOS');
if (kos) feats.push({ type: 'Feature', geometry: kos.geometry, properties: { i: 'UNK', n: 'Kosovo', z: '科索沃' } });
let topo = topology({ c: { type: 'FeatureCollection', features: feats } }, 2e5);
topo = simp.presimplify(topo, simp.sphericalTriangleArea);
topo = simp.simplify(topo, 3.5e-7);
// drop tiny islands, but never the largest polygon of a place
for (const g of topo.objects.c.geometries) {
  if (g.type !== 'MultiPolygon') continue;
  const sized = g.arcs.map(poly => ({ poly, a: poly[0].reduce((s, i) => s + topo.arcs[i < 0 ? ~i : i].length, 0) }));
  const max = Math.max(...sized.map(s => s.a));
  const keep = sized.filter((s, n) => s.a === max || s.a >= 6 || sized.length < 25);
  g.arcs = keep.map(s => s.poly);
}
// prune unused arcs and re-delta-encode
const client = await import(path.join(NM, 'topojson-client/src/index.js'));
let fc = client.feature(topo, topo.objects.c);
fc.features.forEach(f => { if (f.geometry) f.geometry.coordinates = round(f.geometry.coordinates, 1000); });
const clean = ring => ring.filter((p, i) => i === 0 || p[0] !== ring[i - 1][0] || p[1] !== ring[i - 1][1]);
for (const f of fc.features) {
  if (!f.geometry) continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  let out = polys.map(p => p.map(clean).filter(r => r.length >= 4)).filter(p => p.length);
  if (out.length) f.geometry = { type: 'MultiPolygon', coordinates: out };
}
const topo2 = topology({ c: fc }, 1e5);
fs.writeFileSync(path.join(ROOT, 'vendor/countries.topo.json'), JSON.stringify(topo2));
const have = new Set(fc.features.filter(f => f.geometry).map(f => f.properties.i));
console.log('countries', fc.features.length, 'without shape:', [...ids].filter(i => !have.has(i)));

// ---- rivers, lakes
const rivers = read('ne_50m_rivers_lake_centerlines').filter(f => f.geometry).map(f => ({ n: f.properties.name_en || f.properties.name || '', g: f.geometry.type, c: round(f.geometry.coordinates) }));
const big = read('ne_10m_rivers_lake_centerlines');
const zhByName = {};
for (const f of big) { const p = f.properties; const n = p.name_en || p.name; if (n && p.name_zh) zhByName[n] = p.name_zh; }
rivers.forEach(r => { if (zhByName[r.n]) r.z = zhByName[r.n]; });
const lakes = read('ne_50m_lakes').filter(f => f.geometry).map(f => ({ n: f.properties.name_en || f.properties.name || '', z: f.properties.name_zh || '', g: f.geometry.type, c: round(f.geometry.coordinates) }));
fs.writeFileSync(path.join(ROOT, 'vendor/water.json'), JSON.stringify({ rivers, lakes }));

// ---- disputed areas (neutral labels). Outdated entries in the source layer are left out.
const zhWho = { 'India': '印度', 'China': '中国', 'Pakistan': '巴基斯坦', 'Sudan': '苏丹', 'South Sudan': '南苏丹', 'France': '法国', 'Suriname': '苏里南', 'Guyana': '圭亚那', 'Israel': '以色列', 'Syria': '叙利亚', 'Kenya': '肯尼亚', 'Morocco': '摩洛哥', 'Western Sahara': '西撒哈拉', 'Cyprus': '塞浦路斯', 'Russia': '俄罗斯', 'Japan': '日本', 'Somalia': '索马里', 'Georgia': '格鲁吉亚', 'Moldova': '摩尔多瓦', 'Ukraine': '乌克兰' };
const disputed = [];
for (const f of read('ne_50m_admin_0_breakaway_disputed_areas')) {
  const p = f.properties; const note = (p.NOTE_BRK || '').trim(); const nm = p.BRK_NAME || p.NAME;
  if (!note || /Azer/.test(note) || (p.NAME === 'Ukraine' && /Self admin/.test(note))) continue;
  let en = note.replace(/Admin\. [Bb]y/g, 'Administered by').replace(/^Self admin\./, 'Self-administered');
  let zh = en.replace('Administered by ', '实际管辖：').replace('Self-administered', '自行管理').replace(/; Claimed by /, '；主张方：').replace(/^Claimed by /, '主张方：').replace(/; Ceded to China by Pakistan/, '；由巴基斯坦划给中国').replace(/ and /, '、');
  for (const [k, v] of Object.entries(zhWho).sort((a, b) => b[0].length - a[0].length)) zh = zh.split(k).join(v);
  disputed.push({ n: nm, en, zh, g: f.geometry.type, c: round(f.geometry.coordinates) });
}
fs.writeFileSync(path.join(ROOT, 'vendor/disputed.json'), JSON.stringify(disputed));
console.log('disputed', disputed.length, disputed.map(d => d.n + ' | ' + d.zh).join(' ; '));

// ---- cities, peaks, named regions per country
const places = {}; const add = (i, k, v) => ((places[i] ||= { cities: [], peaks: [], regions: [] })[k]).push(v);
const cities = read('ne_10m_populated_places_simple').map(f => f.properties);
const byC = {};
for (const p of cities) { const i = ids.has(p.iso_a2) ? p.iso_a2 : null; const code = ids.has(p.adm0_a3) ? p.adm0_a3 : ALIAS[p.adm0_a3] || p.adm0_a3; (byC[code] ||= []).push(p); }
for (const [code, arr] of Object.entries(byC)) {
  if (!ids.has(code)) continue;
  arr.sort((a, b) => (b.adm0cap - a.adm0cap) || (b.pop_max - a.pop_max));
  for (const p of arr.slice(0, 10)) add(code, 'cities', [p.name, +p.latitude.toFixed(2), +p.longitude.toFixed(2), p.pop_max, p.adm0cap ? 1 : 0]);
}
const countryAt = pt => { for (const f of [...fc.features].reverse()) if (f.geometry && geo.geoContains(f, pt)) return f.properties.i; return null; };
for (const f of read('ne_10m_geography_regions_elevation_points')) {
  const p = f.properties; const pt = f.geometry.coordinates; const c = countryAt(pt);
  if (c && ids.has(c) && p.name && p.elevation) add(c, 'peaks', [p.name_en || p.name, p.name_zh || '', +pt[1].toFixed(2), +pt[0].toFixed(2), Math.round(p.elevation)]);
}
const KIND = /Range|Desert|Plateau|Plain|Basin|Delta|Valley|Peninsula|Lowland|Depression/;
const boxes = fc.features.filter(f => f.geometry && ids.has(f.properties.i)).map(f => [f, geo.geoBounds(f)]);
for (const f of read('ne_10m_geography_regions_polys')) {
  const p = f.properties; if (!KIND.test(p.FEATURECLA) || !f.geometry) continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const ring = polys.map(x => x[0]).sort((a, b) => b.length - a.length)[0];
  const step = Math.max(1, Math.floor(ring.length / 40));
  const hit = {};
  for (let k = 0; k < ring.length; k += step) {
    const pt = ring[k];
    for (const [cf, b] of [...boxes].reverse()) {
      const inLon = b[0][0] <= b[1][0] ? pt[0] >= b[0][0] && pt[0] <= b[1][0] : pt[0] >= b[0][0] || pt[0] <= b[1][0];
      if (inLon && pt[1] >= b[0][1] && pt[1] <= b[1][1] && geo.geoContains(cf, pt)) { const h = (hit[cf.properties.i] ||= [0, 0, 0]); h[0] += pt[0]; h[1] += pt[1]; h[2]++; break; }
    }
  }
  for (const [c, h] of Object.entries(hit)) if (h[2] >= 2 || Object.keys(hit).length === 1) add(c, 'regions', [p.NAME_EN || p.NAME, p.NAME_ZH || '', +(h[1] / h[2]).toFixed(2), +(h[0] / h[2]).toFixed(2), p.FEATURECLA, p.SCALERANK]);
}
for (const v of Object.values(places)) { v.peaks.sort((a, b) => b[4] - a[4]); v.peaks = v.peaks.slice(0, 8); v.regions.sort((a, b) => a[5] - b[5]); v.regions = v.regions.slice(0, 8).map(r => r.slice(0, 5)); }
fs.writeFileSync(path.join(ROOT, 'vendor/places.json'), JSON.stringify(places));
console.log('places', Object.keys(places).length);
