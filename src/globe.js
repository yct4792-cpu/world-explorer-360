/* ---------- 3D globe: WebGL sphere + 2D overlay drawn with d3 orthographic ---------- */
const GEO = topojson.feature(D.topo, D.topo.objects.c).features.filter(f => f.geometry);
const GEOBY = {}; GEO.forEach(f => (GEOBY[f.properties.i] ||= []).push(f));
/* main polygon (largest) of each place, for labels and framing */
const MAIN = {};
for (const [k, list] of Object.entries(GEOBY)) {
  let best = null, ba = -1;
  list.forEach(f => f.geometry.coordinates.forEach(poly => {
    const g = {type: 'Polygon', coordinates: poly}; let a = d3.geoArea(g); if (a > 2 * Math.PI) a = 4 * Math.PI - a;
    if (a > ba) { ba = a; best = g; }
  }));
  MAIN[k] = {geom: best, area: ba, c: d3.geoCentroid(best)};
}
const PASTEL = ['#f6c58f', '#b9d98b', '#f3a7a0', '#a9d5e8', '#d7bde9', '#f4e08a', '#a8dcc4'];
const colorOf = k => { let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) | 0; return PASTEL[Math.abs(h) % PASTEL.length]; };

let texImgs = null;
function loadTex() {
  if (!texImgs) texImgs = Promise.all(['earth', 'topo'].map(k => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = TEX[k]; }))).then(([earth, topo]) => ({earth, topo}));
  return texImgs;
}

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 c;uniform float R,lon0,lat0,mode,dark;uniform sampler2D earth,topo;
void main(){
  vec2 q=(gl_FragCoord.xy-c)/R; float d=dot(q,q);
  if(d>1.0){ float a=smoothstep(1.09,1.0,sqrt(d)); gl_FragColor=vec4(vec3(0.45,0.72,1.0)*a*0.55,a*0.55); return; }
  float z=sqrt(1.0-d);
  float sl=sin(lat0),cl=cos(lat0);
  float lat=asin(clamp(q.y*cl+z*sl,-1.0,1.0));
  float lon=lon0+atan(q.x,z*cl-q.y*sl);
  vec2 uv=vec2(fract(lon/6.2831853+0.5),0.5-lat/3.14159265);
  vec3 col;
  float h=texture2D(topo,uv).r;
  if(mode<0.5){ col=vec3(0.63,0.82,0.94); }
  else if(mode<1.5){ col=texture2D(earth,uv).rgb*1.18; }
  else {
    float hx=texture2D(topo,uv+vec2(0.0012,0.0)).r-texture2D(topo,uv-vec2(0.0012,0.0)).r;
    float hy=texture2D(topo,uv+vec2(0.0,0.0022)).r-texture2D(topo,uv-vec2(0.0,0.0022)).r;
    vec3 e=texture2D(earth,uv).rgb;
    bool sea=h<0.004 && e.b>e.r*1.15 && e.b>e.g;
    vec3 land=mix(vec3(0.50,0.72,0.42),vec3(0.86,0.79,0.52),smoothstep(0.01,0.12,h));
    land=mix(land,vec3(0.62,0.42,0.27),smoothstep(0.12,0.4,h));
    land=mix(land,vec3(0.97),smoothstep(0.45,0.75,h));
    col=sea?vec3(0.55,0.77,0.93):land*clamp(1.0-(hx-hy)*5.0,0.55,1.35);
  }
  float shade=0.62+0.38*z;
  col*=shade; col+=vec3(0.25,0.45,0.8)*pow(1.0-z,3.0)*0.5;
  if(dark>0.5) col*=0.85;
  gl_FragColor=vec4(col,1.0);
}`;
function initGL(canvas, imgs) {
  const gl = canvas.getContext('webgl', {premultipliedAlpha: true, antialias: true});
  if (!gl) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  [imgs.earth, imgs.topo].forEach((img, i) => {
    let src = img;
    if (img.width > max) { src = document.createElement('canvas'); src.width = max; src.height = max / 2; src.getContext('2d').drawImage(img, 0, 0, src.width, src.height); }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    for (const [p, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
  });
  const u = n => gl.getUniformLocation(pr, n);
  gl.uniform1i(u('earth'), 0); gl.uniform1i(u('topo'), 1);
  return {gl, u: {c: u('c'), R: u('R'), lon0: u('lon0'), lat0: u('lat0'), mode: u('mode'), dark: u('dark')}};
}

const gstate = store.get('globe', {lon: 100, lat: 18, z: 1, mode: 0, layers: {flags: true, rivers: false, unesco: false, disputed: true, grid: false}});

/* shared pointer gestures: drag, pinch, wheel, tap */
function gestures(el, {drag, zoom, tap}) {
  const pts = new Map(); let moved = 0, pinch = 0;
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; });
  el.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { moved += Math.abs(dx) + Math.abs(dy); drag(dx, dy); }
    else { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; moved += 20; }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId); pinch = 0;
    if (!pts.size && moved < 8 && e.type === 'pointerup') { const r = el.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0015)); }, {passive: false});
}

function viewGlobe(view) {
  const modes = [T('Countries', '政区'), T('Satellite', '卫星'), T('Terrain', '地形')];
  const layers = [['flags', T('Flags', '国旗')], ['rivers', T('Rivers', '河流')], ['unesco', T('UNESCO', '世界遗产')], ['disputed', T('Disputed', '争议地区')], ['grid', T('Grid', '经纬网')]];
  view.innerHTML = `<div class="globewrap" id="gw">
    <canvas id="gl"></canvas><canvas id="ov" tabindex="0" aria-label="${T('Rotatable world globe', '可旋转的地球仪')}"></canvas>
    <div class="gtitle"><b>${T('Discover every country on Earth', '探索地球上的每一个国家')}</b><span class="small muted">${T('Drag to spin, pinch to zoom, tap a country', '拖动旋转，双指缩放，点击国家')}</span></div>
    <div class="gmodes scroller">${modes.map((m, i) => `<button type="button" class="chip" data-mode="${i}">${m}</button>`).join('')}${layers.map(([k, n]) => `<button type="button" class="chip" data-layer="${k}">${n}</button>`).join('')}</div>
    <div class="gzoom"><button type="button" data-z="1.5" aria-label="zoom in">＋</button><button type="button" data-z="0.667" aria-label="zoom out">－</button><button type="button" data-z="0" aria-label="random country">🎲</button></div>
    <div class="gcard card" id="gcard"></div>
  </div>`;
  const wrap = $('#gw'), cg = $('#gl'), co = $('#ov'), ctx = co.getContext('2d');
  let W = 0, H = 0, dpr = 1, R0 = 100, gl = null, sel = null, raf = 0, moving = false, stillT = 0, spin = !matchMedia('(prefers-reduced-motion: reduce)').matches && !store.get('nospin', false);
  const proj = d3.geoOrthographic().clipAngle(90).precision(0.6);
  const flagImgs = {};
  const flagImg = k => { if (!flagImgs[k]) { const i = new Image(); i.onload = () => request(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(D.flags[C[k].iso2]); flagImgs[k] = i; } return flagImgs[k]; };
  const request = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function size() {
    const r = wrap.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [cg, co]) { c.width = W * dpr; c.height = H * dpr; }
    R0 = Math.max(80, Math.min(W * 0.47, (H - 170) * 0.5)); request();
  }
  const geom = () => ({cx: W / 2, cy: Math.max((H + 150) / 2, 140 + R0), R: R0 * gstate.z});
  function draw() {
    raf = 0; if (!co.isConnected) return;
    if (spin) { gstate.lon += 0.12; if (gstate.lon > 180) gstate.lon -= 360; }
    const {cx, cy, R} = geom();
    proj.translate([cx, cy]).scale(R).rotate([-gstate.lon, -gstate.lat]).clipExtent([[0, 0], [W, H]]);
    if (gl) {
      const g = gl.gl; g.viewport(0, 0, cg.width, cg.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      g.uniform2f(gl.u.c, cx * dpr, (H - cy) * dpr); g.uniform1f(gl.u.R, R * dpr); g.uniform1f(gl.u.lon0, gstate.lon * Math.PI / 180); g.uniform1f(gl.u.lat0, gstate.lat * Math.PI / 180);
      g.uniform1f(gl.u.mode, gstate.mode); g.uniform1f(gl.u.dark, document.documentElement.dataset.theme === 'dark' ? 1 : 0);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const path = d3.geoPath(proj, ctx);
    if (!gl) { ctx.beginPath(); path({type: 'Sphere'}); ctx.fillStyle = '#a0d0f0'; ctx.fill(); }
    if (gstate.layers.grid) { ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = 'rgba(40,70,110,.25)'; ctx.lineWidth = .6; ctx.stroke(); }
    if (gstate.mode === 0 || !gl) for (const f of GEO) { ctx.beginPath(); path(f); ctx.fillStyle = C[f.properties.i] ? colorOf(f.properties.i) : '#e9e4d6'; ctx.fill(); }
    ctx.beginPath(); for (const f of GEO) path(f); ctx.strokeStyle = gstate.mode === 1 ? 'rgba(255,255,255,.55)' : 'rgba(60,60,70,.55)'; ctx.lineWidth = .7; ctx.stroke();
    if (sel && GEOBY[sel]) { ctx.beginPath(); GEOBY[sel].forEach(path); ctx.fillStyle = 'rgba(224,71,47,.55)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.stroke(); }
    if (gstate.layers.rivers) { ctx.beginPath(); for (const r of D.water.rivers) path({type: r.g, coordinates: r.c}); ctx.strokeStyle = '#1f7fd1'; ctx.lineWidth = 1; ctx.stroke(); }
    if (gstate.layers.disputed) { ctx.save(); ctx.setLineDash([4, 3]); ctx.beginPath(); for (const x of D.disputed) path({type: x.g, coordinates: x.c}); ctx.strokeStyle = '#8a1f6b'; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore(); }
    const center = [gstate.lon, gstate.lat], front = ll => d3.geoDistance(ll, center) < 1.45;
    if (gstate.layers.unesco) { ctx.fillStyle = '#7b2fbf'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; for (const k of IDS) for (const s of C[k].unesco) if (front([s.lon, s.lat])) { const p = proj([s.lon, s.lat]); ctx.beginPath(); ctx.arc(p[0], p[1], Math.min(4, 1.6 + gstate.z * .5), 0, 7); ctx.fill(); ctx.stroke(); } }
    if (gstate.layers.flags && !moving) {
      const used = [];
      const order = IDS.filter(k => MAIN[k]).sort((a, b) => (b === sel) - (a === sel) || MAIN[b].area - MAIN[a].area);
      ctx.textAlign = 'center'; ctx.font = '700 11px system-ui,sans-serif';
      for (const k of order) {
        const m = MAIN[k], px = Math.sqrt(m.area) * R;
        if (px < 22 && k !== sel) continue;
        if (!front(m.c)) continue;
        const [x, y] = proj(m.c), w = k === sel ? 30 : 20, h = w * .75;
        if (x < 0 || x > W || y < 0 || y > H || used.some(u => Math.abs(u[0] - x) < 30 && Math.abs(u[1] - y) < 26)) continue;
        used.push([x, y]);
        const img = flagImg(k); if (img.complete && img.naturalWidth) { ctx.drawImage(img, x - w / 2, y - h / 2, w, h); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = .8; ctx.strokeRect(x - w / 2, y - h / 2, w, h); }
        if (px > 70 || k === sel) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.fillStyle = '#1b2430'; const n = cname(C[k]); ctx.strokeText(n, x, y + h / 2 + 11); ctx.fillText(n, x, y + h / 2 + 11); }
      }
    }
    if (spin) request();
  }
  function settle() { moving = true; clearTimeout(stillT); stillT = setTimeout(() => { moving = false; store.set('globe', gstate); request(); }, 160); }
  const stopSpin = () => { if (spin) { spin = false; request(); } };
  function zoom(f) { stopSpin(); gstate.z = Math.max(.8, Math.min(14, gstate.z * f)); settle(); request(); }
  function pick(ll) { for (let i = GEO.length - 1; i >= 0; i--) if (d3.geoContains(GEO[i], ll)) return GEO[i]; return null; }
  function select(k, fly) {
    sel = k; const c = C[k], card = $('#gcard');
    const pop = c.ind.population;
    card.innerHTML = `${flag(c)}<div class="info"><h3>${esc(cname(c))}</h3><div class="small muted">${esc(T('Capital', '首都'))}: ${esc(c.capital.join(', ') || '—')}<br>${esc(T('Population', '人口'))}: ${pop ? fmt(pop[0]) + yr(pop[1]) : '—'}</div></div><button type="button" class="on" id="gopen">${T('Open', '查看')}</button>`;
    card.classList.add('show'); $('#gopen').onclick = () => location.hash = '#/c/' + k;
    if (fly && MAIN[k]) {
      const from = [gstate.lon, gstate.lat], to = MAIN[k].c, it = d3.geoInterpolate(from, to), z0 = gstate.z, z1 = Math.max(1.3, Math.min(7, .5 / Math.sqrt(MAIN[k].area))); const t0 = performance.now();
      const step = now => { if (!co.isConnected) return; const t = Math.min(1, (now - t0) / 800), e = t * t * (3 - 2 * t); [gstate.lon, gstate.lat] = it(e); gstate.z = z0 + (z1 - z0) * e; settle(); request(); if (t < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    request();
  }
  gestures(co, {
    drag(dx, dy) { stopSpin(); const k = 57.3 / geom().R; gstate.lon = ((gstate.lon - dx * k + 540) % 360) - 180; gstate.lat = Math.max(-85, Math.min(85, gstate.lat + dy * k)); settle(); request(); },
    zoom,
    tap(x, y) {
      stopSpin();
      const {cx, cy, R} = geom(); if (Math.hypot(x - cx, y - cy) > R) { sel = null; $('#gcard').classList.remove('show'); request(); return; }
      const ll = proj.invert([x, y]); if (!ll) return;
      if (gstate.layers.unesco) for (const k of IDS) for (const s of C[k].unesco) { if (d3.geoDistance([s.lon, s.lat], [gstate.lon, gstate.lat]) > 1.45) continue; const p = proj([s.lon, s.lat]); if (Math.hypot(p[0] - x, p[1] - y) < 9) return unescoPopup(k, s); }
      if (gstate.layers.disputed) { const hit = D.disputed.find(d => d3.geoContains({type: d.g, coordinates: d.c}, ll) || d3.geoContains({type: d.g, coordinates: d.c.map(p => d.g === 'Polygon' ? p.slice().reverse() : p.map(r => r.slice().reverse()))}, ll) && d3.geoArea({type: d.g, coordinates: d.c}) > 6); if (hit) toast(hit.n + ' · ' + T(hit.en, hit.zh)); }
      const f = pick(ll); if (!f) return;
      if (C[f.properties.i]) select(f.properties.i);
      else toast(T(f.properties.n, f.properties.z || f.properties.n) + T(' · territory, no separate profile', ' · 地区，无单独词条'));
    }
  });
  co.addEventListener('keydown', e => { const k = {ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30]}[e.key]; if (k) { e.preventDefault(); stopSpin(); gstate.lon -= k[0] / gstate.z / 3; gstate.lat = Math.max(-85, Math.min(85, gstate.lat + k[1] / gstate.z / 3)); request(); } if (e.key === '+' || e.key === '=') zoom(1.4); if (e.key === '-') zoom(.7); });
  const marks = () => { $$('[data-mode]', wrap).forEach(b => b.classList.toggle('on', +b.dataset.mode === gstate.mode)); $$('[data-layer]', wrap).forEach(b => b.classList.toggle('on', !!gstate.layers[b.dataset.layer])); };
  wrap.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mode) gstate.mode = +b.dataset.mode;
    else if (b.dataset.layer) gstate.layers[b.dataset.layer] = !gstate.layers[b.dataset.layer];
    else if (b.dataset.z !== undefined) { if (+b.dataset.z) return zoom(+b.dataset.z); stopSpin(); return select(IDS.filter(k => MAIN[k])[Math.floor(Math.random() * IDS.length)] || 'MYS', true); }
    else return;
    marks(); store.set('globe', gstate); request();
  });
  marks();
  const ro = new ResizeObserver(() => { if (!co.isConnected) return ro.disconnect(); size(); }); ro.observe(wrap);
  size();
  loadTex().then(imgs => { if (!cg.isConnected) return; try { gl = initGL(cg, imgs); } catch (e) { console.warn(e); gl = null; } request(); });
  return () => { spin = false; ro.disconnect(); cancelAnimationFrame(raf); if (gl) { const x = gl.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
}

function unescoPopup(k, s) {
  const c = C[k], zh = c.p && c.p.unescoZh && c.p.unescoZh[s.id];
  const cat = {cultural: T('Cultural', '文化遗产'), natural: T('Natural', '自然遗产'), mixed: T('Mixed', '文化与自然混合遗产')}[s.cat] || s.cat;
  detail({title: T(s.name, zh || s.name), sub: `${cname(c)} · UNESCO ${cat} · ${T('inscribed ', '列入年份 ')}${s.year}${s.danger ? T(' · in danger list', ' · 濒危名录') : ''}${s.shared ? T(' · shared with other countries', ' · 跨国遗产') : ''}`,
    wikiTitle: s.name, links: [ext(s.url, 'UNESCO'), ext(osm(s.lat, s.lon), T('Map', '地图'))], save: {id: 'u:' + s.id, type: 'unesco', iso: k, sid: s.id}});
}
