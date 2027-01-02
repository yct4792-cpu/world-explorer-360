/* ---------- countries list, compare, search, saved, about, router ---------- */
const byName = (a, b) => cname(C[a]).localeCompare(cname(C[b]), LANG === 'zh' ? 'zh-CN' : 'en');
const CONT = ['', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];
const contChips = cur => CONT.map(r => `<button type="button" class="chip ${r === cur ? 'on' : ''}" data-r="${r}">${r ? rname(r) : T('All', '全部')}</button>`).join('');
const countryRow = k => { const c = C[k]; return `<a class="card" href="#/c/${k}">${flag(c)}<span><b>${esc(cname(c))}</b><small>${esc(c.capital.join(', ') || '—')} · ${esc(rname(c.subregion || c.region))}</small>${c.status !== 'member' ? `<small>${c.status === 'observer' ? T('UN observer', '联合国观察员') : T('Not a UN member', '非联合国会员')}</small>` : ''}</span></a>`; };

function viewCountries(view) {
  let region = store.get('region', ''), q = '';
  const members = IDS.filter(k => C[k].status === 'member').length;
  view.innerHTML = `<div class="wrap"><h1>${T('All countries', '全部国家')}</h1>
    <p class="muted">${T(`${members} UN member states, 2 observer states and ${IDS.length - members - 2} other places, listed for information.`, `${members}个联合国会员国、2个观察员国，以及${IDS.length - members - 2}个仅供参考的其他地区。`)} <a href="#/about">${T('About the data', '数据说明')}</a></p>
    <input class="search" id="q" type="search" placeholder="${T('Filter by name or capital', '按国名或首都筛选')}"><div class="scroller" id="rg" style="margin:10px 0">${contChips(region)}</div><div class="grid clist" id="list"></div></div>`;
  const draw = () => {
    const ids = IDS.filter(k => { const c = C[k]; return (!region || c.region === region) && (!q || [c.name, c.zh, c.official, c.iso2, c.iso3, ...c.capital].join(' ').toLowerCase().includes(q)); }).sort(byName);
    $('#list').innerHTML = ids.map(countryRow).join('') || `<p>${T('Nothing matches.', '没有匹配项。')}</p>`;
  };
  $('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
  $('#rg').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; region = b.dataset.r; store.set('region', region); $('#rg').innerHTML = contChips(region); draw(); };
  draw();
}

const METRICS = [
  ['population', 'Population', '人口', ''], ['areaTotal', 'Area (km²)', '面积（平方公里）', ''], ['density', 'People per km²', '人口密度', ''],
  ['gdp', 'GDP, exchange rate (US$)', 'GDP（汇率法，美元）', '$'], ['gdpPPP', 'GDP, PPP (US$)', 'GDP（购买力平价，美元）', '$'], ['gdpPC', 'GDP per person, PPP (US$)', '人均GDP（购买力平价，美元）', '$'],
  ['growth', 'Real GDP growth (%)', '实际GDP增长率（%）', '%'], ['inflation', 'Inflation (%)', '通胀率（%）', '%'], ['unemp', 'Unemployment (%)', '失业率（%）', '%'], ['debt', 'Public debt (% of GDP)', '公共债务（占GDP %）', '%'], ['exportsVal', 'Exports (US$)', '出口额（美元）', '$'],
  ['lifeExp', 'Life expectancy (years)', '预期寿命（岁）', ''], ['infantMort', 'Infant deaths per 1,000', '婴儿死亡率（‰）', ''], ['fertility', 'Births per woman', '总和生育率', ''], ['medianAge', 'Median age (years)', '年龄中位数', ''],
  ['literacy', 'Literacy (%)', '识字率（%）', '%'], ['eduExp', 'Education spending (% of GDP)', '教育支出（占GDP %）', '%'], ['healthExp', 'Health spending (% of GDP)', '卫生支出（占GDP %）', '%'], ['physicians', 'Doctors per 1,000', '每千人医生数', ''],
  ['internet', 'Internet users (%)', '互联网普及率（%）', '%'], ['urban', 'Urban population (%)', '城镇化率（%）', '%'], ['electricity', 'Electricity access (%)', '通电率（%）', '%'], ['co2', 'CO₂ emissions (tonnes)', '二氧化碳排放（吨）', ''], ['military', 'Military spending (% of GDP)', '军费（占GDP %）', '%'],
  ['unesco', 'World Heritage sites', '世界遗产数', ''], ['neighbours', 'Land neighbours', '陆地邻国数', '']];
const metric = key => METRICS.find(m => m[0] === key);
const show = (c, key) => { const x = c.ind[key]; if (!x) return '—'; const u = metric(key)[3]; return u === '%' ? x[0] + '%' : fmt(x[0], u); };

function viewCompare(view) {
  let sel = store.get('cmp', ['MYS', 'CHN', 'USA']).filter(k => C[k]), tab = store.get('cmptab', 'side'), mk = store.get('cmpm', 'gdpPC'), region = '', xk = 'gdpPC', yk = 'lifeExp';
  view.innerHTML = `<div class="wrap"><h1>${T('Compare the world', '全球比较')}</h1><p class="muted small">${T('Figures carry their own year, so compare with care. Source: World Factbook final edition; UNESCO 2026.', '各项数据年份不一，比较时请注意。来源：《世界概况》最终版；世界遗产为2026年数据。')}</p>
    <div class="scroller" id="tabs">${[['side', T('Side by side', '并排比较')], ['lead', T('Leaders', '领导人')], ['rank', T('Rankings', '排行榜')], ['plot', T('Scatter chart', '散点图')]].map(([id, n]) => `<button type="button" class="chip" data-t="${id}">${n}</button>`).join('')}</div><div id="body" style="margin-top:12px"></div></div>`;
  const options = cur => METRICS.map(m => `<option value="${m[0]}" ${m[0] === cur ? 'selected' : ''}>${esc(T(m[1], m[2]))}</option>`).join('');
  const all = IDS.slice().sort(byName);
  function draw() {
    $$('#tabs .chip').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    const body = $('#body');
    if (tab === 'lead') drawLeaders(body);
    else if (tab === 'side') {
      body.innerHTML = `<div class="row"><select id="add"><option value="">${T('＋ Add a country (up to 4)', '＋ 添加国家（最多4个）')}</option>${all.map(k => `<option value="${k}">${esc(cname(C[k]))}</option>`).join('')}</select>${sel.map(k => `<button type="button" class="chip on" data-rm="${k}">${esc(cname(C[k]))} ✕</button>`).join('')}</div>
        <div class="tablewrap" style="margin-top:12px"><table><tr><th>${T('Indicator', '指标')}</th>${sel.map(k => `<th>${flag(C[k], 'mini')}<a href="#/c/${k}">${esc(cname(C[k]))}</a></th>`).join('')}</tr>
        <tr><th>${T('Leader', '领导人')}</th>${sel.map(k => { const p = (C[k].ruler || [])[0]; return `<td>${p ? `<button type="button" class="who mini" data-lead="${k}:0">${face(k, 0, 'sm')}<b>${esc(pname(p))}</b><small>${esc(roleName(p.role))}</small></button>` : '—'}</td>`; }).join('')}</tr>
        ${METRICS.map(([key, en, zh]) => { const max = Math.max(...sel.map(k => Math.abs((C[k].ind[key] || [0])[0])), 1e-9); return `<tr><th>${esc(T(en, zh))}</th>${sel.map(k => { const x = C[k].ind[key]; return `<td>${esc(show(C[k], key))} <span class="muted small">${x && x[1] ? x[1] : ''}</span>${x ? `<div class="bar"><div class="t"><i style="width:${Math.abs(x[0]) / max * 100}%"></i></div></div>` : ''}</td>`; }).join('')}</tr>`; }).join('')}</table></div>`;
      $$('#body .flag').forEach(f => f.style.width = '34px'); lazyFaces(body);
      $('#add').onchange = e => { if (e.target.value) { sel = [...sel.filter(k => k !== e.target.value), e.target.value].slice(-4); store.set('cmp', sel); draw(); } };
    } else if (tab === 'rank') {
      const ids = IDS.filter(k => C[k].ind[mk] && (!region || C[k].region === region)).sort((a, b) => C[b].ind[mk][0] - C[a].ind[mk][0]);
      const max = Math.max(...ids.map(k => Math.abs(C[k].ind[mk][0])), 1e-9);
      body.innerHTML = `<div class="row"><select id="m">${options(mk)}</select></div><div class="scroller" id="rg" style="margin:10px 0">${contChips(region)}</div><p class="small muted">${T(`${ids.length} places with a figure, highest first.`, `${ids.length}个有数据的国家或地区，从高到低。`)}</p>
        ${ids.map((k, i) => `<a class="rank" href="#/c/${k}"><b>${i + 1}</b>${flag(C[k])}<div class="bar"><div class="l"><span>${esc(cname(C[k]))}</span><b>${esc(show(C[k], mk))} <span class="muted small">${C[k].ind[mk][1]}</span></b></div><div class="t"><i style="width:${Math.abs(C[k].ind[mk][0]) / max * 100}%"></i></div></div></a>`).join('')}`;
      $('#m').onchange = e => { mk = e.target.value; store.set('cmpm', mk); draw(); };
      $('#rg').onclick = e => { const b = e.target.closest('[data-r]'); if (b) { region = b.dataset.r; draw(); } };
    } else {
      const logKeys = ['population', 'areaTotal', 'density', 'gdp', 'gdpPPP', 'gdpPC', 'exportsVal', 'co2'];
      const ids = IDS.filter(k => C[k].ind[xk] && C[k].ind[yk]);
      const scale = key => { const log = logKeys.includes(key); const f = v => log ? Math.log10(Math.max(v, 1e-3)) : v; const vals = ids.map(k => f(C[k].ind[key][0])); const lo = Math.min(...vals), hi = Math.max(...vals); return {f: v => (f(v) - lo) / (hi - lo || 1), lo, hi, log}; };
      const sx = scale(xk), sy = scale(yk), col = {Africa: '#d9472f', Americas: '#2a6fdb', Asia: '#f2a90f', Europe: '#2e8b57', Oceania: '#7a4bb0'};
      const big = ids.slice().sort((a, b) => (C[b].ind.population || [0])[0] - (C[a].ind.population || [0])[0]);
      const axis = (s, key, t) => fmt(s.log ? 10 ** (s.lo + (s.hi - s.lo) * t) : s.lo + (s.hi - s.lo) * t, metric(key)[3] === '$' ? '$' : '');
      body.innerHTML = `<div class="row"><label>X <select id="x">${options(xk)}</select></label><label>Y <select id="y">${options(yk)}</select></label></div>
        <svg class="scatter" viewBox="0 0 400 400" role="img" aria-label="scatter">${[0, .5, 1].map(t => `<line x1="48" x2="390" y1="${360 - t * 340}" y2="${360 - t * 340}" stroke="currentColor" opacity=".15"/><text x="4" y="${364 - t * 340}" font-size="10" fill="currentColor">${esc(axis(sy, yk, t))}</text><text x="${48 + t * 342}" y="376" font-size="10" fill="currentColor" text-anchor="${t ? t === 1 ? 'end' : 'middle' : 'start'}">${esc(axis(sx, xk, t))}</text>`).join('')}
        <text x="219" y="394" font-size="11" text-anchor="middle" fill="currentColor">${esc(T(metric(xk)[1], metric(xk)[2]))}${sx.log ? ' (log)' : ''}</text><text x="50" y="12" font-size="11" fill="currentColor">${esc(T(metric(yk)[1], metric(yk)[2]))}${sy.log ? ' (log)' : ''}</text>
        ${big.map(k => `<circle data-k="${k}" cx="${48 + sx.f(C[k].ind[xk][0]) * 342}" cy="${360 - sy.f(C[k].ind[yk][0]) * 340}" r="${Math.max(3.2, Math.min(17, Math.sqrt((C[k].ind.population || [1e5])[0]) / 1900))}" fill="${col[C[k].region] || '#888'}" stroke="#fff" stroke-width=".8"><title>${esc(cname(C[k]))}</title></circle>`).join('')}</svg>
        <p class="small">${Object.entries(col).map(([r, v]) => `<span style="color:${v}">●</span> ${rname(r)}`).join('　')}<br><span class="muted">${T('Circle size shows population. Tap a circle.', '圆的大小代表人口，点击圆查看。')}</span></p><div class="card" id="dot" hidden></div>`;
      $('#x').onchange = e => { xk = e.target.value; draw(); }; $('#y').onchange = e => { yk = e.target.value; draw(); };
      $('.scatter').onclick = e => { const k = e.target.dataset && e.target.dataset.k; if (!k) return; const d = $('#dot'); d.hidden = false; d.innerHTML = `<b>${esc(cname(C[k]))}</b><br>${esc(T(metric(xk)[1], metric(xk)[2]))}: ${esc(show(C[k], xk))} (${C[k].ind[xk][1]})<br>${esc(T(metric(yk)[1], metric(yk)[2]))}: ${esc(show(C[k], yk))} (${C[k].ind[yk][1]})<br><a href="#/c/${k}">${T('Open profile', '查看国家')} →</a>`; };
    }
  }
  view.addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; store.set('cmptab', tab); draw(); } const r = e.target.closest('[data-rm]'); if (r) { sel = sel.filter(k => k !== r.dataset.rm); store.set('cmp', sel); draw(); } });
  draw();
}

/* ----- search ----- */
let INDEX = null;
function buildIndex() {
  if (INDEX) return INDEX;
  const out = [];
  const add = (type, k, names, text, open) => out.push({type, k, names, key: names.join(' ').toLowerCase(), text, open});
  for (const k of IDS) {
    const c = C[k], p = c.p || {};
    add('country', k, [c.name, c.zh || '', c.official, c.iso3, ...c.capital], '', () => location.hash = '#/c/' + k);
    for (const s of c.unesco) add('unesco', k, [s.name, (p.unescoZh || {})[s.id] || ''], '', () => unescoPopup(k, s));
    for (const g of ['landmarks', 'gems', 'parks', 'food', 'wildlife', 'people']) (p[g] || []).forEach((x, i) => add(g, k, [x.n[0], x.n[1]], x.d.join(' '), () => itemPopup(k, g, i)));
    (p.festivals || []).forEach(f => add('festivals', k, [f[0], f[1]], f[3] + ' ' + f[4], () => location.hash = `#/c/${k}/culture`));
    const topic = (sec, pair) => pair && add('topic', k, [], Array.isArray(pair) ? pair.join(' ') : pair, () => location.hash = `#/c/${k}/${sec}`);
    (p.history || []).forEach(h => add('history', k, [h[1], h[2]], `${h[0]} ${h[3]} ${h[4]}`, () => location.hash = `#/c/${k}/history`));
    topic('profile', p.intro);
    Object.values(p.politics || {}).forEach(x => topic('politics', x)); Object.values(p.society || {}).forEach(x => topic('society', x)); Object.values(p.culture || {}).forEach(x => topic('culture', x)); Object.values(p.nature || {}).forEach(x => topic('nature', x));
    topic('food', p.cuisines); topic('food', p.ingredients);
    topic('economy', [c.fb.industries, c.fb.expGoods, c.fb.agri, (p.zh || {}).industries, (p.zh || {}).expGoods].filter(Boolean).join(' · '));
    topic('geo', [c.fb.resources, (p.zh || {}).resources, c.fb.climate, (p.zh || {}).climate].filter(Boolean).join(' · '));
  }
  return INDEX = out;
}
const TYPES = () => ({country: T('Countries', '国家'), landmarks: T('Landmarks', '景点'), unesco: T('UNESCO', '世界遗产'), gems: T('Hidden gems', '秘境'), food: T('Food', '美食'), festivals: T('Festivals', '节庆'), people: T('People', '名人'), wildlife: T('Wildlife', '动物'), parks: T('Parks', '公园'), history: T('History', '历史'), topic: T('In the text', '正文提及')});
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function viewSearch(view) {
  view.innerHTML = `<div class="wrap"><h1>${T('Search', '搜索')}</h1><input class="search" id="q" type="search" placeholder="${T('Country, continent, landmark or topic', '国家、大洲、景点或主题')}" autocomplete="off">
    <div class="row" id="ideas" style="margin-top:10px">${(LANG === 'zh' ? ['亚洲', '瀑布', '丝绸之路', '咖啡', '火山', '足球'] : ['Asia', 'waterfall', 'Silk Road', 'coffee', 'volcano', 'football']).map(x => `<button type="button" class="chip">${x}</button>`).join('')}</div><div id="out" style="margin-top:14px"></div></div>`;
  let hits = [];
  const run = () => {
    const raw = $('#q').value.trim(), q = fold(raw); store.set('q', raw);
    const out = $('#out');
    if (!q) { out.innerHTML = ''; return; }
    const idx = buildIndex(); idx.forEach(e => { e.f = e.f || fold(e.key); e.ft = e.ft ?? fold(e.text); });
    hits = [];
    let html = '';
    const cont = CONT.find(r => r && (fold(r) === q || REG[r] === raw)) || Object.keys(REG).find(r => fold(r) === q || REG[r] === raw);
    if (cont) { const ids = IDS.filter(k => C[k].region === cont || C[k].subregion === cont).sort(byName); html += `<h3>${esc(rname(cont))} (${ids.length})</h3><div class="grid clist">${ids.map(countryRow).join('')}</div>`; }
    const names = TYPES();
    for (const type of Object.keys(names)) {
      const found = idx.filter(e => e.type === type && (e.f.includes(q) || (e.type !== 'country' && q.length >= (/[\u4e00-\u9fff]/.test(q) ? 2 : 4) && e.ft.includes(q))));
      if (!found.length) continue;
      found.sort((a, b) => (b.f.startsWith(q) - a.f.startsWith(q)) || (b.f.includes(q) - a.f.includes(q)));
      html += `<h3 style="margin-top:12px">${names[type]} <span class="muted small">${found.length}</span></h3>`;
      for (const e of found.slice(0, type === 'country' ? 30 : 12)) {
        const i = hits.push(e) - 1, at = e.ft.indexOf(q);
        const snip = at >= 0 && !e.f.includes(q) ? '…' + e.text.slice(Math.max(0, at - 40), at + 80) + '…' : '';
        const label = e.type === 'country' ? cname(C[e.k]) : e.names.length ? T(e.names[0], e.names[1] || e.names[0]) : cname(C[e.k]);
        html += `<button type="button" class="res" data-i="${i}"><b>${esc(label)}</b>${e.type === 'country' ? '' : ` <span class="muted small">· ${esc(cname(C[e.k]))}</span>`}${snip ? `<br><span class="small muted">${esc(snip)}</span>` : ''}</button>`;
      }
      if (found.length > 12 && type !== 'country') html += `<p class="small muted">${T('Type more to narrow this list.', '输入更多内容以缩小范围。')}</p>`;
    }
    out.innerHTML = html || `<p>${T('Nothing found. Try another word.', '没有找到，请换个词。')}</p>`;
  };
  let t; $('#q').oninput = () => { clearTimeout(t); t = setTimeout(run, 160); };
  $('#ideas').onclick = e => { const b = e.target.closest('button'); if (b) { $('#q').value = b.textContent; run(); } };
  $('#out').onclick = e => { const b = e.target.closest('[data-i]'); if (b) hits[+b.dataset.i].open(); };
  $('#q').value = store.get('q', ''); run();
}

/* ----- saved ----- */
function viewSaved(view) {
  const draw = () => {
    const list = saves(), notes = IDS.filter(k => store.get('note.' + k, '').trim()), links = IDS.filter(k => store.get('links.' + k, []).length);
    const label = s => {
      const c = C[s.iso]; if (!c) return null;
      if (s.type === 'country') return [cname(c), T('Country', '国家')];
      if (s.type === 'unesco') { const u = c.unesco.find(x => x.id === s.sid); return u && [T(u.name, (c.p.unescoZh || {})[u.id] || u.name), cname(c)]; }
      const x = c.p && c.p[s.g] && c.p[s.g][s.i]; return x && [s.g === 'festivals' ? T(x[0], x[1]) : P(x.n), cname(c)];
    };
    view.innerHTML = `<div class="wrap"><h1>${T('Saved', '收藏与笔记')}</h1><p class="muted small">${T('Kept on this device only. Export to back up or move to another device.', '仅保存在本设备。可导出备份或迁移到其他设备。')}</p>
      <h3>${T('Bookmarks', '收藏')} (${list.length})</h3>${list.map((s, i) => { const l = label(s); return l ? `<div class="row" style="flex-wrap:nowrap;margin-bottom:8px"><button type="button" class="res" style="margin:0" data-open="${i}"><b>${esc(l[0])}</b> <span class="muted small">· ${esc(l[1])}</span></button><button type="button" data-del="${i}" aria-label="${T('Remove', '删除')}">✕</button></div>` : ''; }).join('') || `<p class="muted">${T('Nothing yet. Tap ☆ on a country or an item.', '暂无。在国家或条目上点击 ☆。')}</p>`}
      <h3 style="margin-top:16px">${T('Notes', '笔记')} (${notes.length})</h3>${notes.map(k => `<a class="res" href="#/c/${k}/notes"><b>${esc(cname(C[k]))}</b><br><span class="small muted">${esc(store.get('note.' + k, '').slice(0, 160))}</span></a>`).join('') || `<p class="muted">${T('No notes yet.', '暂无笔记。')}</p>`}
      <h3 style="margin-top:16px">${T('My links', '我的链接')}</h3>${links.map(k => `<h4>${esc(cname(C[k]))}</h4><div class="links">${store.get('links.' + k, []).map(l => ext(l.u, l.t)).join('')}</div>`).join('') || `<p class="muted">${T('No links yet.', '暂无链接。')}</p>`}
      <div class="row" style="margin-top:18px"><button type="button" id="exp">⬇ ${T('Export', '导出')}</button><label class="chip">⬆ ${T('Import', '导入')}<input type="file" id="imp" accept="application/json,.json" hidden></label><a class="chip" href="#/about">ℹ ${T('About and sources', '关于与来源')}</a></div></div>`;
    $$('[data-open]', view).forEach(b => b.onclick = () => { const s = list[+b.dataset.open]; if (s.type === 'country') location.hash = '#/c/' + s.iso; else if (s.type === 'unesco') unescoPopup(s.iso, C[s.iso].unesco.find(x => x.id === s.sid)); else if (s.g === 'festivals') location.hash = `#/c/${s.iso}/culture`; else itemPopup(s.iso, s.g, s.i); });
    $$('[data-del]', view).forEach(b => b.onclick = () => { const a = saves(); a.splice(+b.dataset.del, 1); store.set('saves', a); draw(); });
    $('#exp').onclick = () => {
      const data = {app: 'world-explorer-360', saves: saves(), notes: Object.fromEntries(notes.map(k => [k, store.get('note.' + k, '')])), links: Object.fromEntries(links.map(k => [k, store.get('links.' + k, [])]))};
      if (LOCKED) { const el = openModal(T('Your backup', '备份内容'), `<p class="small">${T('This preview cannot download files. Copy this text and keep it in a .json file.', '此预览环境无法下载文件，请复制以下文字并保存为 .json 文件。')}</p><textarea readonly style="min-height:200px"></textarea><div class="links"><button type="button">${T('Copy', '复制')}</button></div>`); const ta = $('textarea', el); ta.value = JSON.stringify(data); $('button', el).onclick = () => { ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => toast(T('Copied', '已复制')), () => toast(T('Select the text and copy it', '请选中文字后复制'))); }; return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], {type: 'application/json'})); a.download = 'world-explorer-saved.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('#imp').onchange = async e => {
      try {
        const d = JSON.parse(await e.target.files[0].text()); if (d.app !== 'world-explorer-360') throw new Error('not ours');
        const ok = s => s && typeof s.id === 'string' && C[s.iso] && ['country', 'unesco', 'item'].includes(s.type);
        const have = saves(), add = (d.saves || []).filter(s => ok(s) && !have.some(h => h.id === s.id)); store.set('saves', [...have, ...add]);
        for (const [k, v] of Object.entries(d.notes || {})) if (C[k] && typeof v === 'string' && !store.get('note.' + k, '')) store.set('note.' + k, v);
        for (const [k, v] of Object.entries(d.links || {})) if (C[k] && Array.isArray(v)) { const cur = store.get('links.' + k, []); store.set('links.' + k, [...cur, ...v.filter(l => l && typeof l.t === 'string' && /^https?:\/\//i.test(l.u) && !cur.some(c => c.u === l.u))]); }
        toast(T('Imported', '已导入')); draw();
      } catch (err) { toast(T('That file could not be read', '无法读取该文件')); }
    };
  };
  draw();
}

function viewAbout(view) {
  view.innerHTML = `<div class="wrap"><h1>${T('About this encyclopedia', '关于本百科')}</h1>
  <div class="card"><h3>${T('What is covered', '收录范围')}</h3><p>${T('The 193 United Nations member states, the two observer states (the Holy See and Palestine), and Taiwan, Kosovo and Western Sahara. The last three are included for information, with their status stated and no position taken.', '193个联合国会员国、两个观察员国（教廷和巴勒斯坦），以及台湾、科索沃和西撒哈拉。后三者仅作资料收录，说明其地位，不持立场。')}</p></div>
  <div class="card" style="margin-top:10px"><h3>${T('Sources and dates', '来源与日期')}</h3><ul>
    <li>${T('Statistics and many country facts: CIA World Factbook, final edition (the CIA ended it in early 2026), read from the factbook.json archive. Each figure shows its year.', '统计数据与多数基本情况：美国中情局《世界概况》最终版（中情局已于2026年初停办），取自 factbook.json 存档。各数据标明年份。')}</li>
    <li>${T(`Heads of state and government: checked against web sources on ${D.leadersChecked}.`, `国家元首与政府首脑：于${D.leadersChecked}对照网络资料核对。`)}</li>
    <li>${T('World Heritage sites: a UNESCO list snapshot of 23 August 2026.', '世界遗产：2026年8月23日的教科文组织名录快照。')}</li>
    <li>${T('Maps: Natural Earth (public domain), ISO 3166 boundary view. Imagery and elevation: NASA-derived textures from the three-globe package. Flags: flag-icons. Country codes and names: world-countries.', '地图：Natural Earth（公有领域），ISO 3166 视角边界。影像与高程：three-globe 软件包中源自 NASA 的贴图。国旗：flag-icons。国家代码与名称：world-countries。')}</li>
    <li>${T('Photos and article summaries load live from Wikipedia; videos from YouTube. Both need a connection and do not work in locked-down previews.', '图片与条目摘要实时来自维基百科，视频来自 YouTube；需联网，在受限预览环境中无法使用。')}</li></ul></div>
  <div class="card callout warn" style="margin-top:10px"><h3>${T('What has not been checked', '未经核实的内容')}</h3><p>${T('The written sections (history, politics commentary, society, culture, food, travel, nature, people, Chinese translations and Chinese heritage names) were written by an AI from general knowledge. They have not been checked line by line. Coordinates are approximate, travel budgets are rough estimates, article titles were not verified and videos were chosen from search titles without being watched. Verify anything important.', '文字栏目（历史、政治述评、社会、文化、美食、旅游、自然、名人、中文翻译及遗产中文名）由 AI 依据一般知识撰写，未逐条核实。坐标为近似值，旅行预算为粗略估算，维基条目名未经验证，视频仅按搜索标题挑选、未观看。重要信息请自行查证。')}</p></div>
  <div class="card" style="margin-top:10px"><h3>${T('Boundaries', '边界')}</h3><p>${T('Maps follow the ISO 3166 view and show disputed areas with dashed lines. They are for orientation only and are not a statement about sovereignty. The disputed-area layer is partial and may not reflect current control, for example in Ukraine.', '地图采用 ISO 3166 视角，争议地区以虚线标示。仅供定位参考，不代表对主权的任何主张。争议地区图层并不完整，也未必反映当前实际控制情况（例如乌克兰）。')}</p></div></div>`;
}

/* ----- router ----- */
let cleanup = null, lastRoute = '';
function route(keep) {
  const view = $('#view'), [name, arg, sec] = location.hash.replace(/^#\/?/, '').split('/');
  const r = ['globe', 'countries', 'compare', 'search', 'saved', 'about', 'c'].includes(name) ? name : 'globe';
  if (cleanup) { cleanup(); cleanup = null; }
  closeModal(); closePop();
  const y = keep === true ? scrollY : 0;
  const fresh = view.cloneNode(false); view.replaceWith(fresh); // drops old listeners
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === (r === 'c' ? 'countries' : r === 'about' ? 'saved' : r)));
  const labels = {globe: T('Globe', '地球仪'), countries: T('Countries', '国家'), compare: T('Compare', '比较'), search: T('Search', '搜索'), saved: T('Saved', '收藏')};
  $$('#nav a').forEach(a => $('span', a).textContent = labels[a.dataset.r]);
  $('#sub').textContent = T('Discover Every Country on Earth', '发现地球上的每一个国家');
  $('#btnLang').textContent = LANG === 'en' ? '中文' : 'EN';
  document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-CN';
  document.title = (r === 'c' && C[arg] ? cname(C[arg]) + ' · ' : '') + 'World Explorer 360';
  window.scrollTo(0, 0);
  if (r === 'c') cleanup = viewCountry(fresh, arg, keep === true ? null : sec);
  else if (r === 'globe') cleanup = viewGlobe(fresh, arg);
  else ({countries: viewCountries, compare: viewCompare, search: viewSearch, saved: viewSaved, about: viewAbout}[r])(fresh);
  if (y) window.scrollTo(0, y);
  lastRoute = location.hash;
}
const theme = t => { document.documentElement.dataset.theme = t; let m = $('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#10141b' : '#fffdf8'; };
theme(store.get('theme', 'light'));
$('#btnTheme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', t); theme(t); if (/globe|^$/.test(location.hash.replace(/^#\/?/, '').split('/')[0]) || location.hash.startsWith('#/c/')) route(true); };
$('#btnLang').onclick = () => { LANG = LANG === 'en' ? 'zh' : 'en'; store.set('lang', LANG); route(true); };
$('#nav').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); closeModal(); closePop(); window.scrollTo({top: 0, behavior: 'smooth'}); } });
window.addEventListener('hashchange', () => route());
route();
if (!store.set('probe', 1)) toast(T('Saving is unavailable here; notes last until you close the page.', '此处无法保存；笔记在关闭页面后会丢失。'));
