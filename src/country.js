/* ---------- country profile ---------- */
/* small original isometric illustrations: boxes [x, y, z, width, depth, height, colour] */
function iso(boxes, label) {
  const pt = (x, y, z) => [(x - y) * 8.66 + 50, (x + y) * 5 - z * 10 + 34];
  const poly = (ps, fill) => `<polygon points="${ps.map(p => pt(...p).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="rgba(0,0,0,.25)" stroke-width=".5"/>`;
  const tone = (hex, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * f))).toString(16).padStart(2, '0')).join('');
  return `<svg viewBox="0 0 100 80" role="img" aria-label="${esc(label)}">${boxes.map(([x, y, z, w, d, h, c, roof]) => {
    const t = z + h;
    const sides = poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t]], tone(c, .82)) + poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t]], tone(c, .65));
    if (roof) { const a = [x + w / 2, y + d / 2, t + roof]; return sides + poly([[x, y, t], [x + w, y, t], a], tone(c, 1.15)) + poly([[x, y, t], [x, y + d, t], a], tone(c, 1.05)) + poly([[x, y + d, t], [x + w, y + d, t], a], tone(c, .92)) + poly([[x + w, y, t], [x + w, y + d, t], a], tone(c, .75)); }
    return sides + poly([[x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t]], tone(c, 1.12));
  }).join('')}</svg>`;
}
const ground = c => [-3, -3, -.5, 6, 6, .5, c];
const ART = {
  profile: [ground('#e9dcc0'), [-.3, -.3, 0, .3, .3, 4, '#8d6e53'], [0, -.3, 2.4, 2.6, .25, 1.6, '#e0472f']],
  geo: [ground('#8fc26b'), [-2.5, -2, 0, 3, 3, .2, '#9a8468', 3.2], [0, .4, 0, 2.2, 2.2, .2, '#b09a7c', 2], [-2.6, 1.4, 0, 2, 1.2, .2, '#5aa9e0']],
  history: [ground('#e6d3a8'), [-2.4, -.6, 0, 4.8, 1.8, .4, '#cdb68a'], [-2, 0, .4, .6, .6, 2.4, '#ead9b4'], [-.3, 0, .4, .6, .6, 2.4, '#ead9b4'], [1.4, 0, .4, .6, .6, 2.4, '#ead9b4'], [-2.4, -.4, 2.8, 4.8, 1.4, .4, '#cdb68a', 1]],
  politics: [ground('#c9d0ee'), [-2.3, -1.2, 0, 4.6, 2.6, 1.6, '#e8e6f4'], [-.9, -.6, 1.6, 1.8, 1.4, .8, '#e8e6f4', 1.5], [-.1, 0, 3.2, .15, .15, 1.4, '#4650b8']],
  economy: [ground('#b7e2db'), [-2.2, -.5, 0, 1, 1, 1.4, '#0f8b8d'], [-.6, -.5, 0, 1, 1, 2.6, '#18a7a0'], [1, -.5, 0, 1, 1, 4, '#3cc2ae']],
  society: [ground('#dccbee'), [-2.4, -1.6, 0, 1.8, 1.8, 1.5, '#f3e3c8', 1.2], [.2, -1, 0, 1.8, 1.8, 2.2, '#b08ad6', 1.2], [-1.4, 1, 0, 1.6, 1.6, 1, '#f2a65a', 1]],
  culture: [ground('#f4c9dc'), [-1.8, -1.8, 0, 3.6, 3.6, .7, '#c2407a'], [-1.3, -1.3, .7, 2.6, 2.6, .9, '#e8739f'], [-.8, -.8, 1.6, 1.6, 1.6, .9, '#f7a7c2', 1.6]],
  food: [ground('#fbd9a5'), [-2.2, -2.2, 0, 4.4, 4.4, .25, '#ffffff'], [-1.4, -1.2, .25, 1.4, 1.4, .8, '#f08a24', .5], [.2, -.2, .25, 1.6, 1.6, .5, '#7cb342'], [-1, .8, .25, 1, 1, 1.1, '#d9432f', .4]],
  travel: [ground('#bfdcf7'), [-2, -1, 0, 1.2, 1.2, 3.6, '#e9e4da', 1.4], [0, -.4, 0, 2.6, 1.4, 1.2, '#2a6fdb'], [.4, -.4, 1.2, 1.6, 1.4, .7, '#8fc1ff']],
  nature: [ground('#a9d48b'), [-1.9, -1.5, 0, .5, .5, .9, '#8a5a36'], [-2.5, -2.1, .9, 1.7, 1.7, .1, '#2f8f4e', 2.6], [.5, .3, 0, .4, .4, .7, '#8a5a36'], [0, -.2, .7, 1.4, 1.4, .1, '#43a860', 2.1], [-1.6, 1.3, 0, 1.6, 1.2, .2, '#5aa9e0']],
  people: [ground('#e8d3c1'), [-1.8, -.6, 0, 1, 1, 1.8, '#8a5a44'], [-1.7, -.5, 1.8, .8, .8, .8, '#e8b894'], [.2, -.2, 0, 1, 1, 2.4, '#c2663f'], [.3, -.1, 2.4, .8, .8, .8, '#d99c74']],
  video: [ground('#f3b9b6'), [-2.2, -.4, 0, 4.4, .6, 3, '#c9302a'], [-.4, .2, .9, 1.2, .2, 1.2, '#ffffff']],
  notes: [ground('#fff0b3'), [-1.8, -1.8, 0, 3.6, 3.6, .4, '#f2c94c'], [-1.8, -1.8, .4, 3.6, 3.6, .15, '#fff6d6']]
};
const SECS = [
  ['profile', 'Profile', '国家概况', '#d9472f'], ['geo', 'Geography', '地理', '#2e8b57'], ['history', 'History', '历史', '#a86b12'], ['politics', 'Politics', '政治', '#4650b8'],
  ['economy', 'Economy', '经济', '#0f7f82'], ['society', 'Society', '社会', '#7a4bb0'], ['culture', 'Culture', '文化', '#c2407a'], ['food', 'Food', '美食', '#d8720f'],
  ['travel', 'Travel', '旅游', '#2a6fdb'], ['nature', 'Nature', '自然', '#3f7d2c'], ['people', 'People', '名人', '#8a5a44'], ['video', 'Video & sources', '视频与资料', '#c9302a'], ['notes', 'My notes', '我的笔记', '#9a7b0a']];

/* ----- chart helpers ----- */
function parsePct(str) {
  if (!str) return [];
  let t = String(str); for (let i = 0; i < 3; i++) t = t.replace(/[(（][^()（）]*[)）]/g, '');
  const out = [];
  for (const part of t.split(/[,，;；、]|(?<=%)\s+and\s+/)) {
    const m = part.match(/^\s*(?:and\s+)?(.*?)[\s:：]*(?:about|approximately|约)?\s*<?\s*(\d+(?:\.\d+)?)\s*[%％]/);
    if (m && m[1].trim() && m[1].length < 48) out.push([m[1].replace(/[-–<>约]\s*$/, '').trim(), +m[2]]);
  }
  return out;
}
const CHART = ['#d9472f', '#2a6fdb', '#f2a90f', '#2e8b57', '#7a4bb0', '#0f9d9a', '#c2407a', '#8a5a44', '#7f8c9b'];
function donut(title, data, note) {
  if (!data.length) return '';
  let items = data.slice(0, 8); if (data.length > 8) items.push([T('Other listed', '其他'), data.slice(8).reduce((a, x) => a + x[1], 0)]);
  const total = Math.max(100, items.reduce((a, x) => a + x[1], 0)), R = 42, L = 2 * Math.PI * R; let acc = 0;
  const rings = items.map(([n, v], i) => { const len = v / total * L, s = `<circle r="${R}" cx="60" cy="60" fill="none" stroke="${CHART[i % 9]}" stroke-width="24" stroke-dasharray="${Math.max(.1, len - .7)} ${L}" stroke-dashoffset="${-acc}" transform="rotate(-90 60 60)"><title>${esc(n)} ${v}%</title></circle>`; acc += len; return s; }).join('');
  return `<div class="card"><h4>${esc(title)}</h4><div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="${esc(title)}">${rings}</svg><ul>${items.map(([n, v], i) => `<li><i style="background:${CHART[i % 9]}"></i><span>${esc(n)} <b>${+v.toFixed(1)}%</b></span></li>`).join('')}</ul></div>${note ? `<p class="src">${esc(note)}</p>` : ''}</div>`;
}
function bars(title, data, color, note, max) {
  if (!data.length) return '';
  const top = max || Math.max(...data.map(x => x[1]));
  return `<div class="card"><h4>${esc(title)}</h4><div class="bars" style="--c:${color}">${data.map(([n, v, shown]) => `<div class="bar"><div class="l"><span>${esc(n)}</span><b>${esc(shown ?? v + '%')}</b></div><div class="t"><i style="width:${Math.max(1, v / top * 100)}%"></i></div></div>`).join('')}</div>${note ? `<p class="src">${esc(note)}</p>` : ''}</div>`;
}
const yearOf = s => { const m = String(s || '').match(/\((?:FY)?(\d{4})(?:\/\d{2,4})?(?: est\.)?\)/); return m ? m[1] : ''; };
/* rank among all entries for one indicator */
const rankCache = {};
function rankOf(c, key) {
  if (!c.ind[key]) return '';
  if (!rankCache[key]) rankCache[key] = IDS.filter(k => C[k].ind[key]).sort((a, b) => C[b].ind[key][0] - C[a].ind[key][0]);
  const n = rankCache[key].indexOf(c.iso3) + 1;
  return T(`rank ${n} of ${rankCache[key].length}`, `${rankCache[key].length}个中排第${n}`);
}
const bubble = (label, value, sub, color) => `<div class="bubble" style="--c:${color}"><small>${esc(label)}</small><b>${esc(value)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`;
const indB = (c, key, label, unit, color) => c.ind[key] ? bubble(label, key === 'areaTotal' ? Math.round(c.ind[key][0]).toLocaleString(LANG === 'zh' ? 'zh-CN' : 'en-GB') + unit : unit === '%' ? c.ind[key][0] + '%' : unit === '$' ? fmt(c.ind[key][0], '$') : fmt(c.ind[key][0], unit), [c.ind[key][1], rankOf(c, key)].filter(Boolean).join(' · '), color) : '';

function viewCountry(view, k, jump) {
  const c = C[k];
  if (!c) { view.innerHTML = `<div class="wrap"><p>${T('No such country.', '没有这个国家。')}</p></div>`; return; }
  const p = c.p || {}, fb = c.fb, zh = p.zh || {}, pl = D.places[k] || {cities: [], peaks: [], regions: []};
  /* a source value, translated when we have a translation */
  const v = key => LANG === 'zh' && zh[key] ? zh[key] : fb[key];
  const fact = (label, key, extra) => { const x = key ? v(key) : extra; if (!x) return ''; return `<dt>${esc(label)}</dt><dd>${esc(x).replace(/\n/g, '<br>')}${LANG === 'zh' && key && !zh[key] && /[A-Za-z]{4}/.test(x) ? ' <span class="muted small">（原文）</span>' : ''}</dd>`; };
  const facts = rows => { const h = rows.join(''); return h ? `<div class="card"><dl class="facts">${h}</dl></div>` : ''; };
  const note = (title, pair, color) => pair ? `<div class="callout" style="--c:${color}"><h4>${esc(title)}</h4><p>${esc(P(pair))}</p></div>` : '';
  const itemCards = (list, color, group, icon) => `<div class="grid tight">${list.map((x, i) => `<button type="button" class="pcard" style="--c:${color}" data-item="${group}:${i}"><div class="pic" data-wiki="${esc(x.wiki)}">${icon}</div><div class="tx">${x.type || x.cat ? `<span class="tag">${esc(typeName(x.type || x.cat))}</span>` : ''}<h4>${esc(P(x.n))}</h4>${x.life ? `<p class="small">${esc(x.life)}</p>` : ''}<p>${esc(P(x.d))}</p></div></button>`).join('')}</div>`;
  const typeName = t => ({dish: T('Dish', '菜肴'), street: T('Street food', '街头小吃'), sweet: T('Sweet', '甜品'), drink: T('Drink', '饮品'), leader: T('Leadership', '政治人物'), science: T('Science', '科学'), arts: T('Arts', '艺术'), sport: T('Sport', '体育'), thought: T('Thought', '思想'), other: T('Other', '其他')}[t] || t);
  const src = `<p class="src">${T('Figures: CIA World Factbook, final edition (published up to early 2026). The year of each figure is shown.', '数据来源：美国中情局《世界概况》最终版（发布至2026年初），括号内为数据年份。')}</p>`;
  const lead = c.lead || {};
  const changed = !!(lead.headState || lead.headGov);
  const leaderText = key => lead[key] ? (LANG === 'zh' ? lead[key + 'Zh'] || lead[key] : lead[key]) : fb[key];
  const sections = {};

  sections.profile = `
    <p class="lead">${esc(P(p.intro) || fb.background || '')}</p>
    ${c.status !== 'member' ? `<div class="callout warn"><h4>${T('Status', '地位说明')}</h4><p>${esc(T(c.statusNote, c.statusNoteZh))}</p></div>` : ''}
    <div class="charts">
    ${facts([fact(T('Official name', '正式名称'), null, T(c.official, c.zhOfficial || c.official)), fact(T('Capital', '首都'), null, c.capital.join(', ') || fb.capitalFB),
      fact(T('Continent', '大洲'), null, `${rname(c.region)} · ${rname(c.subregion)}`), fact(T('Languages', '语言'), 'languages'),
      fact(T('Currency', '货币'), null, c.currencies.map(x => `${x.name} (${x.code}${x.symbol ? ' ' + x.symbol : ''})`).join('; ')),
      fact(T('National symbols', '国家象征'), 'symbols'), fact(T('National colours', '代表色'), 'colors'), fact(T('National day', '国庆日'), 'holiday'),
      fact(T('Anthem', '国歌'), 'anthem'), fact(T('Calling code', '电话区号'), null, c.calling), fact(T('Web domain', '网络域名'), null, c.tld.join(' '))])}
    <div class="card"><h4>${T('Flag', '国旗')}</h4>${flag(c)}<p class="small">${esc(fb.flagDesc || '')}</p></div>
    ${donut(T('Age structure', '年龄结构'), [['0–14', parseFloat(fb.age_0_14)], ['15–64', parseFloat(fb.age_15_64)], ['65+', parseFloat(fb.age_65)]].filter(x => x[1]), yearOf(fb.age_0_14) && T(`${yearOf(fb.age_0_14)} estimate`, `${yearOf(fb.age_0_14)}年估计`))}
    ${c.ind.urban ? `<div class="card"><h4>${T('Living in towns and cities', '城镇人口')}</h4><div class="people10" aria-hidden="true">${Array.from({length: 10}, (_, i) => `<span class="${i < Math.round(c.ind.urban[0] / 10) ? 'on' : ''}">🧍</span>`).join('')}</div><p><b>${c.ind.urban[0]}%</b>${yr(c.ind.urban[1])}</p></div>` : ''}
    </div>${src}`;

  sections.geo = `
    <h3>${T('3D relief', '3D地形')}</h3><p class="small muted">${T('Drag to turn and tilt, pinch to zoom. Heights are exaggerated and coarse (about 20 km per data point), so small countries look flat.', '拖动旋转与俯仰，双指缩放。高度经夸大且较粗略（约每20公里一个数据点），小国看起来较平。')}</p>
    <div id="relief"><div class="layers scroller"></div><div class="mapbox"><canvas></canvas><canvas aria-label="3D"></canvas><div class="gzoom"><button type="button" data-z="1.3">＋</button><button type="button" data-z="0.77">－</button></div></div></div>
    <h3 style="margin-top:18px">${T('Layered map', '分层地图')}</h3><p class="small muted">${T('Tap a marker for details, or a neighbour to visit it. Dashed purple lines are disputed boundaries or areas.', '点击标记查看详情，点击邻国前往该国。紫色虚线为争议边界或地区。')}</p>
    <div id="flat"><div class="layers scroller"></div><div class="mapbox"><canvas></canvas><div class="gzoom"><button type="button" data-z="1.5">＋</button><button type="button" data-z="0.667">－</button></div></div></div>
    <div class="bubbles">${indB(c, 'areaTotal', T('Area', '面积'), T(' km²', ' 平方公里'), '#2e8b57')}${indB(c, 'density', T('People per km²', '人口密度（人/平方公里）'), '', '#2e8b57')}${bubble(T('Borders', '陆地邻国'), String(c.borders.length), c.landlocked ? T('landlocked', '内陆国') : '', '#2e8b57')}</div>
    ${facts([fact(T('Location', '位置'), 'location'), fact(T('Terrain', '地形'), 'terrain'), fact(T('Highest point', '最高点'), 'highest'), fact(T('Lowest point', '最低点'), 'lowest'), fact(T('Climate', '气候'), 'climate'), fact(T('Natural resources', '自然资源'), 'resources'), fact(T('Natural hazards', '自然灾害'), 'hazards'), fact(T('Coastline', '海岸线'), 'coast')])}
    <h3 style="margin-top:14px">${T('Mountains, rivers and regions', '山峰、河流与地貌')}</h3>
    <p>${[...pl.peaks.map(x => `▲ ${T(x[0], x[1] || x[0])} (${x[4]} m)`), ...pl.regions.map(x => T(x[0], x[1] || x[0])), ...riversIn(k).map(r => '〜 ' + T(r.n, r.z || r.n))].map(t => `<span class="chip">${esc(t)}</span>`).join(' ') || T('None listed in the map data.', '地图数据中未列出。')}</p>
    <h3>${T('Neighbours', '邻国')}</h3><div class="row">${c.borders.filter(n => C[n]).map(n => `<a class="chip" href="#/c/${n}">${flag(C[n], 'mini')}${esc(cname(C[n]))}</a>`).join('') || T('No land neighbours.', '没有陆地邻国。')}</div>
    <p class="src">${T('Maps: Natural Earth (ISO 3166 boundary view) and NASA imagery. Boundaries are for reference only and imply no judgement.', '地图：Natural Earth（ISO 3166 视角边界）与 NASA 影像。边界仅供参考，不代表任何立场。')}</p>`;

  sections.history = `
    <div class="row"><button type="button" id="play">▶ ${T('Play the timeline', '播放时间线')}</button><span class="small muted">${T('Tap an entry to learn more.', '点击条目了解更多。')}</span></div>
    <ol class="tl" id="tl">${(p.history || []).map((h, i) => `<li data-h="${i}"><div class="card" role="button" tabindex="0"><span class="yr">${esc(h[0])}</span><h4>${esc(T(h[1], h[2]))}</h4><p>${esc(T(h[3], h[4]))}</p></div></li>`).join('')}</ol>
    ${facts([fact(T('Independence', '独立'), 'independence')])}
    ${LANG === 'en' && fb.background ? `<details class="card"><summary>${T('Background from the World Factbook', '《世界概况》背景介绍')}</summary><p>${esc(fb.background)}</p></details>` : ''}`;

  const legs = (fb.legislature || []).filter(l => l.name || l.seats);
  sections.politics = `
    <div class="flow" style="--c:#4650b8">
      ${leaderText('headState') ? `<div class="node"><small>${T('Head of state', '国家元首')}</small>${esc(leaderText('headState'))}</div><div class="link"></div>` : ''}
      ${leaderText('headGov') ? `<div class="node"><small>${T('Head of government', '政府首脑')}</small>${esc(leaderText('headGov'))}</div><div class="link"></div>` : ''}
      <div class="node"><small>${T('System of government (source wording)', '政体（来源表述）')}</small>${esc(v('govType') || '—')}</div><div class="link"></div>
      <div class="branches">
        <div class="node"><small>${T('Executive', '行政')}</small>${esc(fb.cabinet || '—')}</div>
        <div class="node"><small>${T('Legislature', '立法')}</small>${lead.legislatureReplaced ? esc(T('Kurultai (one chamber)', '库鲁尔泰（一院制）')) : legs.length ? legs.map(l => esc([l.name, l.seats && (T('seats: ', '席位：') + l.seats)].filter(Boolean).join(' · '))).join('<br>') : '—'}</div>
        <div class="node"><small>${T('Judiciary', '司法')}</small>${esc((fb.judiciary || '—').slice(0, 230))}</div>
      </div>
    </div>
    <p class="src">${changed ? T(`Leaders updated in a check on ${D.leadersChecked}; other details are from the early-2026 Factbook.`, `领导人已于${D.leadersChecked}核对更新；其他内容出自2026年初的《世界概况》。`) : T(`Leaders as listed in the early-2026 Factbook; a check on ${D.leadersChecked} found no change.`, `领导人依据2026年初版《世界概况》；${D.leadersChecked}核对未发现变化。`)}${lead.source ? ` <a href="${esc(lead.source)}" target="_blank" rel="noopener">${T('Source of update', '更新来源')}</a>` : ''}</p>
    ${lead.note ? `<div class="callout warn"><h4>${T('Since the source was written', '来源发布后的变化')}</h4><p>${esc(T(lead.note, lead.noteZh || lead.note))}</p></div>` : changed ? `<div class="callout warn"><p>${T('Leaders have changed since the source edition, so seat figures and election dates below may be out of date.', '来源版本之后领导人已有变动，下列议席与选举信息可能过时。')}</p></div>` : ''}
    ${note(T('How government works', '政治制度'), (p.politics || {}).system, '#4650b8')}${note(T('International relations', '国际关系'), (p.politics || {}).relations, '#4650b8')}${note(T('Challenges', '面临的挑战'), (p.politics || {}).challenges, '#4650b8')}
    <details class="card"><summary><b>${T('Elections, parliament and parties (source text in English)', '选举、议会与政党（英文原文）')}</b></summary><dl class="facts">
      ${fact('Selection of leaders', null, fb.electionProcess)}${fact('Latest result', null, fb.electionResults)}${fact('Next election', null, fb.nextElection)}${fact('Voting', null, fb.suffrage)}
      ${lead.legislatureReplaced ? '' : legs.map(l => fact(l.name || 'Chamber', null, [l.structure, l.seats && 'seats: ' + l.seats, l.system, l.term && 'term: ' + l.term, l.last && 'last election: ' + l.last, l.parties && 'parties: ' + l.parties, l.women && 'women: ' + l.women, l.next && 'next: ' + l.next].filter(Boolean).join('\n'))).join('')}
      ${fact('Political parties', null, fb.parties)}${fact('Legal system', null, fb.legal)}${fact('Constitution', null, fb.constitution)}${fact('Administrative divisions', null, fb.admin)}${fact('International organisations', null, fb.orgs)}
    </dl></details>`;

  const sectors = [[T('Agriculture', '农业'), parseFloat(fb.gdp_agri)], [T('Industry', '工业'), parseFloat(fb.gdp_ind)], [T('Services', '服务业'), parseFloat(fb.gdp_serv)]].filter(x => x[1]);
  const energy = fb.energyMix ? Object.entries(fb.energyMix).map(([n, s]) => [({'fossil fuels': T('Fossil fuels', '化石燃料'), nuclear: T('Nuclear', '核能'), solar: T('Solar', '太阳能'), wind: T('Wind', '风能'), hydroelectricity: T('Hydro', '水电'), 'tide and wave': T('Tide and wave', '潮汐波浪'), geothermal: T('Geothermal', '地热'), 'biomass and waste': T('Biomass and waste', '生物质与废弃物')})[n] || n, parseFloat(s)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]) : [];
  sections.economy = `
    ${c.fixNote ? `<div class="callout warn"><p>${esc(T(c.fixNote[0], c.fixNote[1]))}</p></div>` : ''}
    ${v('overview') ? `<p>${esc(v('overview'))}</p><p class="src">${T('Summary as worded by the World Factbook, a US government publication.', '以上概述沿用《世界概况》（美国政府出版物）的表述。')}</p>` : ''}
    <div class="bubbles">${indB(c, 'gdp', T('GDP (exchange rate)', 'GDP（汇率法）'), '$', '#0f7f82')}${indB(c, 'gdpPPP', T('GDP (PPP)', 'GDP（购买力平价）'), '$', '#0f7f82')}${indB(c, 'gdpPC', T('GDP per person (PPP)', '人均GDP（购买力平价）'), '$', '#0f7f82')}${indB(c, 'growth', T('Real growth', '实际增长率'), '%', '#0f7f82')}${indB(c, 'inflation', T('Inflation', '通胀率'), '%', '#0f7f82')}${indB(c, 'unemp', T('Unemployment', '失业率'), '%', '#0f7f82')}${indB(c, 'debt', T('Public debt (% GDP)', '公共债务（占GDP）'), '%', '#0f7f82')}</div>
    <div class="charts">
      ${donut(T('GDP by sector', 'GDP产业构成'), sectors, yearOf(fb.gdp_serv) && T(`${yearOf(fb.gdp_serv)} estimate`, `${yearOf(fb.gdp_serv)}年估计`))}
      ${bars(T('Top export markets', '主要出口对象'), parsePct(v('expPartners')), '#0f7f82', yearOf(fb.expPartners))}
      ${bars(T('Top import sources', '主要进口来源'), parsePct(v('impPartners')), '#2a6fdb', yearOf(fb.impPartners))}
      ${bars(T('Electricity generation', '发电结构'), energy, '#d8720f', '', 100)}
    </div>
    ${facts([fact(T('Main industries', '主要产业'), 'industries'), fact(T('Farm products', '农产品'), 'agri'), fact(T('Exports', '出口商品'), 'expGoods'), fact(T('Imports', '进口商品'), 'impGoods'), fact(T('Workforce', '劳动力'), 'labor'), fact(T('Below poverty line', '贫困线以下'), 'poverty')])}
    <h3 style="margin-top:14px">${T('Infrastructure and technology', '基础设施与科技')}</h3>
    ${facts([fact(T('Electricity access', '通电率'), null, fb.electricity), fact(T('Internet users', '互联网普及率'), null, fb.internet), fact(T('Mobile subscriptions per 100', '每百人移动电话用户'), null, fb.mobile), fact(T('Airports', '机场数'), null, fb.airports), fact(T('Railway length', '铁路里程'), null, fb.rail), fact(T('Ports', '港口'), null, fb.ports)])}${src}`;

  sections.society = `
    <div class="bubbles">${indB(c, 'population', T('Population', '人口'), '', '#7a4bb0')}${indB(c, 'lifeExp', T('Life expectancy', '预期寿命'), T(' yrs', '岁'), '#7a4bb0')}${indB(c, 'medianAge', T('Median age', '年龄中位数'), T(' yrs', '岁'), '#7a4bb0')}${indB(c, 'infantMort', T('Infant deaths per 1,000', '婴儿死亡率（‰）'), '', '#7a4bb0')}${indB(c, 'fertility', T('Births per woman', '总和生育率'), '', '#7a4bb0')}${indB(c, 'literacy', T('Literacy', '识字率'), '%', '#7a4bb0')}</div>
    <div class="charts">${donut(T('Religions', '宗教'), parsePct(v('religions')), yearOf(fb.religions))}${donut(T('Ethnic groups', '民族构成'), parsePct(v('ethnic')), yearOf(fb.ethnic))}${bars(T('Languages spoken', '语言使用'), parsePct(v('languages')), '#7a4bb0', T('People may speak several languages.', '一人可能使用多种语言。'), 100)}</div>
    ${facts([fact(T('Religions', '宗教'), 'religions'), fact(T('Ethnic groups', '民族'), 'ethnic'), fact(T('Education spending', '教育支出'), null, fb.eduExp), fact(T('Years in school (expected)', '预期受教育年限'), null, fb.schoolYears), fact(T('Health spending', '卫生支出'), null, fb.healthExp), fact(T('Doctors per 1,000', '每千人医生数'), null, fb.physicians), fact(T('Hospital beds per 1,000', '每千人病床数'), null, fb.beds), fact(T('Gini index (inequality)', '基尼系数'), null, fb.gini)])}
    ${note(T('Education', '教育'), (p.society || {}).education, '#7a4bb0')}${note(T('Healthcare', '医疗'), (p.society || {}).health, '#7a4bb0')}${note(T('Customs and etiquette', '风俗与礼仪'), (p.society || {}).customs, '#7a4bb0')}${src}`;

  const cu = p.culture || {};
  sections.culture = `
    <div class="charts">${[['dress', T('Traditional clothing', '传统服饰'), '👘'], ['architecture', T('Architecture', '建筑'), '🏛️'], ['music', T('Music and dance', '音乐与舞蹈'), '🎶'], ['arts', T('Arts and literature', '艺术与文学'), '🎨'], ['lifestyle', T('Everyday life', '生活方式'), '☕']].map(([key, name, ic]) => cu[key] ? `<div class="card"><h4>${ic} ${name}</h4><p>${esc(P(cu[key]))}</p></div>` : '').join('')}</div>
    <h3 style="margin-top:14px">${T('Festivals through the year', '节庆日历')}</h3>
    <div class="months" style="--c:#c2407a">${Array.from({length: 12}, (_, i) => { const on = (p.festivals || []).some(f => f[2] === i + 1); return `<div class="month ${on ? 'on' : ''}">${T(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i], i + 1 + '月')}</div>`; }).join('')}</div>
    <div class="grid" style="margin-top:10px">${(p.festivals || []).map((f, i) => `<button type="button" class="pcard" style="--c:#c2407a" data-item="festivals:${i}"><div class="pic" data-wiki="${esc(f[5])}">🎉</div><div class="tx"><span class="tag">${f[2] ? T(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][f[2] - 1], f[2] + '月') : T('Date varies', '日期不固定')}</span><h4>${esc(T(f[0], f[1]))}</h4><p>${esc(T(f[3], f[4]))}</p></div></button>`).join('')}</div>`;

  sections.food = `
    ${itemCards(p.food || [], '#d8720f', 'food', '🍲')}
    ${note(T('Typical ingredients', '常用食材'), p.ingredients, '#d8720f')}${note(T('Regional cuisines', '地方风味'), p.cuisines, '#d8720f')}`;

  const tr = p.travel || {};
  const budget = tr.budget ? [[T('Budget', '经济型'), tr.budget[0]], [T('Mid-range', '舒适型'), tr.budget[1]], [T('Comfortable', '高档型'), tr.budget[2]]].map(([n, x]) => [n, x, 'US$' + x]) : [];
  sections.travel = `
    <h3>${T('Landmarks', '著名景点')}</h3>${itemCards(p.landmarks || [], '#2a6fdb', 'landmarks', '🏞️')}
    <h3 style="margin-top:16px">${T('Hidden gems', '小众秘境')}</h3>${itemCards(p.gems || [], '#2a6fdb', 'gems', '💎')}
    <h3 style="margin-top:16px">${T('UNESCO World Heritage', '联合国世界遗产')} (${c.unesco.length})</h3>
    <div class="row">${c.unesco.map((s, i) => `<button type="button" class="chip" data-u="${i}">${s.cat === 'natural' ? '🌿' : s.cat === 'mixed' ? '✨' : '🏛️'} ${esc(T(s.name, (p.unescoZh || {})[s.id] || s.name))}${s.danger ? ' ⚠' : ''}</button>`).join('') || T('No inscribed sites in the 2026 snapshot.', '2026年数据中暂无列入的遗产。')}</div>
    <p class="src">${T('UNESCO list snapshot of 23 August 2026. ⚠ marks sites on the in-danger list.', '世界遗产名录数据截至2026年8月23日。⚠ 表示濒危遗产。')}</p>
    ${note(T('When to go', '最佳季节'), tr.season, '#2a6fdb')}${note(T('Getting there and around', '交通'), tr.transport, '#2a6fdb')}
    <h3>${T('Suggested itinerary', '推荐行程')}</h3><ol class="steps" style="--c:#2a6fdb">${(tr.itinerary || []).map(s => `<li><b>${T('Day ', '第')}${esc(s[0])}${T('', '天')}</b><span>${esc(T(s[1], s[2]))}</span></li>`).join('')}</ol>
    <div style="margin-top:12px">${bars(T('Rough daily budget per person', '人均每日预算（粗略）'), budget, '#2a6fdb', T('An editorial estimate, not a quoted price or an official figure. Excludes international flights.', '编辑估算，并非报价或官方数据，不含国际机票。'))}</div>
    <p class="small muted">${T('Check your government’s current travel advice and entry rules before booking.', '订票前请查阅本国政府的最新旅行提醒与入境规定。')}</p>`;

  sections.nature = `
    <h3>${T('Wildlife', '野生动物')}</h3>${itemCards(p.wildlife || [], '#3f7d2c', 'wildlife', '🦋')}
    <h3 style="margin-top:16px">${T('National parks and protected areas', '国家公园与保护区')}</h3>${itemCards(p.parks || [], '#3f7d2c', 'parks', '🌲')}
    ${note(T('Ecosystems', '生态系统'), (p.nature || {}).ecosystems, '#3f7d2c')}${note(T('Environmental challenges', '环境挑战'), (p.nature || {}).challenges, '#3f7d2c')}
    ${facts([fact(T('Environmental issues (source)', '环境问题（来源）'), 'envIssues'), fact(T('Forest cover', '森林覆盖'), null, fb.land_forest), fact(T('Farmland', '农业用地'), null, fb.land_agricultural), fact(T('CO₂ emissions', '二氧化碳排放'), null, fb.co2)])}`;

  const cats = [...new Set((p.people || []).map(x => x.cat))];
  sections.people = `
    <div class="row" id="cats"><button type="button" class="chip on" data-cat="">${T('All', '全部')}</button>${cats.map(t => `<button type="button" class="chip" data-cat="${esc(t)}">${esc(typeName(t))}</button>`).join('')}</div>
    <div id="people" style="margin-top:10px">${itemCards(p.people || [], '#8a5a44', 'people', '👤')}</div>`;

  const vid = p.video;
  sections.video = `
    ${vid ? `<div class="video" id="video" style="background-image:url('https://i.ytimg.com/vi/${esc(vid.id)}/hqdefault.jpg')"><button type="button" aria-label="${T('Play video', '播放视频')}">▶</button></div><p><b>${esc(vid.title)}</b><br><span class="small muted">${T('A third-party YouTube video, found by search; its content has not been reviewed.', '第三方 YouTube 视频（经搜索找到），内容未经审看。')}</span></p>` : `<p>${T('No single video is embedded for this country. Use the search link.', '本国暂未嵌入视频，请使用搜索链接。')}</p>`}
    <div class="links">${vid ? ext('https://www.youtube.com/watch?v=' + vid.id, T('Watch on YouTube', '在 YouTube 观看')) : ''}${ext(ytSearch(c.name + ' travel documentary'), T('Search more videos', '搜索更多视频'))}</div>
    <h3 style="margin-top:18px">${T('References', '参考资料')}</h3>
    <div class="links">${ext('https://en.wikipedia.org/wiki/' + encodeURIComponent(c.name.replace(/ /g, '_')), 'Wikipedia (EN)')}${ext('https://zh.wikipedia.org/w/index.php?variant=zh-cn&search=' + encodeURIComponent(c.zh || c.name), '维基百科（中文）')}${c.fbFile ? ext('https://github.com/factbook/factbook.json/blob/master/' + c.fbFile, T('World Factbook data file (archive)', '《世界概况》数据存档')) : ''}${c.unesco.length ? ext('https://whc.unesco.org/en/statesparties/' + c.iso2.toLowerCase(), T('UNESCO country page', '教科文组织国家页面')) : ''}${ext(osm(c.latlng[0], c.latlng[1], 5), 'OpenStreetMap')}</div>
    <p class="src">${T('Written sections (history, culture, food, travel, people and so on) were written by an AI from general knowledge and have not been fact-checked line by line. Please verify anything important.', '文字栏目（历史、文化、美食、旅游、名人等）由 AI 依据一般知识撰写，未经逐条核实。重要信息请自行查证。')}</p>`;

  sections.notes = `
    <label for="note"><b>${T('My notes on ', '我的笔记：')}${esc(cname(c))}</b></label><textarea id="note" placeholder="${T('Type here. Saved on this device.', '在此输入，保存在本设备。')}"></textarea>
    <h4 style="margin-top:14px">${T('My links', '我的链接')}</h4><div id="mylinks"></div>
    <form id="addlink" class="row"><input name="t" placeholder="${T('Name', '名称')}" maxlength="80" required><input name="u" type="url" placeholder="https://" required><button type="submit">${T('Add link', '添加链接')}</button></form>`;

  const hero = (p.landmarks || [])[0];
  view.innerHTML = `<div class="wrap">
    <div class="hero"><div>
      <div class="kicker">${esc(rname(c.subregion || c.region))}</div>
      <h1>${esc(cname(c))}</h1>
      <p class="muted">${esc(LANG === 'zh' ? c.name : c.zh || '')}</p>
      ${flag(c)}
      <div class="row" style="margin-top:12px"><button type="button" id="bm"></button><button type="button" id="seeglobe">🌍 ${T('On the globe', '在地球仪上看')}</button><a class="chip" href="#/compare" id="cmp">📊 ${T('Compare', '比较')}</a></div>
    </div>${hero ? `<div class="heropic pic-hero"><div class="pic" data-wiki="${esc(hero.wiki)}" style="--c:#2a6fdb;position:absolute;inset:0;aspect-ratio:auto">🏞️</div><span style="position:relative">${esc(P(hero.n))}</span></div>` : ''}</div>
    <div class="bubbles">${bubble(T('Capital', '首都'), c.capital.join(', ') || '—', '', '#d9472f')}${indB(c, 'population', T('Population', '人口'), '', '#7a4bb0')}${indB(c, 'areaTotal', T('Area', '面积'), T(' km²', ' 平方公里'), '#2e8b57')}${indB(c, 'gdpPC', T('GDP per person (PPP)', '人均GDP（购买力平价）'), '$', '#0f7f82')}${indB(c, 'lifeExp', T('Life expectancy', '预期寿命'), T(' yrs', '岁'), '#c2407a')}${bubble(T('Currency', '货币'), c.currencies.map(x => x.code).join(', ') || '—', c.currencies.map(x => x.name).join(', '), '#d8720f')}</div>
    ${LOCKED ? `<div class="callout warn"><p class="small">${T('This preview blocks outside sites, so photos, live Wikipedia text and in-page video do not show. They load in the downloaded file or the installed app.', '此预览环境禁止访问外部网站，因此图片、维基百科实时内容和内嵌视频无法显示；下载版文件或安装后的应用中可以加载。')}</p></div>` : ''}
    <div class="subnav"><div class="scroller" id="subnav">${SECS.map(([id, en, z]) => `<button type="button" class="chip" data-go="${id}">${T(en, z)}</button>`).join('')}</div></div>
    ${SECS.map(([id, en, z, col], i) => `<section class="sec" id="s-${id}" style="--c:${col}"><div class="sech"><span class="num">${i + 1}</span><h2>${T(en, z)}</h2>${iso(ART[id], T(en, z))}</div>${sections[id]}</section>`).join('')}
  </div>`;

  /* wiring */
  const bm = $('#bm'), drawBm = () => bm.textContent = isSaved('c:' + k) ? T('★ Saved', '★ 已收藏') : T('☆ Bookmark', '☆ 收藏');
  bm.onclick = () => { toggleSave({id: 'c:' + k, type: 'country', iso: k}); drawBm(); }; drawBm();
  $('#seeglobe').onclick = () => { const m = MAIN[k]; if (m) { gstate.lon = m.c[0]; gstate.lat = m.c[1]; gstate.z = Math.max(1.3, Math.min(7, .5 / Math.sqrt(m.area))); } store.set('globe', gstate); store.set('nospin', true); location.hash = '#/globe/' + k; };
  $('#cmp').onclick = () => { const a = store.get('cmp', []).filter(x => x !== k); store.set('cmp', [k, ...a].slice(0, 4)); };
  const root = $('.wrap', view);
  root.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'); if (go) return $('#s-' + go.dataset.go).scrollIntoView({behavior: 'smooth'});
    const u = e.target.closest('[data-u]'); if (u) return unescoPopup(k, c.unesco[+u.dataset.u]);
    const it = e.target.closest('[data-item]');
    if (it) {
      const [g, i] = it.dataset.item.split(':');
      if (g === 'festivals') { const f = p.festivals[+i]; return detail({title: T(f[0], f[1]), sub: cname(c), body: `<p>${esc(T(f[3], f[4]))}</p>`, wikiTitle: f[5], links: [ext(ytSearch(f[0] + ' ' + c.name), 'YouTube')], save: {id: `i:${k}:${g}:${i}`, type: 'item', iso: k, g, i: +i}}); }
      return itemPopup(k, g, +i);
    }
    const h = e.target.closest('[data-h]'); if (h) { const x = p.history[+h.dataset.h]; return detail({title: T(x[1], x[2]), sub: `${cname(c)} · ${x[0]}`, body: `<p>${esc(T(x[3], x[4]))}</p>`, wikiTitle: x[1] + ' ' + c.name, links: [ext(wikiLink('History of ' + c.name), T('History on Wikipedia', '维基百科历史条目'))]}); }
  });
  $('#tl').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.click(); } });
  $('#cats').onclick = e => { const b = e.target.closest('[data-cat]'); if (!b) return; $$('#cats .chip').forEach(x => x.classList.toggle('on', x === b)); $$('#people .pcard').forEach((el, i) => el.style.display = !b.dataset.cat || p.people[i].cat === b.dataset.cat ? '' : 'none'); };
  let timer = 0;
  $('#play').onclick = () => {
    const items = $$('#tl li'), btn = $('#play');
    if (timer) { clearInterval(timer); timer = 0; btn.textContent = '▶ ' + T('Play the timeline', '播放时间线'); items.forEach(x => x.classList.remove('now')); return; }
    let i = 0; btn.textContent = '■ ' + T('Stop', '停止');
    const step = () => { if (!btn.isConnected || i >= items.length) { clearInterval(timer); timer = 0; if (btn.isConnected) btn.textContent = '▶ ' + T('Play the timeline', '播放时间线'); items.forEach(x => x.classList.remove('now')); return; } items.forEach((x, j) => x.classList.toggle('now', j === i)); items[i].classList.add('in'); items[i].scrollIntoView({behavior: 'smooth', block: 'center'}); i++; };
    step(); timer = setInterval(step, 2200);
  };
  if (vid) $('#video button').onclick = () => {
    if (location.protocol.startsWith('http') && !LOCKED) $('#video').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(vid.id)}?autoplay=1" title="${esc(vid.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    else { const a = document.createElement('a'); a.href = 'https://www.youtube.com/watch?v=' + vid.id; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
  };
  const note_ = $('#note'); note_.value = store.get('note.' + k, ''); note_.oninput = () => store.set('note.' + k, note_.value);
  const drawLinks = () => { const a = store.get('links.' + k, []); $('#mylinks').innerHTML = a.map((l, i) => `<div class="row" style="margin-bottom:6px">${ext(l.u, l.t)}<button type="button" data-del="${i}" aria-label="${T('Remove', '删除')}">✕</button></div>`).join('') || `<p class="small muted">${T('None yet.', '暂无。')}</p>`; };
  $('#mylinks').onclick = e => { const b = e.target.closest('[data-del]'); if (!b) return; const a = store.get('links.' + k, []); a.splice(+b.dataset.del, 1); store.set('links.' + k, a); drawLinks(); };
  $('#addlink').onsubmit = e => { e.preventDefault(); const f = e.target, u = f.u.value.trim(); if (!/^https?:\/\//i.test(u)) return toast(T('Use a web address starting with http', '请输入以 http 开头的网址')); const a = store.get('links.' + k, []); a.push({t: f.t.value.trim(), u}); store.set('links.' + k, a); f.reset(); drawLinks(); };
  drawLinks();
  lazyPics(view);
  /* reveal timeline, start maps when near, follow the section chips */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    if (e.target.matches('li')) e.target.classList.add('in');
    else if (e.target.id === 'relief') relief(e.target, k);
    else flatMap(e.target, k);
    io.unobserve(e.target);
  }), {rootMargin: '120px'});
  $$('#tl li', view).forEach(x => io.observe(x)); io.observe($('#relief')); io.observe($('#flat'));
  const spy = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.id.slice(2); $$('#subnav .chip').forEach(b => { const on = b.dataset.go === id; b.classList.toggle('on', on); if (on) { const sc = $('#subnav'); sc.scrollTo({left: b.offsetLeft - sc.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth'}); } }); }), {rootMargin: '-25% 0px -65% 0px'});
  $$('.sec', view).forEach(x => spy.observe(x));
  if (jump && SECS.some(s => s[0] === jump)) setTimeout(() => { const el = $('#s-' + jump); if (el) el.scrollIntoView(); }, 60);
  return () => { io.disconnect(); spy.disconnect(); clearInterval(timer); };
}

const ITEM_SEC = {food: 'food', landmarks: 'travel', gems: 'travel', wildlife: 'nature', parks: 'nature', people: 'people', festivals: 'culture'};
function itemPopup(k, g, i) {
  const c = C[k], x = c.p[g][i];
  detail({title: P(x.n), sub: cname(c) + (x.life ? ' · ' + x.life : ''), body: `<p>${esc(P(x.d))}</p>`, wikiTitle: x.wiki,
    links: [ext(ytSearch(x.n[0] + ' ' + c.name), 'YouTube'), 'lat' in x ? ext(osm(x.lat, x.lon), T('Map', '地图')) : ''], save: {id: `i:${k}:${g}:${i}`, type: 'item', iso: k, g, i}});
}
/* rivers whose path crosses a country (checked on their points) */
const riverCache = {};
function riversIn(k) {
  if (riverCache[k]) return riverCache[k];
  const fs = GEOBY[k] || [], seen = new Set(), out = [];
  if (fs.length) {
    const bounds = fs.map(f => d3.geoBounds(f));
    for (const r of D.water.rivers) {
      if (!r.n || seen.has(r.n)) continue;
      const pts = r.g === 'LineString' ? r.c : r.c.flat();
      let hits = 0;
      for (let n = 0; n < pts.length && hits < 2; n += 2) fs.some((f, j) => { const b = bounds[j], p = pts[n]; if (p[1] < b[0][1] || p[1] > b[1][1]) return false; if (b[0][0] <= b[1][0] && (p[0] < b[0][0] || p[0] > b[1][0])) return false; if (!d3.geoContains(f, p)) return false; hits++; return true; });
      if (hits >= 2) { seen.add(r.n); out.push(r); }
    }
  }
  return riverCache[k] = out.slice(0, 14);
}
