/* ---------- links open in a pop-up window inside the app ----------
   Wikipedia: an in-app reader. Maps: OpenStreetMap's embeddable map. World Factbook: the data already in the app.
   Anything else: the page in a frame, with a way out if that site refuses to be framed. */
const popEl = document.createElement('div');
popEl.id = 'pop'; popEl.hidden = true;
popEl.innerHTML = `<div class="psheet" role="dialog" aria-modal="true"><div class="shead"><button type="button" id="pBack" hidden>‹</button><h3 id="pTitle"></h3><button type="button" id="pClose">✕</button></div><div id="pBody"></div></div>`;
document.body.appendChild(popEl);
let popStack = [], popRun = 0, popFocus = null;
function popShow(entry) {
  if (popEl.hidden) popFocus = document.activeElement;
  popStack.push(entry); popEl.hidden = false; popDraw(); $('#pClose').focus({preventScroll: true});
}
function popDraw() {
  const e = popStack[popStack.length - 1], body = $('#pBody'), run = ++popRun;
  $('#pTitle').textContent = e.title; $('#pBack').hidden = popStack.length < 2;
  $('#pBack').setAttribute('aria-label', T('Back', '返回')); $('#pClose').setAttribute('aria-label', T('Close', '关闭'));
  body.className = ''; body.innerHTML = ''; body.scrollTop = 0;
  e.draw(body, () => run === popRun && !popEl.hidden);
}
function closePop() { if (popEl.hidden) return; popEl.hidden = true; popStack = []; popRun++; $('#pBody').innerHTML = ''; if (popFocus && popFocus.isConnected) popFocus.focus({preventScroll: true}); }
$('#pClose').onclick = closePop;
$('#pBack').onclick = () => { popStack.pop(); popDraw(); };
popEl.addEventListener('click', e => { if (e.target === popEl) closePop(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !popEl.hidden) { e.stopImmediatePropagation(); closePop(); } }, true);
const outLink = (url, label) => `<a class="chip" data-out href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
const lockedNote = () => T('This preview does not allow outside pages inside the window. It works in the installed app or the web address.', '此预览环境不允许在窗口内加载外部网页；安装后的应用或网页版可以正常使用。');

/* ----- any page in a frame ----- */
function popFrame(title, src, {outside = src, note, cls = ''} = {}) {
  popShow({title, draw(body) {
    if (LOCKED) { body.innerHTML = `<div class="pmsg"><p>${lockedNote()}</p>${outLink(outside, T('Open outside', '在外部打开'))}</div>`; return; }
    if (location.protocol === 'file:' && /youtube/.test(src)) { body.innerHTML = `<div class="pmsg"><p>${T('YouTube does not play inside a downloaded file. It plays in the installed app or the web address.', 'YouTube 无法在下载的文件中播放；安装后的应用或网页版可以播放。')}</p>${outLink(outside, T('Open outside', '在外部打开'))}</div>`; return; }
    body.className = 'pframe';
    body.innerHTML = `<iframe class="${cls}" src="${esc(src)}" title="${esc(title)}" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>
      <div class="pfoot"><span class="small muted">${esc(note || T('Blank page? Some sites refuse to be shown inside an app.', '页面空白？部分网站不允许在应用内显示。'))}</span>${outLink(outside, T('Open outside', '在外部打开'))}</div>`;
  }});
}
function popMap(lat, lon, z, title, outside) {
  const dx = Math.min(170, 260 / 2 ** z), dy = Math.min(80, dx * .7);
  const bbox = [Math.max(-180, lon - dx), Math.max(-85, lat - dy), Math.min(180, lon + dx), Math.min(85, lat + dy)].map(n => n.toFixed(4)).join(',');
  popFrame(title, `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lon}`, {outside, note: T('Map: © OpenStreetMap contributors. Drag and pinch to explore.', '地图：© OpenStreetMap 贡献者。可拖动和缩放。')});
}

/* ----- Wikipedia reader ----- */
const artCache = new Map();
const SKIPNS = /^(File|Special|Help|Wikipedia|Category|Template|Portal|Talk|User|Module|Draft|文件|特殊|帮助|分类|模板|主题|讨论|用户)[:：]/i;
const wapi = l => `https://${l}.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*`;
async function wjson(url) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { const r = await fetch(url, {signal: c.signal}); if (!r.ok) throw new Error(String(r.status)); return await r.json(); } finally { clearTimeout(t); }
}
/* find the article: exact title, else the best search match; then the Chinese one when reading in Chinese */
async function findTitle(lang, q) {
  let j = await wjson(wapi(lang) + '&action=query&redirects=1&titles=' + encodeURIComponent(q));
  const p = j.query && j.query.pages && j.query.pages[0];
  if (p && !p.missing && !p.invalid) return {lang, title: p.title, closest: false};
  j = await wjson(wapi(lang) + '&action=query&list=search&srlimit=1&srsearch=' + encodeURIComponent(q));
  const hit = j.query && j.query.search && j.query.search[0];
  if (!hit) throw new Error('notfound');
  return {lang, title: hit.title, closest: true};
}
async function article(lang, q, auto) {
  const key = lang + '|' + LANG + '|' + auto + '|' + q;
  if (artCache.has(key)) return artCache.get(key);
  let f = await findTitle(lang, q);
  if (auto && LANG === 'zh' && f.lang === 'en') {
    try {
      const j = await wjson(wapi('en') + '&action=query&redirects=1&prop=langlinks&lllang=zh&titles=' + encodeURIComponent(f.title));
      const l = j.query.pages[0].langlinks; if (l) f = {lang: 'zh', title: l[0].title, closest: f.closest};
    } catch (e) {}
  }
  const j = await wjson(wapi(f.lang) + '&action=parse&prop=text&redirects=1&disableeditsection=1&disablelimitreport=1' + (f.lang === 'zh' ? '&variant=zh-cn&uselang=zh-cn' : '') + '&page=' + encodeURIComponent(f.title));
  if (!j.parse) throw new Error('parse');
  const res = {title: String(j.parse.title), html: cleanArticle(j.parse.text, f.lang), lang: f.lang, closest: f.closest};
  artCache.set(key, res);
  return res;
}
/* keep text, tables, pictures and links to other articles; drop everything else */
function cleanArticle(html, lang) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,link,meta,base,iframe,frame,object,embed,form,input,button,select,textarea,noscript,template,svg,math,audio,video,source,map,area,.mw-editsection,.navbox,.vertical-navbox,.sistersitebox,.metadata,.ambox,.mbox-small,sup.reference,.mw-references-wrap,.reflist,.references,.mw-empty-elt,.noprint,.portalbox,.authority-control,[style*="display:none"],[style*="display: none"]').forEach(n => n.remove());
  const keep = new Set(['colspan', 'rowspan', 'alt']);
  doc.body.querySelectorAll('*').forEach(n => {
    const href = n.tagName === 'A' ? n.getAttribute('href') || '' : '', src = n.tagName === 'IMG' ? n.getAttribute('src') || '' : '', table = n.tagName === 'TABLE';
    for (const a of [...n.attributes]) if (!keep.has(a.name.toLowerCase())) n.removeAttribute(a.name);
    if (n.tagName === 'A') {
      let t = ''; try { t = href.startsWith('/wiki/') ? decodeURIComponent(href.slice(6).split('#')[0]).replace(/_/g, ' ') : ''; } catch (e) {}
      if (t && !SKIPNS.test(t)) { n.setAttribute('href', '#'); n.setAttribute('data-wl', lang); n.setAttribute('data-wt', t); }
    }
    if (n.tagName === 'IMG') {
      const u = src.startsWith('//') ? 'https:' + src : src;
      if (/^https:\/\/upload\.wikimedia\.org\//.test(u)) { n.setAttribute('src', u); n.setAttribute('loading', 'lazy'); } else n.remove();
    }
    if (table) { const w = doc.createElement('div'); w.className = 'scroll'; n.replaceWith(w); w.appendChild(n); }
  });
  return doc.body.innerHTML;
}
function popWiki(q, lang = 'en', outside, auto) {
  outside = outside || `https://${lang}.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`;
  popShow({title: q, draw(body, live) {
    if (LOCKED) { body.innerHTML = `<div class="pmsg"><p>${lockedNote()}</p>${outLink(outside, T('Open outside', '在外部打开'))}</div>`; return; }
    body.innerHTML = `<div class="pmsg muted">${T('Loading from Wikipedia…', '正在从维基百科载入…')}</div>`;
    article(lang, q, auto).then(a => {
      if (!live()) return;
      $('#pTitle').textContent = a.title;
      body.innerHTML = `${a.closest ? `<p class="callout warn small">${T('Closest search match; it may not be the same subject.', '最接近的搜索结果，可能并非同一对象。')}</p>` : ''}<div class="article">${a.html}</div><p class="src">${T('From Wikipedia, CC BY-SA. References are left out.', '内容来自维基百科（CC BY-SA），已省略参考文献。')}</p>`;
    }).catch(() => { if (live()) body.innerHTML = `<div class="pmsg"><p>${T('The article could not be loaded. Check your connection.', '无法载入条目，请检查网络。')}</p>${outLink(outside, T('Open outside', '在外部打开'))}</div>`; });
  }});
}
/* the World Factbook entry is already inside the app */
function popFactbook(k) {
  const c = C[k];
  popShow({title: cname(c) + ' · World Factbook', draw(body) {
    body.innerHTML = `<p class="src">${T('The source data built into this app (final edition, to early 2026).', '应用内置的原始资料（最终版，截至2026年初，英文）。')}</p><dl class="facts">${Object.entries(c.fb).map(([key, v]) => `<dt>${esc(key.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'))}</dt><dd>${esc(typeof v === 'string' ? v : Array.isArray(v) ? v.map(o => Object.values(o).join(' · ')).join('\n') : Object.entries(v).map(([a, b]) => a + ': ' + b).join('; ')).replace(/\n/g, '<br>')}</dd>`).join('')}</dl>`;
  }});
}

/* decide how to show a web address */
function openLink(url, label) {
  let u; try { u = new URL(url); } catch (e) { return; }
  const title = (label || u.hostname).replace(/\s*↗\s*$/, '').trim() || u.hostname;
  const w = u.hostname.match(/^(en|zh)\.(?:m\.)?wikipedia\.org$/);
  if (w) {
    let q = u.searchParams.get('search');
    if (!q && u.pathname.startsWith('/wiki/')) { try { q = decodeURIComponent(u.pathname.slice(6)).replace(/_/g, ' '); } catch (e) {} }
    if (q) return popWiki(q, w[1], url, u.searchParams.has('search'));
  }
  if (u.hostname === 'www.openstreetmap.org' && u.searchParams.has('mlat')) return popMap(+u.searchParams.get('mlat'), +u.searchParams.get('mlon'), +((u.hash.match(/map=(\d+)/) || [])[1] || 10), title, url);
  if (u.hostname === 'github.com' && u.pathname.startsWith('/factbook/')) { const k = IDS.find(i => C[i].fbFile && u.pathname.endsWith('/' + C[i].fbFile)); if (k) return popFactbook(k); }
  if (/(^|\.)youtube\.com$/.test(u.hostname) && u.searchParams.get('v')) return popFrame(title, 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(u.searchParams.get('v')), {outside: url});
  popFrame(title, url);
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.hasAttribute('data-out')) return;
  if (a.dataset.wt) { e.preventDefault(); return popWiki(a.dataset.wt, a.dataset.wl); }
  const href = a.getAttribute('href');
  if (!/^https?:\/\//i.test(href)) return;
  e.preventDefault();
  openLink(a.href, a.textContent);
});
