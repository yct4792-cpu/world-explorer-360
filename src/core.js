/* ---------- data, language, storage, helpers, live Wikipedia, popups ---------- */
const D = JSON.parse(document.getElementById('data').textContent);
const TEX = JSON.parse(document.getElementById('tex').textContent);
const C = D.c, IDS = Object.keys(C);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
/* true inside a claude.ai preview, which blocks outside pages, pop-up windows and downloads */
const LOCKED = /claude|anthropic/i.test(location.hostname);
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));

const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('we360.' + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('we360.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
let LANG = store.get('lang', 'en');
const T = (en, zh) => LANG === 'zh' ? (zh ?? en) : en;
const P = pair => Array.isArray(pair) ? (LANG === 'zh' ? pair[1] : pair[0]) : (pair || '');
const cname = c => T(c.name, c.zh || c.name);
const REG = {Africa: '非洲', Americas: '美洲', Asia: '亚洲', Europe: '欧洲', Oceania: '大洋洲', 'Eastern Africa': '东非', 'Middle Africa': '中非', 'Northern Africa': '北非', 'Southern Africa': '南部非洲', 'Western Africa': '西非', Caribbean: '加勒比', 'Central America': '中美洲', 'North America': '北美洲', 'South America': '南美洲', 'Central Asia': '中亚', 'Eastern Asia': '东亚', 'South-Eastern Asia': '东南亚', 'Southern Asia': '南亚', 'Western Asia': '西亚', 'Central Europe': '中欧', 'Eastern Europe': '东欧', 'Northern Europe': '北欧', 'Southeast Europe': '东南欧', 'Southern Europe': '南欧', 'Western Europe': '西欧', 'Australia and New Zealand': '澳大利亚和新西兰', Melanesia: '美拉尼西亚', Micronesia: '密克罗尼西亚', Polynesia: '波利尼西亚'};
const rname = r => T(r, REG[r] || r);
const flagURL = {};
const flag = (c, cls = '') => {
  const k = c.iso2;
  if (!flagURL[k]) flagURL[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(D.flags[k]);
  return `<img class="flag ${cls}" src="${flagURL[k]}" alt="${esc(T('Flag of ', '') + cname(c) + T('', '国旗'))}" width="64" height="48" loading="lazy">`;
};

/* numbers */
function fmt(v, unit) {
  if (v === undefined || v === null || !isFinite(v)) return '—';
  const a = Math.abs(v), zh = LANG === 'zh';
  let s;
  if (zh) s = a >= 1e12 ? +(v / 1e12).toFixed(2) + '万亿' : a >= 1e8 ? +(v / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '亿' : a >= 1e4 ? +(v / 1e4).toFixed(a >= 1e6 ? 0 : 1) + '万' : (+v.toFixed(a < 10 ? 2 : 1)).toLocaleString('zh-CN');
  else s = a >= 1e12 ? +(v / 1e12).toFixed(2) + ' tn' : a >= 1e9 ? +(v / 1e9).toFixed(1) + ' bn' : a >= 1e6 ? +(v / 1e6).toFixed(1) + ' m' : (+v.toFixed(a < 10 ? 2 : a < 1000 ? 1 : 0)).toLocaleString('en-GB');
  if (unit === '$') return (v < 0 ? '-$' : '$') + s.replace('-', '');
  return s + (unit || '');
}
const yr = y => y ? T(` (${y})`, `（${y}年）`) : '';

/* toast */
let toastT;
function toast(msg) { $$('.toast').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), 2200); }

/* popup */
let lastFocus = null;
function openModal(title, html) {
  lastFocus = document.activeElement;
  $('#mTitle').textContent = title; $('#mBody').innerHTML = html; $('#modal').hidden = false; $('#mBody').scrollTop = 0; $('#mClose').focus();
  return $('#mBody');
}
function closeModal() { $('#modal').hidden = true; $('#mBody').innerHTML = ''; if (lastFocus && lastFocus.focus) lastFocus.focus({preventScroll: true}); }
$('#mClose').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
const ext = (url, label) => `<a class="chip" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
const wikiLink = title => 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(title);
const ytSearch = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const osm = (lat, lon, z = 10) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=${z}/${lat}/${lon}`;

/* ---------- live Wikipedia (works outside locked-down previews) ---------- */
const wcache = new Map();
let wqueue = [], wactive = 0;
function limit(fn) { return new Promise((res, rej) => { wqueue.push({fn, res, rej}); pump(); }); }
function pump() { while (wactive < 3 && wqueue.length) { const j = wqueue.shift(); wactive++; j.fn().then(j.res, j.rej).finally(() => { wactive--; pump(); }); } }
async function getJSON(url, headers) { const r = await fetch(url, {headers}); if (!r.ok) throw new Error(r.status); return r.json(); }
const API = 'https://en.wikipedia.org/w/api.php?format=json&origin=*&action=query';
async function summary(lang, title) {
  return getJSON(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`, lang === 'zh' ? {'Accept-Language': 'zh-cn'} : undefined);
}
function wiki(title, lang = 'en') {
  const key = lang + '|' + title;
  if (wcache.has(key)) return wcache.get(key);
  const p = limit(async () => {
    let t = title, en = null, closest = false;
    try { en = await summary('en', t); if (en.type === 'disambiguation') throw new Error('dis'); }
    catch (e) {
      const s = await getJSON(API + '&list=search&srlimit=1&srsearch=' + encodeURIComponent(title));
      const hit = s.query && s.query.search[0]; if (!hit) throw e;
      t = hit.title; en = await summary('en', t); closest = true;
    }
    if (lang === 'zh') {
      try {
        const q = await getJSON(API + '&redirects=1&prop=langlinks&lllang=zh&titles=' + encodeURIComponent(en.title));
        const pg = Object.values(q.query.pages)[0];
        if (pg.langlinks) { const z = await summary('zh', pg.langlinks[0]['*']); z.thumbnail = z.thumbnail || en.thumbnail; z.closest = closest; return z; }
      } catch (e) {}
    }
    en.closest = closest;
    return en;
  });
  wcache.set(key, p);
  p.catch(() => wcache.delete(key));
  return p;
}
/* photos for cards: load when scrolled into view */
const picIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target; picIO.unobserve(el);
  wiki(el.dataset.wiki).then(s => {
    // a "closest match" article could show the wrong subject, so no photo from it
    if (s.thumbnail && s.thumbnail.source && !s.closest) { el.style.backgroundImage = `url("${s.thumbnail.source.replace(/"/g, '%22')}")`; el.classList.add('has'); el.title = T('Photo: Wikimedia via Wikipedia', '图片：维基媒体（经维基百科）'); }
  }).catch(() => {});
}), {rootMargin: '150px'}) : null;
const lazyPics = root => picIO && $$('.pic[data-wiki]', root).forEach(el => picIO.observe(el));

/* a detail popup with our text plus the live article */
function detail({title, sub, body = '', wikiTitle, links = [], save}) {
  const el = openModal(title, `${sub ? `<p class="muted small">${esc(sub)}</p>` : ''}${body}
    <div id="wk" class="callout" style="--c:#2a6fdb"><p class="muted">${T('Loading from Wikipedia…', '正在从维基百科载入…')}</p></div>
    <div class="links">${save ? `<button type="button" class="chip" id="mSave"></button>` : ''}${wikiTitle ? ext(wikiLink(wikiTitle), T('Wikipedia', '维基百科')) : ''}${links.join('')}</div>`);
  if (save) {
    const b = $('#mSave', el), draw = () => b.textContent = isSaved(save.id) ? T('★ Saved', '★ 已收藏') : T('☆ Bookmark', '☆ 收藏');
    b.onclick = () => { toggleSave(save); draw(); }; draw();
  }
  const box = $('#wk', el);
  if (!wikiTitle) { box.remove(); return el; }
  wiki(wikiTitle, LANG).then(s => {
    if (!box.isConnected) return;
    const img = s.thumbnail ? `<img class="wimg" src="${esc(s.thumbnail.source)}" alt="${esc(s.title)}">` : '';
    box.innerHTML = `${img}<h4>${esc(s.title)}${s.closest ? ` <span class="muted small">${T('(closest search match, may not be the same subject)', '（最接近的搜索结果，可能并非同一对象）')}</span>` : ''}</h4><p>${esc(s.extract || '')}</p><p class="src">${T('Live text and photo from Wikipedia (CC BY-SA). Photo credits are on the article.', '文字与图片实时来自维基百科（CC BY-SA），图片版权见条目。')}</p>`;
  }).catch(() => { if (box.isConnected) box.innerHTML = `<p class="muted">${T('The live article could not be loaded here (offline, or this preview blocks outside pages). Use the Wikipedia button.', '此处无法实时载入条目（离线，或预览环境禁止访问外部网页）。请点击“维基百科”按钮。')}</p>`; });
  return el;
}

/* ---------- bookmarks ---------- */
const saves = () => store.get('saves', []);
const isSaved = id => saves().some(s => s.id === id);
function toggleSave(item) {
  let a = saves();
  if (a.some(s => s.id === item.id)) { a = a.filter(s => s.id !== item.id); toast(T('Removed from Saved', '已取消收藏')); }
  else { a.unshift(item); toast(T('Saved', '已收藏')); }
  store.set('saves', a);
}
