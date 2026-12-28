/* ---------- country maps: layered flat map and rotatable 3D relief ---------- */
let pix = null;
async function pixels() {
  if (pix) return pix;
  const {earth, topo} = await loadTex();
  const grab = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0); return {w: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data}; };
  return pix = {earth: grab(earth), topo: grab(topo), imgs: {earth, topo}};
}
function sample(t, lon, lat, ch = 0) {
  const x = ((((lon + 180) / 360) % 1 + 1) % 1) * t.w - .5, y = Math.max(0, Math.min(t.h - 1.001, (90 - lat) / 180 * t.h - .5));
  const x0 = Math.floor(x), y0 = Math.max(0, Math.floor(y)), fx = x - x0, fy = y - y0;
  const at = (i, j) => t.d[((Math.min(t.h - 1, j) * t.w) + ((i + t.w) % t.w)) * 4 + ch];
  return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
}
const near = (lon, ref) => { while (lon - ref > 180) lon -= 360; while (lon - ref < -180) lon += 360; return lon; };
/* frame: the largest part of a country plus parts close to it */
function frame(k) {
  const m = MAIN[k], c = C[k], ref = m ? m.c[0] : c.latlng[1];
  let box = [999, 99, -999, -99];
  const add = (lon, lat) => { lon = near(lon, ref); box = [Math.min(box[0], lon), Math.min(box[1], lat), Math.max(box[2], lon), Math.max(box[3], lat)]; };
  if (m) {
    const reach = Math.max(.12, Math.sqrt(m.area) * 1.1);
    GEOBY[k].forEach(f => f.geometry.coordinates.forEach(poly => {
      let a = d3.geoArea({type: 'Polygon', coordinates: poly}); if (a > 2 * Math.PI) a = 4 * Math.PI - a;
      /* nearby parts, plus any far part that is a large share of the country (e.g. Peninsular Malaysia) */
      if (d3.geoDistance(poly[0][0], m.c) < reach + .02 || a > m.area * .25 || k === 'KIR' || k === 'FSM' || k === 'MHL') poly[0].forEach(p => add(p[0], p[1]));
    }));
  }
  if (box[0] > box[2]) { add(c.latlng[1] - 2, c.latlng[0] - 2); add(c.latlng[1] + 2, c.latlng[0] + 2); }
  const minSpan = .6, w = box[2] - box[0], h = box[3] - box[1];
  if (w < minSpan) { box[0] -= (minSpan - w) / 2; box[2] += (minSpan - w) / 2; }
  if (h < minSpan) { box[1] -= (minSpan - h) / 2; box[3] += (minSpan - h) / 2; }
  const padX = (box[2] - box[0]) * .09, padY = (box[3] - box[1]) * .09;
  return [box[0] - padX, Math.max(-89, box[1] - padY), box[2] + padX, Math.min(89, box[3] + padY)];
}
function countryMarkers(k) {
  const c = C[k], p = c.p || {}, pl = D.places[k] || {cities: [], peaks: [], regions: []};
  const out = [];
  pl.regions.forEach(r => out.push({layer: 'regions', lat: r[2], lon: r[3], label: T(r[0], r[1] || r[0]), icon: '', wiki: r[0], sub: r[4]}));
  pl.peaks.forEach(x => out.push({layer: 'peaks', lat: x[2], lon: x[3], label: T(x[0], x[1] || x[0]) + ' ' + x[4] + 'm', icon: '▲', color: '#7a4a1d', wiki: x[0]}));
  pl.cities.forEach(x => out.push({layer: 'cities', lat: x[1], lon: x[2], label: x[0], icon: x[4] ? '★' : '●', color: x[4] ? '#d5231c' : '#222', wiki: x[0]}));
  c.unesco.forEach(s => out.push({layer: 'unesco', lat: s.lat, lon: s.lon, label: T(s.name, p.unescoZh && p.unescoZh[s.id] || s.name), icon: '◆', color: '#7b2fbf', site: s}));
  [...(p.landmarks || []), ...(p.gems || []), ...(p.parks || [])].forEach(x => out.push({layer: 'sights', lat: x.lat, lon: x.lon, label: P(x.n), icon: '📍', wiki: x.wiki, item: x}));
  return out;
}
function markerPopup(k, m) {
  if (m.site) return unescoPopup(k, m.site);
  detail({title: m.label, sub: cname(C[k]), body: m.item ? `<p>${esc(P(m.item.d))}</p>` : '', wikiTitle: m.wiki, links: [ext(osm(m.lat, m.lon), T('Map', '地图'))]});
}

/* ----- flat map with layers ----- */
function flatMap(box, k) {
  const host = $('.mapbox', box), cv = $('canvas', host), ctx = cv.getContext('2d');
  const on = store.get('maplayers', {bg: 0, rivers: true, cities: true, peaks: true, regions: true, unesco: false, sights: true});
  const fr = frame(k), lat0 = (fr[1] + fr[3]) / 2, lon0 = (fr[0] + fr[2]) / 2, kx = Math.max(.15, Math.cos(lat0 * Math.PI / 180));
  let W = 0, H = 0, s = 1, z = 1, ox = 0, oy = 0, imgs = null, hits = [];
  const X = lon => W / 2 + (near(lon, lon0) - lon0) * kx * s * z + ox, Y = lat => H / 2 - (lat - lat0) * s * z + oy;
  const inv = (x, y) => [(x - ox - W / 2) / (kx * s * z) + lon0, lat0 - (y - oy - H / 2) / (s * z)];
  const markers = countryMarkers(k);
  function trace(coords, type, close) {
    const ring = r => { let prev = null; r.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); if (!i || Math.abs(x - prev) > W * 3) ctx.moveTo(x, y); else ctx.lineTo(x, y); prev = x; }); if (close) ctx.closePath(); };
    if (type === 'LineString') ring(coords); else if (type === 'MultiLineString' || type === 'Polygon') coords.forEach(ring); else coords.forEach(p => p.forEach(ring));
  }
  function draw() {
    if (!cv.isConnected) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dark = document.documentElement.dataset.theme === 'dark';
    ctx.fillStyle = dark ? '#14283c' : '#bfe0f5'; ctx.fillRect(0, 0, W, H);
    const bg = on.bg;
    if (bg && imgs) {
      const img = bg === 1 ? imgs.earth : imgs.topo, ppd = img.width / 360;
      for (const shift of [-360, 0, 360]) {
        const x0 = W / 2 + (-180 + shift - lon0) * kx * s * z + ox, w = 360 * kx * s * z, y0 = Y(90), h = 180 * s * z;
        if (x0 > W || x0 + w < 0) continue;
        const sx = Math.max(0, (-x0) / w * img.width - 2), sw = Math.min(img.width - sx, W / w * img.width + 4), sy = Math.max(0, (-y0) / h * img.height - 2), sh = Math.min(img.height - sy, H / h * img.height + 4);
        if (sw > 0 && sh > 0) ctx.drawImage(img, sx, sy, sw, sh, x0 + sx / img.width * w, y0 + sy / img.height * h, sw / img.width * w, sh / img.height * h);
      }
    }
    for (const f of GEO) {
      const me = f.properties.i === k;
      ctx.beginPath(); trace(f.geometry.coordinates, f.geometry.type, true);
      if (!bg) { ctx.fillStyle = me ? '#f8d77a' : dark ? '#39475a' : '#eee9da'; ctx.fill(); }
      else if (!me) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill(); }
      ctx.strokeStyle = me ? '#d5231c' : bg ? 'rgba(255,255,255,.8)' : '#998'; ctx.lineWidth = me ? 2 : .8; ctx.stroke();
    }
    for (const l of D.water.lakes) { ctx.beginPath(); trace(l.c, l.g, true); ctx.fillStyle = '#8cc6ee'; ctx.fill(); }
    if (on.rivers) { ctx.beginPath(); for (const r of D.water.rivers) trace(r.c, r.g); ctx.strokeStyle = '#2b86d4'; ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.save(); ctx.setLineDash([5, 4]); ctx.beginPath(); for (const x of D.disputed) trace(x.c, x.g, true); ctx.strokeStyle = '#8a1f6b'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    const used = [];
    const text = (t, x, y, font, color) => {
      ctx.font = font; const w = ctx.measureText(t).width;
      if (used.some(u => x - w / 2 < u[2] && x + w / 2 > u[0] && y - 12 < u[3] && y > u[1])) return false;
      used.push([x - w / 2, y - 12, x + w / 2, y]);
      ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.strokeText(t, x, y); ctx.fillStyle = color; ctx.fillText(t, x, y); return true;
    };
    ctx.textAlign = 'center';
    hits = [];
    const order = {cities: 0, sights: 1, unesco: 2, peaks: 3, regions: 4};
    for (const m of [...markers].sort((a, b) => order[a.layer] - order[b.layer])) {
      if (!on[m.layer]) continue;
      const x = X(m.lon), y = Y(m.lat); if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      if (m.layer === 'regions') { if (text(m.label, x, y, 'italic 600 12px system-ui,sans-serif', '#6b4f1d')) hits.push({x, y: y - 5, m}); continue; }
      ctx.font = '13px system-ui,sans-serif'; ctx.fillStyle = m.color || '#222'; ctx.fillText(m.icon, x, y + 4); hits.push({x, y, m});
      if (m.layer === 'cities' || z > 1.6 || m.layer === 'peaks') text(m.label.length > 28 ? m.label.slice(0, 27) + '…' : m.label, x, y - 9, '600 11.5px system-ui,sans-serif', '#1b2430');
    }
    for (const n of C[k].borders) { const m = MAIN[n]; if (!m || !C[n]) continue; let x = X(m.c[0]), y = Y(m.c[1]); x = Math.max(34, Math.min(W - 62, x)); y = Math.max(20, Math.min(H - 10, y)); if (text(cname(C[n]), x, y, '800 12px system-ui,sans-serif', '#555')) hits.push({x, y: y - 6, n}); }
  }
  host.style.height = Math.round(Math.max(270, Math.min(innerHeight * .66, 520, host.clientWidth * (fr[3] - fr[1]) / ((fr[2] - fr[0]) * kx) * 1.05))) + 'px';
  function size() { const r = host.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; s = Math.min(W / ((fr[2] - fr[0]) * kx), H / (fr[3] - fr[1])); draw(); }
  function zoom(f) { const nz = Math.max(.35, Math.min(20, z * f)); ox *= nz / z; oy *= nz / z; z = nz; draw(); }
  gestures(cv, {drag(dx, dy) { ox += dx; oy += dy; draw(); }, zoom, tap(x, y) {
    let best = null, bd = 18; for (const h of hits) { const d = Math.hypot(h.x - x, h.y - y); if (d < bd) { bd = d; best = h; } }
    if (best) return best.n ? location.hash = '#/c/' + best.n : markerPopup(k, best.m);
    const ll = inv(x, y); const f = GEO.slice().reverse().find(g => d3.geoContains(g, ll));
    if (f && f.properties.i !== k && C[f.properties.i]) location.hash = '#/c/' + f.properties.i;
  }});
  const bgs = [T('Plain', '简图'), T('Satellite', '卫星'), T('Relief', '高程')];
  const lay = [['rivers', T('Rivers', '河流')], ['cities', T('Cities', '城市')], ['peaks', T('Peaks', '山峰')], ['regions', T('Regions', '地貌')], ['sights', T('Sights', '景点')], ['unesco', T('UNESCO', '世界遗产')]];
  const bar = $('.layers', box);
  bar.innerHTML = bgs.map((b, i) => `<button type="button" class="chip" data-bg="${i}">${b}</button>`).join('') + lay.map(([id, n]) => `<button type="button" class="chip" data-l="${id}">${n}</button>`).join('');
  const marks = () => { $$('[data-bg]', bar).forEach(b => b.classList.toggle('on', +b.dataset.bg === on.bg)); $$('[data-l]', bar).forEach(b => b.classList.toggle('on', !!on[b.dataset.l])); };
  bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.bg !== undefined) on.bg = +b.dataset.bg; else on[b.dataset.l] = !on[b.dataset.l]; store.set('maplayers', on); marks(); draw(); };
  $$('.gzoom button', host).forEach(b => b.onclick = () => zoom(+b.dataset.z));
  marks();
  const ro = new ResizeObserver(() => { if (!cv.isConnected) return ro.disconnect(); size(); }); ro.observe(host);
  size();
  loadTex().then(i => { imgs = i; draw(); });
}

/* ----- 3D relief ----- */
async function relief(box, k) {
  const host = $('.mapbox', box), [cg, co] = $$('canvas', host), ctx = co.getContext('2d');
  const gl = cg.getContext('webgl', {antialias: true});
  if (!gl) { host.innerHTML = `<p class="loading">${T('This device cannot draw 3D (no WebGL). Use the map above.', '此设备无法绘制3D（不支持WebGL），请使用上方地图。')}</p>`; return; }
  const px = await pixels();
  if (!cg.isConnected) return;
  const fr = frame(k), lat0 = (fr[1] + fr[3]) / 2, lon0 = (fr[0] + fr[2]) / 2, kx = Math.max(.15, Math.cos(lat0 * Math.PI / 180));
  const wDeg = (fr[2] - fr[0]) * kx, hDeg = fr[3] - fr[1], long = Math.max(wDeg, hDeg);
  const NX = Math.max(40, Math.round(200 * wDeg / long)), NY = Math.max(40, Math.round(200 * hDeg / long));
  const SX = 2 * wDeg / long, SZ = 2 * hDeg / long;
  /* country mask drawn in grid space */
  const mc = document.createElement('canvas'); mc.width = NX; mc.height = NY; const m = mc.getContext('2d', {willReadFrequently: true});
  m.beginPath();
  (GEOBY[k] || []).forEach(f => f.geometry.coordinates.forEach(poly => poly.forEach(r => { r.forEach((p, i) => { const x = (near(p[0], lon0) - fr[0]) / (fr[2] - fr[0]) * NX, y = (fr[3] - p[1]) / hDeg * NY; i ? m.lineTo(x, y) : m.moveTo(x, y); }); m.closePath(); })));
  m.fill('evenodd'); const mask = m.getImageData(0, 0, NX, NY).data;
  const heights = new Float32Array(NX * NY); let hmax = 0;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const lon = fr[0] + (i + .5) / NX * (fr[2] - fr[0]), lat = fr[3] - (j + .5) / NY * hDeg; const h = sample(px.topo, lon, lat) / 255; heights[j * NX + i] = h; if (h > hmax) hmax = h; }
  const vscale = Math.min(1.1, .16 + 0.9 / Math.max(3, long));
  let exag = 1, colorMode = 0;
  const H3 = (h) => h * vscale * exag * 1.6;
  const pos = new Float32Array(NX * NY * 3), col = new Float32Array(NX * NY * 3);
  function fill() {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const n = j * NX + i, lon = fr[0] + (i + .5) / NX * (fr[2] - fr[0]), lat = fr[3] - (j + .5) / NY * hDeg, h = heights[n], inside = mask[n * 4 + 3] > 100;
      pos.set([(i / (NX - 1) - .5) * SX, H3(h), (j / (NY - 1) - .5) * SZ], n * 3);
      const e = [0, 1, 2].map(ch => sample(px.earth, lon, lat, ch) / 255);
      const sea = h < .004 && e[2] > e[0] * 1.15 && e[2] > e[1] && !inside;
      let c;
      if (sea) c = [.52, .74, .92];
      else if (colorMode === 1) c = e.map(v => Math.min(1, v * 1.35));
      else { const t = Math.min(1, h / .55); c = t < .12 ? mix([.45, .68, .38], [.85, .79, .5], t / .12) : t < .55 ? mix([.85, .79, .5], [.6, .4, .26], (t - .12) / .43) : mix([.6, .4, .26], [.97, .97, .97], (t - .55) / .45); }
      if (!sea) { const l = heights[j * NX + Math.max(0, i - 1)], r = heights[j * NX + Math.min(NX - 1, i + 1)], u = heights[Math.max(0, j - 1) * NX + i], d = heights[Math.min(NY - 1, j + 1) * NX + i]; const shade = Math.max(.55, Math.min(1.35, 1 - ((r - l) + (d - u)) * 2.6)); c = c.map(v => v * shade); }
      if (!inside && !sea) c = c.map(v => v * .35 + .6);
      col.set(c, n * 3);
    }
  }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const idx = new Uint16Array((NX - 1) * (NY - 1) * 6);
  for (let j = 0, q = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.set([a, a + NX, a + 1, a + 1, a + NX, a + NX + 1], q); q += 6; }
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec3 p,c;uniform mat4 M;varying vec3 v;void main(){v=c;gl_Position=M*vec4(p,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}'));
  gl.linkProgram(pr); gl.useProgram(pr); gl.enable(gl.DEPTH_TEST);
  const buf = (name, data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); return b; };
  fill();
  const bp = buf('p', pos), bc = buf('c', col);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const uM = gl.getUniformLocation(pr, 'M');
  let yaw = 0, pitch = .85, dist = 3.1, W = 0, Hh = 0, M = null, hits = [];
  function matrix() {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), f = 2.4, asp = W / Hh, fit = Math.min(1, asp) * 1.02;
    // rows of view: rotate about Y (yaw) then X (pitch), then move back by dist
    const V = [[cy, 0, -sy, 0], [-sp * sy, cp, -sp * cy, 0], [cp * sy, sp, cp * cy, -dist]];
    const n = .1, far = 20;
    const rows = [V[0].map(v => v * f * fit / asp), V[1].map(v => v * f * fit), V[2].map((v, i) => v * -(far + n) / (far - n) + (i === 3 ? -2 * far * n / (far - n) : 0)), V[2].map(v => -v)];
    M = rows;
    return new Float32Array([0, 1, 2, 3].flatMap(c => rows.map(r => r[c])));
  }
  const project = (lon, lat) => {
    const i = (near(lon, lon0) - fr[0]) / (fr[2] - fr[0]), j = (fr[3] - lat) / hDeg; if (i < 0 || i > 1 || j < 0 || j > 1) return null;
    const p = [(i - .5) * SX, H3(sample(px.topo, lon, lat) / 255) + .008, (j - .5) * SZ, 1];
    const [x, y, , w] = M.map(r => r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + r[3]);
    return [(x / w + 1) / 2 * W, (1 - y / w) / 2 * Hh];
  };
  const markers = countryMarkers(k).filter(x => x.layer === 'peaks' || x.layer === 'cities' || x.layer === 'regions' || x.layer === 'sights');
  function draw() {
    if (!cg.isConnected) return;
    gl.viewport(0, 0, cg.width, cg.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uM, false, matrix()); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    const dpr = Math.min(devicePixelRatio || 1, 2); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, Hh);
    const line = (coords) => { let pen = false; for (const c of coords) { const p = project(c[0], c[1]); if (!p) { pen = false; continue; } pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true; } };
    ctx.beginPath(); (GEOBY[k] || []).forEach(f => f.geometry.coordinates.forEach(poly => poly.forEach(line))); ctx.strokeStyle = '#c4231a'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); for (const r of D.water.rivers) r.g === 'LineString' ? line(r.c) : r.c.forEach(line); ctx.strokeStyle = '#1765b8'; ctx.lineWidth = 1.2; ctx.stroke();
    const used = []; hits = []; ctx.textAlign = 'center'; ctx.font = '700 11.5px system-ui,sans-serif';
    const rank = x => x.icon === '★' ? 0 : x.layer === 'peaks' ? 1 : x.layer === 'cities' ? 2 : x.layer === 'sights' ? 3 : 4;
    let n = 0;
    for (const x of [...markers].sort((a, b) => rank(a) - rank(b))) {
      const p = project(x.lon, x.lat); if (!p) continue;
      ctx.fillStyle = x.color || '#222'; if (x.icon) ctx.fillText(x.icon, p[0], p[1] + 4); hits.push({x: p[0], y: p[1], m: x});
      if (n >= 14) continue;
      const t = x.label.length > 24 ? x.label.slice(0, 23) + '…' : x.label, w = ctx.measureText(t).width, y = p[1] - 16;
      if (used.some(u => p[0] - w / 2 < u[2] && p[0] + w / 2 > u[0] && y - 12 < u[3] && y > u[1])) continue;
      used.push([p[0] - w / 2, y - 12, p[0] + w / 2, y]); n++;
      ctx.beginPath(); ctx.moveTo(p[0], p[1] - 4); ctx.lineTo(p[0], y + 2); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.strokeText(t, p[0], y); ctx.fillStyle = '#17202b'; ctx.fillText(t, p[0], y);
    }
  }
  host.style.height = Math.round(Math.max(260, Math.min(innerHeight * .6, 480, host.clientWidth * (.5 + .55 * SZ / SX)))) + 'px';
  function size() { const r = host.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; Hh = r.height; for (const c of [cg, co]) { c.width = W * dpr; c.height = Hh * dpr; } draw(); }
  const zoom = f => { dist = Math.max(1.2, Math.min(7, dist / f)); draw(); };
  gestures(co, {drag(dx, dy) { yaw += dx * .008; pitch = Math.max(.15, Math.min(1.55, pitch + dy * .006)); draw(); }, zoom,
    tap(x, y) { let best = null, bd = 18; for (const h of hits) { const d = Math.hypot(h.x - x, h.y - y); if (d < bd) { bd = d; best = h; } } if (best) markerPopup(k, best.m); }});
  $$('.gzoom button', host).forEach(b => b.onclick = () => zoom(+b.dataset.z));
  const upload = () => { fill(); gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bc); gl.bufferData(gl.ARRAY_BUFFER, col, gl.STATIC_DRAW); draw(); };
  const bar = $('.layers', box);
  bar.innerHTML = `<button type="button" class="chip on" data-c="0">${T('Height colours', '高度着色')}</button><button type="button" class="chip" data-c="1">${T('Satellite', '卫星')}</button><button type="button" class="chip" data-spin>${T('⟳ Turn', '⟳ 旋转')}</button><label class="chip">${T('Relief', '起伏')} <input type="range" min="0.2" max="3" step="0.1" value="1" style="width:100px;min-height:28px;padding:0"></label>`;
  let spinning = 0;
  const spin = () => { if (!cg.isConnected || !spinning) return; yaw += .008; draw(); requestAnimationFrame(spin); };
  bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c !== undefined) { colorMode = +b.dataset.c; $$('[data-c]', bar).forEach(x => x.classList.toggle('on', x === b)); upload(); } else { spinning = !spinning; b.classList.toggle('on', !!spinning); spin(); } };
  $('input', bar).oninput = e => { exag = +e.target.value; upload(); };
  const ro = new ResizeObserver(() => { if (!cg.isConnected) return ro.disconnect(); size(); }); ro.observe(host);
  size();
}
