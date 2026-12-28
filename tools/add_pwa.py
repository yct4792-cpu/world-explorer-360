"""给一个静态网页文件夹加上“可安装成手机应用”所需的文件。
用法: python3 add_pwa.py <文件夹> <应用全名> <短名(主屏幕下的名字)> <主题色#rrggbb> <图标图案> [图标背景色]
会写入: manifest.webmanifest、sw.js、4 个图标，并在 index.html 的 <head> 和 </body> 前插入标签（已插过就跳过）。"""
import sys, os, json, re, subprocess

folder, name, short, theme, kind = sys.argv[1:6]
iconbg = sys.argv[6] if len(sys.argv) > 6 else theme
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run([sys.executable, os.path.join(here, 'make_icons.py'), folder, kind, iconbg], check=True)

json.dump({
    "name": name, "short_name": short, "lang": "zh-CN",
    "start_url": "./", "scope": "./", "display": "standalone",
    "background_color": "#ffffff", "theme_color": theme,
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": "icon-mask-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]
}, open(os.path.join(folder, 'manifest.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# 预先缓存：首页、顶层 js/css、lib/ 里的库；其余（如大地图文件）第一次打开时再缓存
core = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']
for f in sorted(os.listdir(folder)):
    if f.endswith(('.js', '.css')) and f != 'sw.js': core.append(f)
if os.path.isdir(os.path.join(folder, 'lib')):
    core += ['lib/' + f for f in sorted(os.listdir(os.path.join(folder, 'lib')))]
slug = 'world-explorer-360'
import hashlib
stamp = hashlib.md5(open(os.path.join(folder, 'index.html'), 'rb').read()).hexdigest()[:8]
open(os.path.join(folder, 'sw.js'), 'w', encoding='utf-8').write(f'''// 离线缓存：本站文件先用缓存打开，同时在后台取新版本更新缓存
const C = '{slug}-{stamp}';
const CORE = {json.dumps(core, ensure_ascii=False)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(C).then(c => c.addAll(CORE.map(u => new Request(u, {{cache: 'reload'}})))).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('{slug}-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request, {{ignoreSearch: true}}).then(hit => {{
    const net = fetch(e.request).then(r => {{ if (r && r.ok) c.put(e.request, r.clone()); return r; }}).catch(() => hit);
    return hit || net;
  }})));
}});
''')

p = os.path.join(folder, 'index.html'); s = open(p, encoding='utf-8').read()
if 'manifest.webmanifest' not in s:
    head = f'''<meta name="theme-color" content="{theme}">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{short}">
'''
    s = re.sub(r'(</title>\n?)', lambda m: m.group(1) + head, s, count=1)
    reg = '''<script>
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic/i.test(location.hostname)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
</script>
'''
    i = s.rfind('</body>'); s = s[:i] + reg + s[i:]
    open(p, 'w', encoding='utf-8').write(s)
print('ok', folder, len(core), 'files precached')
