/* ---------- Leaders: who leads each country, with live photos from Wikipedia ---------- */
const ROLES = {
  P: ['President', '总统'], PM: ['Prime Minister', '总理'], PMS: ['Prime Minister', '首相'], CPM: ['Caretaker Prime Minister', '看守政府首脑'], APM: ['Acting Prime Minister', '代理总理'], CH: ['Chancellor', '总理'], TS: ['Taoiseach (Prime Minister)', '总理'],
  K: ['King', '国王'], EMP: ['Emperor', '天皇'], EM: ['Emir', '埃米尔'], SUPM: ['Sultan and Prime Minister', '苏丹兼首相'], YDPA: ['King (Yang di-Pertuan Agong)', '国家元首（最高元首）'], PRI: ['Prince', '亲王'], GD: ['Grand Duke', '大公'], POPE: ['Pope', '教宗'], COP: ['Co-Prince (President of France)', '大公（法国总统）'], HOS: ['Head of State', '国家元首'],
  CPPM: ['Crown Prince and Prime Minister', '王储兼首相'], SL: ['Supreme Leader', '最高领袖'], GSP: ['Party General Secretary and President', '党总书记、国家主席'], GSS: ['Party General Secretary and State Affairs President', '党总书记、国务委员长'], FSP: ['Party First Secretary and President', '党第一书记、国家主席'], PR: ['Premier', '总理'],
  TP: ['Transitional President', '过渡总统'], AP: ['Acting President', '代总统'], CHP: ['President of the Confederation (2027)', '联邦主席（2027年）'], COPR: ['Co-President', '联合总统'], CR: ['Captain Regent', '执政官'], CCM: ['Chair of the Council of Ministers', '部长会议主席'], CPRE: ['Chair of the Presidency', '主席团轮值主席'], CPC: ['Chair of the Presidential Council', '总统委员会主席'], CPLC: ['Chair of the Presidential Leadership Council', '总统领导委员会主席'], SC: ['Chair of the Sovereignty Council', '主权委员会主席'], CAB: ['Chair of the Cabinet of Ministers', '内阁总理'], PCM: ['President of the Council of Ministers', '部长会议主席'], MIN: ['Minister of State (head of government)', '国务大臣（政府首脑）'], GOV: ['President of the Governorate', '城国政府主席']
};
const RULER_NOTES = {
  AFG: ['Taliban authorities; recognised by very few states.', '塔利班当局；仅极少数国家承认。'],
  ESP: ['Leading a caretaker government on 2 January 2027.', '截至2027年1月2日领导看守政府。'],
  BEL: ['Resigned in December 2026 and leads a caretaker government.', '2026年12月辞职，现领导看守政府。'],
  NZL: ['Caretaker while coalition talks continue after the 2026 election.', '2026年大选后组阁谈判期间看守执政。'],
  CHE: ['A seven-member Federal Council governs; the presidency changes each year.', '瑞士由七人联邦委员会执政，联邦主席每年轮换。'],
  HTI: ['The presidency is vacant.', '总统职位空缺。'],
  LBY: ['A rival administration controls the east.', '东部由另一政权控制。'],
  SDN: ['Civil war; control of the country is divided.', '内战中，全国由不同势力分别控制。'],
  SRB: ['Outgoing; a new government was expected by mid-January 2027.', '即将卸任；新政府预计于2027年1月中旬前组成。'],
  VEN: ['Acting President. Nicolás Maduro has been held in the United States since January 2026.', '代总统。尼古拉斯·马杜罗自2026年1月起被美国关押。'],
  MMR: ['Military-led government whose legitimacy is disputed.', '军方主导的政府，其合法性存在争议。'],
  ESH: ['Disputed territory. Morocco administers most of it; the Polisario Front claims it as the Sahrawi Republic, led by Brahim Ghali.', '争议领土。大部分地区由摩洛哥管辖；波利萨里奥阵线主张成立撒拉威共和国，其领导人为卜拉欣·加利。']
};
const roleName = r => ROLES[r] ? T(ROLES[r][0], ROLES[r][1]) : r;
const pname = p => T(p.n, p.zh || p.n);
const initials = n => n.replace(/^(Sultan|Pope) /, '').split(/[\s-]+/).filter(Boolean).map(w => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase();

/* find the right article: the listed title first, then a search that must match both the name and the country */
const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const POLITICAL = /politic|president|minister|king|queen|sultan|emir|amir|monarch|pope|emperor|prince|duke|leader|chancellor|premier|statesman|officer|general|cleric|captain|governor|diplomat|economist|lawyer|military|head of/i;
const pcache = new Map();
function person(p, c) {
  const key = p.w + '|' + c.name;
  if (pcache.has(key)) return pcache.get(key);
  const job = limit(async () => {
    const about = s => (s.description || '') + ' ' + (s.extract || '');
    const named = s => plain(p.n + ' ' + p.w).split(/[^a-z0-9]+/).some(w => w.length > 2 && plain(s.title).includes(w));
    try { const s = await summary('en', p.w); if (s.type !== 'disambiguation' && named(s) && POLITICAL.test(about(s))) return s; } catch (e) {}
    const q = await getJSON(API + '&list=search&srlimit=3&srsearch=' + encodeURIComponent(`${p.n} ${c.name}`));
    const stem = plain(c.name).split(/[^a-z]+/).sort((a, b) => b.length - a.length)[0].slice(0, 5);
    for (const hit of (q.query && q.query.search) || []) {
      const s = await summary('en', hit.title);
      if (s.type !== 'disambiguation' && named(s) && POLITICAL.test(about(s)) && plain(about(s)).includes(stem)) return s;
    }
    throw new Error('no article');
  });
  pcache.set(key, job);
  job.catch(() => pcache.delete(key));
  return job;
}
const faceIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target; faceIO.unobserve(el);
  const [k, i] = el.dataset.face.split(':');
  person(C[k].ruler[i], C[k]).then(s => {
    if (!s.thumbnail || !s.thumbnail.source) return;
    el.style.backgroundImage = `url("${s.thumbnail.source.replace(/"/g, '%22')}")`; el.classList.add('has'); el.title = T('Photo: Wikimedia via Wikipedia', '图片：维基媒体（经维基百科）');
  }).catch(() => {});
}), {rootMargin: '200px'}) : null;
const lazyFaces = root => faceIO && $$('[data-face]', root).forEach(el => faceIO.observe(el));
const face = (k, i, cls = '') => { const p = C[k].ruler[i]; return `<span class="face ${cls}" data-face="${k}:${i}" role="img" aria-label="${esc(pname(p))}"><i>${esc(initials(p.n))}</i></span>`; };

function openLeader(k, i) {
  const c = C[k], p = c.ruler[i], note = RULER_NOTES[k];
  const show = title => detail({
    title: pname(p), sub: `${roleName(p.role)} · ${cname(c)}`, wikiTitle: title,
    body: `${note ? `<p class="small">${esc(T(note[0], note[1]))}</p>` : ''}<p><a class="chip" href="#/c/${k}">${esc(T('Open country profile', '查看国家'))} →</a></p>`
  });
  person(p, c).then(s => show(s.title), () => show(p.w));
}
document.addEventListener('click', e => { const b = e.target.closest('[data-lead]'); if (!b) return; e.preventDefault(); const [k, i] = b.dataset.lead.split(':'); openLeader(k, +i); });

function leaderCard(k) {
  const c = C[k], list = c.ruler || [], note = RULER_NOTES[k];
  const head = `<span class="where">${flag(c, 'mini')}<b>${esc(cname(c))}</b></span>`;
  if (!list.length) return `<div class="lcard">${head}<p class="small">${note ? esc(T(note[0], note[1])) : '—'}</p></div>`;
  const p = list[0], q = list[1];
  return `<div class="lcard">${head}
    <button type="button" class="who" data-lead="${k}:0">${face(k, 0)}<b>${esc(pname(p))}</b><small>${esc(roleName(p.role))}</small></button>
    ${q ? `<button type="button" class="also" data-lead="${k}:1">${face(k, 1, 'sm')}<span><b>${esc(pname(q))}</b><small>${esc(roleName(q.role))}</small></span></button>` : ''}
    ${note ? `<p class="small muted">${esc(T(note[0], note[1]))}</p>` : ''}</div>`;
}
function drawLeaders(body) {
  let region = store.get('lregion', ''), q = '';
  body.innerHTML = `<p class="small muted">${T(`Who leads each country, checked ${D.leadersChecked}. The large photo is the person who leads the government or holds the most power; below is the other top office. Tap a name to read more.`, `各国现任领导人，${D.leadersChecked}核对。大图为主持政府或掌握实权者，下方为另一最高职位。点击姓名查看详情。`)}<br>${LOCKED ? T('Photos cannot load in this preview. Open the app from your own site to see them.', '此预览环境无法载入照片，请在您自己的网站上打开应用查看。') : T('Photos load live from Wikipedia, so they need internet.', '照片实时来自维基百科，需要联网。')}</p>
    <input class="search" id="lq" type="search" placeholder="${T('Search a country or a leader', '搜索国家或领导人')}" aria-label="${T('Search a country or a leader', '搜索国家或领导人')}"><div class="scroller" id="lrg" style="margin:10px 0">${contChips(region)}</div><p class="small muted" id="lcount"></p><div class="lgrid" id="llist"></div>`;
  const draw = () => {
    const ids = IDS.filter(k => { const c = C[k]; return (!region || c.region === region) && (!q || plain([c.name, c.zh, ...(c.ruler || []).flatMap(p => [p.n, p.zh])].join(' ')).includes(q)); }).sort(byName);
    $('#lcount').textContent = T(ids.length === 1 ? '1 country or place' : `${ids.length} countries and places`, `${ids.length}个国家或地区`);
    $('#llist').innerHTML = ids.map(leaderCard).join('') || `<p>${T('Nothing matches.', '没有匹配项。')}</p>`;
    lazyFaces($('#llist'));
  };
  $('#lq').oninput = e => { q = plain(e.target.value.trim()); draw(); };
  $('#lrg').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; region = b.dataset.r; store.set('lregion', region); $('#lrg').innerHTML = contChips(region); draw(); };
  draw();
}
