'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = {
  checking: ['Checking for update…', 'در حال بررسی به‌روزرسانی…'], skip: ['Skip update', 'رد کردن به‌روزرسانی'],
  upToDate: ['Up to date', 'نسخه شما به‌روز است'], updAvail: ['Update available', 'به‌روزرسانی جدید موجود است'],
  download: ['Download', 'دانلود'], continue: ['Continue', 'ادامه'],
  home: ['Home', 'خانه'], content: ['Content', 'محتوا'], modpacks: ['Modpacks', 'مودپک‌ها'], resourcepacks: ['Resource Packs', 'بسته‌های منبع'], shaderpacks: ['Shader Packs', 'شیدرها'], worlds: ['Worlds', 'جهان‌ها'], screenshots: ['Screenshots', 'اسکرین‌شات‌ها'], mods: ['Mods', 'مودها'], versions: ['Versions', 'نسخه‌ها'], accounts: ['Account', 'حساب'], launch: ['Launch', 'اجرا'], downloads: ['Downloads', 'دانلودها'], updates: ['Updates', 'به‌روزرسانی'], logs: ['Logs', 'لاگ‌ها'], settings: ['Settings', 'تنظیمات'],
  search: ['Search versions', 'جستجوی نسخه'], installed: ['Installed', 'نصب‌شده'], available: ['Available', 'موجود'], soon: ['Soon', 'به‌زودی'],
  install: ['Install', 'نصب'], installing: ['Installing…', 'در حال نصب…'], remove: ['Remove', 'حذف'], setDefault: ['Make default', 'پیش‌فرض کن'], default: ['Default', 'پیش‌فرض'],
  noInstalled: ['Nothing installed yet.', 'هنوز چیزی نصب نشده.'], none: ['No results.', 'نتیجه‌ای نیست.'], optiSoon: ['OptiFine support is coming soon.', 'پشتیبانی از OptiFine به‌زودی اضافه می‌شود.'],
  noVersion: ['No version installed yet', 'هنوز نسخه‌ای نصب نشده'], noVersionSub: ['Pick a Minecraft version to install.', 'یک نسخه ماینکرفت برای نصب انتخاب کن.'], browse: ['Browse versions', 'مشاهده نسخه‌ها'],
  version: ['Version', 'نسخه'], player: ['Minecraft username', 'نام کاربری ماینکرفت'], cracked: ['Cracked / Offline account', 'حساب آفلاین'], microsoft: ['Microsoft account', 'حساب مایکروسافت'], microsoftSetup: ['Microsoft sign-in needs an OAuth application ID before it can be enabled.', 'برای فعال‌سازی ورود مایکروسافت، شناسه برنامه OAuth لازم است.'], accountHint: ['Choose how you want to sign in. Offline accounts are for offline-mode servers and may not work on online-mode servers.', 'روش ورود را انتخاب کن. حساب آفلاین برای سرورهای آفلاین است و ممکن است در سرورهای آنلاین کار نکند.'], saveAccount: ['Save username', 'ذخیره نام کاربری'], play: ['Play', 'بازی'], running: ['Running…', 'در حال اجرا…'], preparing: ['Preparing…', 'در حال آماده‌سازی…'],
  firstNote: ['Game files download the first time you launch a version.', 'فایل‌های بازی در اولین اجرای هر نسخه دانلود می‌شوند.'],
  noDl: ['No downloads. Progress shows up here.', 'دانلودی نیست. پیشرفت اینجا نمایش داده می‌شود.'],
  copy: ['Copy', 'کپی'], export: ['Export', 'خروجی'], clear: ['Clear', 'پاک کردن'], copied: ['Copied', 'کپی شد'],
  appearance: ['Appearance', 'ظاهر'], theme: ['Theme', 'پوسته'], dark: ['Dark', 'تیره'], light: ['Light', 'روشن'], system: ['System', 'سیستم'], language: ['Language', 'زبان'],
  mcFolder: ['Minecraft folder', 'پوشه ماینکرفت'], change: ['Change', 'تغییر'], ram: ['Memory (RAM)', 'حافظه (RAM)'], java: ['Java', 'جاوا'], auto: ['Automatic', 'خودکار'],
  jvm: ['JVM arguments', 'آرگومان‌های JVM'], keepOpen: ['Keep launcher open while playing', 'لانچر هنگام بازی باز بماند'],
  about: ['About', 'درباره'], checkUpd: ['Check for updates', 'بررسی به‌روزرسانی'], dirNote: ['Folder changed. Install versions again.', 'پوشه عوض شد. نسخه‌ها را دوباره نصب کن.'],
  disclaimer: ['Minecraft is a trademark of Mojang AB. Orvane is not an official Minecraft product and is not affiliated with Mojang or Microsoft.', 'Minecraft علامت تجاری Mojang AB است. Orvane محصول رسمی ماینکرفت نیست و وابسته به Mojang یا Microsoft نیست.']
};
let lang = 'fa';
let screenshotItems = [];
let modalDraft = null;
const t = k => (S[k] || [k, k])[lang === 'fa' ? 1 : 0];
const LN = { vanilla: 'Vanilla', fabric: 'Fabric', forge: 'Forge', optifine: 'OptiFine' };
const LV = ['error', 'warn', 'info', 'debug'];
const st = { updateInfo: null, updateChecking: false, profiles: [], activeProfile: '', modResults: [], modQuery: '', modType: 'mod', modFiles: [], modKind: 'mods', page: 'launch', tab: 'available', loader: 'vanilla', q: '', cfg: null, ver: null, dl: {}, busy: {}, logs: [], lv: { error: 1, warn: 1, info: 1, debug: 0 }, lq: '', running: false, launching: false, sys: { ram: 8192, version: '' } };
let entered = false;
const api = async (ch, ...a) => { const r = await window.orvane.invoke(ch, ...a); if (!r.ok) throw new Error(r.e); return r.v; };
function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('on'), 3500); }
function applyTheme() {
  const c = st.cfg; lang = c.lang;
  const th = c.theme === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : c.theme;
  const r = document.documentElement; r.dataset.theme = th; r.lang = lang; r.dir = lang === 'fa' ? 'rtl' : 'ltr';
}
const logo = n => `<svg viewBox="0 0 48 48" width="${n}" height="${n}" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="none" stroke="var(--ac)" stroke-width="7"/><circle cx="36" cy="12" r="4.5" fill="var(--ac)"/></svg>`;
const fmt = l => `[${new Date(l.t).toISOString()}] ${l.level.toUpperCase()} ${l.src}: ${l.msg}`;

/* ---------- boot / splash ---------- */
function splash(msg, btns) { $('#app').innerHTML = `<div class="splash">${logo(88)}<h1>Orvane</h1><p class="mu" id="smsg">${msg}</p><div class="bar"><i class="ind"></i></div><div class="row">${btns}</div></div>`; }
function enter() {
  if (entered) return; entered = true;
  api('versions').then(v => { st.ver = v; render(); }).catch(e => { toast(e.message); st.ver = { vanilla: [], fabric: [], forge: {}, latest: '' }; render(); });
  render();
}
async function boot() {
  st.cfg = await api('cfg:get'); applyTheme(); st.sys = await api('sys'); st.logs = await api('logs');
  splash(t('checking'), `<button class="btn ghost" data-act="go">${t('skip')}</button>`);
  try {
    const u = await Promise.race([api('update'), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 7000))]);
    if (entered) return;
    if (u.newer) splash(`${t('updAvail')}: v${esc(u.latest)}`, `<button class="btn" data-act="open" data-url="${esc(u.url)}">${t('download')}</button><button class="btn ghost" data-act="go">${t('continue')}</button>`);
    else { $('#smsg').textContent = t('upToDate'); setTimeout(enter, 700); }
  } catch (e) { enter(); }
}

/* ---------- pages ---------- */
const NAV = [['launch', '⌂'], ['versions', '◧'], ['content', '▦'], ['screenshots', '▧'], ['accounts', '♙'], ['downloads', '⇩'], ['settings', '⚙'], ['updates', '⟳'], ['logs', '☰']];
function render() {
  if (!entered) return;
  $('#app').innerHTML = `<div class="shell"><aside class="sidebar"><div class="brandmark">${logo(38)}<div><b class="brand">ORVANE</b><small>Minecraft Launcher</small></div></div><nav>${NAV.map(([k, i]) => `<button class="nav ${st.page === k ? 'on' : ''}" data-act="nav" data-p="${k}"><span>${i}</span>${k==='launch'?t('home'):t(k)}</button>`).join('')}</nav><div class="side-foot">Orvane ${esc(st.sys.version || '3')}</div></aside><main id="page">${page()}</main></div><div id="dialogRoot"></div>`;
  if (st.page === 'logs') { const l = $('#loglist'); if (l) l.scrollTop = l.scrollHeight; }
}
const page = () => ({ content: pMods, screenshots: pScreenshots, versions: pVersions, launch: pLaunch, accounts: pAccounts, downloads: pDownloads, updates: pUpdates, logs: pLogs, settings: pSettings }[st.page] || pLaunch)();

function vRow(title, sub, right) { return `<div class="item"><div><b dir="ltr">${esc(title)}</b><div class="mu sm">${esc(sub)}</div></div><div class="row">${right}</div></div>`; }
function vList() {
  const q = st.q.trim().toLowerCase(), ins = st.cfg.installed;
  if (st.tab === 'installed') {
    const r = ins.filter(x => !q || `${x.loader} ${x.mc}`.includes(q));
    return r.length ? r.map(x => vRow(`${LN[x.loader]} ${x.mc}`, x.loaderVersion ? `${x.loader} ${x.loaderVersion}` : 'Vanilla',
      `${st.cfg.defaultId === x.id ? `<span class="tag">${t('default')}</span>` : `<button class="btn sm ghost" data-act="def" data-id="${esc(x.id)}">${t('setDefault')}</button>`}<button class="btn sm ghost" data-act="rm" data-id="${esc(x.id)}">${t('remove')}</button>`)).join('') : `<p class="mu">${t('noInstalled')}</p>`;
  }
  if (st.loader === 'optifine') return `<p class="mu">${t('optiSoon')}</p>`;
  const all = st.ver.vanilla.map(v => v.id);
  let ids = st.loader === 'vanilla' ? all : st.loader === 'fabric' ? all.filter(i => st.ver.fabric.includes(i)) : all.filter(i => st.ver.forge[i]);
  ids = ids.filter(i => !q || i.includes(q));
  return ids.map(id => {
    const k = `${st.loader}-${id}`, has = ins.some(x => x.id === k);
    return vRow(id, st.loader === 'forge' ? `Forge ${st.ver.forge[id]}` : LN[st.loader],
      has ? `<span class="tag ok">✓ ${t('installed')}</span>` : st.busy[k] ? `<span class="mu">${t('installing')}</span>` : `<button class="btn sm" data-act="inst" data-l="${st.loader}" data-v="${esc(id)}">${t('install')}</button>`);
  }).join('') || `<p class="mu">${t('none')}</p>`;
}
function pVersions() {
  if (!st.ver) return `<h1>${t('versions')}</h1><p class="mu">…</p>`;
  return `<h1>${t('versions')}</h1><input id="vq" class="in" placeholder="${t('search')}" value="${esc(st.q)}">
<div class="seg"><button class="${st.tab === 'installed' ? 'on' : ''}" data-act="tab" data-v="installed">${t('installed')} ${st.cfg.installed.length}</button><button class="${st.tab === 'available' ? 'on' : ''}" data-act="tab" data-v="available">${t('available')}</button></div>
${st.tab === 'available' ? `<div class="chips">${Object.keys(LN).map(l => `<button class="chip ${st.loader === l ? 'on' : ''}" data-act="loader" data-v="${l}">${LN[l]}${l === 'optifine' ? ` <small>${t('soon')}</small>` : ''}</button>`).join('')}</div>` : ''}
<div id="vlist" class="version-list">${vList()}</div>`;
}
function launchPct() { const c = st.cfg, id = c.defaultId || (c.installed[0] || {}).id, e = st.dl[id + ':game']; return e && e.total ? Math.min(100, Math.round(e.got / e.total * 100)) : 0; }
function pLaunch() {
  const c=st.cfg, ins=c.installed||[], sel=ins.find(x=>x.id===c.defaultId)||ins[0];
  const shortcut=[['accounts','♙','Account'],['downloads','⇩','Downloads'],['screenshots','▧','Screenshots'],['content','▦','Content'],['versions','◧','Versions'],['settings','⚙','Settings']];
  const ram=(c.ram/1024).toFixed(1);
  return `<section class="home-welcome"><div><p class="eyebrow">ORVANE 3 · MINECRAFT LAUNCHER</p><h1>Welcome back${c.player?`, ${esc(c.player)}`:''}</h1><p class="mu">Your worlds, mods and adventures — all in one place.</p></div><span class="status-pill">● ${st.running?'Game running':'Launcher ready'}</span></section>
  <div class="home-grid"><div class="card home-play"><div class="home-play-top"><div><p class="eyebrow">QUICK PLAY</p><h2>${sel?`${esc(LN[sel.loader]||sel.loader)} ${esc(sel.mc)}`:'Ready for your next adventure?'}</h2><p class="mu">${sel?'Selected installation':'Install a Minecraft version to get started.'}</p></div><div class="cube-mark">▦</div></div>
  ${sel?`<label>${t('version')}</label><select class="in" data-set="defaultId">${ins.map(x=>`<option value="${esc(x.id)}" ${x.id===sel.id?'selected':''}>${esc((LN[x.loader]||x.loader)+' '+x.mc)}</option>`).join('')}</select><button class="btn big" data-act="play" data-id="${esc(sel.id)}" ${st.launching||st.running?'disabled':''}>${st.running?t('running'):st.launching?t('preparing'):'▶ '+t('play')}</button><div class="bar ${st.launching?'':'off'}"><i id="lpb" style="width:${launchPct()}%"></i></div>`:`<button class="btn big" data-act="nav" data-p="versions">＋ Browse versions</button>`}</div>
  <div class="card home-stats"><p class="eyebrow">YOUR SETUP</p><div class="stat-line"><span>Installed versions</span><b>${ins.length}</b></div><div class="stat-line"><span>Memory allocated</span><b>${ram} GB</b></div><div class="stat-line"><span>Account</span><b>${esc(c.player||'Not set')}</b></div><div class="stat-line"><span>Game folder</span><b class="path-stat" title="${esc(c.mcDir)}">${esc((c.mcDir||'').split(/[\\/]/).pop()||'.minecraft')}</b></div></div></div>
  <div class="home-section-head"><div><p class="eyebrow">SHORTCUTS</p><h2>Everything you need</h2></div></div><div class="shortcut-grid">${shortcut.map(([k,i,n])=>`<button class="shortcut" data-act="nav" data-p="${k}"><span>${i}</span><b>${n}</b><small>Open ${n.toLowerCase()}</small></button>`).join('')}</div>
  <div class="home-footer"><span>✦ Built for your Minecraft adventures</span><button class="text-btn" data-act="nav" data-p="updates">Check launcher updates →</button></div>`;
}

function pAccounts() {
  const c = st.cfg;
  return `<div class="page-head"><div><p class="eyebrow">PROFILE</p><h1>${t('accounts')}</h1></div></div>
<div class="card account-card"><p class="mu">${t('accountHint')}</p>
<div class="account-choice">
<button class="btn ${c.accountType === 'microsoft' ? '' : 'ghost'}" data-act="accountType" data-v="microsoft">${t('microsoft')}</button>
<button class="btn ${c.accountType !== 'microsoft' ? '' : 'ghost'}" data-act="accountType" data-v="cracked">${t('cracked')}</button>
</div>
${c.accountType === 'microsoft'
 ? `<p class="mu">${t('microsoftSetup')}</p><button class="btn" disabled title="${t('microsoftSetup')}">${t('microsoft')}</button>`
 : `<label>${t('player')}</label><input id="accountName" class="in" dir="ltr" value="${esc(c.player || '')}" placeholder="Steve" maxlength="16" autocomplete="off"><p class="mu sm">1–16 characters: A–Z, a–z, 0–9, and underscore (_).</p><button class="btn" data-act="saveAccount">${t('saveAccount')}</button>`}
</div>`;
}

function pMods() {
  const active=st.profiles.find(p=>p.id===st.activeProfile), kinds=[['mods','Mods'],['modpacks','Modpacks'],['resourcepacks','Resource Packs'],['shaderpacks','Shader Packs'],['worlds','Worlds']];
  const title=kinds.find(x=>x[0]===st.modKind)?.[1]||'Mods';
  return `<div class="page-head"><div><p class="eyebrow">CONTENT LIBRARY</p><h1>Content</h1><p class="mu">Manage mods, modpacks, shaders and resource packs in one place.</p></div></div>
  <div class="seg content-tabs">${kinds.map(([k,n])=>`<button class="${st.modKind===k?'on':''}" data-act="contentKind" data-v="${k}">${n}</button>`).join('')}</div>
  <div class="card"><div class="row"><select class="in grow" id="profileSelect">${st.profiles.map(p=>`<option value="${esc(p.id)}" ${p.id===st.activeProfile?'selected':''}>${esc(p.name)} · ${esc(p.mc)} · ${esc(p.loader)}</option>`).join('')}</select><button class="btn" data-act="newProfile">＋ Create Modpack</button></div>
  ${active?`<p class="mu sm">Active profile · ${esc(active.mc)} · ${esc(active.loader)}</p>`:`<p class="mu">Create a modpack profile to keep each setup's content separate. You can also import files from your PC.</p>`}</div>
  ${st.modKind==='modpacks'?`<div class="card"><h3>Your modpacks</h3>${st.profiles.map(p=>`<div class="item"><div><b>${esc(p.name)}</b><div class="mu sm">Minecraft ${esc(p.mc)} · ${esc(p.loader)}</div></div><button class="btn sm ghost" data-act="selectProfile" data-id="${esc(p.id)}">Open</button></div>`).join('')||'<p class="mu">No modpacks yet. Create your first profile above.</p>'}</div>`:active?`<div class="row content-actions"><button class="btn sm ghost" data-act="importContent">＋ Import from PC</button><button class="btn sm ghost" data-act="refreshContent">Refresh</button><button class="btn sm ghost" data-act="deleteProfile">Delete Modpack</button></div>
  <div class="card"><h3>Discover ${title}</h3>${['mods','resourcepacks','shaderpacks'].includes(st.modKind)?`<div class="row"><input id="modSearch" class="in grow" placeholder="Search Modrinth..." value="${esc(st.modQuery)}"><button class="btn" data-act="searchMods">Search</button></div><div id="modResults">${st.modResults.map(x=>`<div class="item"><div class="mod-project">${x.icon?`<img src="${esc(x.icon)}" alt="">`:''}<div><b>${esc(x.title)}</b><div class="mu sm">${esc(x.description||'')} · ${Number(x.downloads||0).toLocaleString()} downloads</div></div></div><button class="btn sm" data-act="installMod" data-id="${esc(x.projectId)}">Install</button></div>`).join('')||'<p class="mu sm">Search Modrinth for compatible content.</p>'}</div>`:`<p class="mu sm">Import your saved worlds from your computer. World archives are stored in this profile's saves folder.</p>`}</div>
  <div class="card"><h3>Installed ${title}</h3><div id="profileFiles">${st.modFiles.map(f=>`<div class="item"><div><b>${esc(f.name)}</b><div class="mu sm">${f.enabled?'Enabled':'Disabled'}</div></div><div class="row">${['mods','resourcepacks','shaderpacks'].includes(st.modKind)?`<button class="btn sm ghost" data-act="toggleContent" data-name="${esc(f.name)}">${f.enabled?'Disable':'Enable'}</button>`:''}<button class="btn sm ghost" data-act="removeContent" data-name="${esc(f.name)}">Remove</button></div></div>`).join('')||'<p class="mu sm">Nothing installed here yet.</p>'}</div></div>`:'<div class="card"><p class="mu">Create a modpack first to manage its content.</p></div>'}`;
}
function pScreenshots() {
  return `<div class="page-head"><div><p class="eyebrow">YOUR GAME</p><h1>Screenshots</h1><p class="mu">Your Minecraft captures, right inside Orvane.</p></div><button class="btn ghost" data-act="refreshScreenshots">↻ Refresh</button></div><div class="screenshot-grid">${screenshotItems.map(x=>`<button class="screenshot-tile" data-act="openScreenshot" data-name="${esc(x.name)}"><img src="${x.data}" alt="${esc(x.name)}"><span>${esc(x.name)}</span></button>`).join('')||'<div class="card empty-state"><h3>No screenshots yet</h3><p class="mu">Take a screenshot in Minecraft and it will appear here.</p><button class="btn ghost" data-act="openScreenshots">Open screenshots folder</button></div>'}</div>`;
}

function pUpdates() {
  const u=st.updateInfo;
  return `<div class="page-head"><div><p class="eyebrow">ORVANE SYSTEM</p><h1>Launcher Updates</h1><p class="mu">Check for new Orvane releases and review the current version.</p></div><span class="status-pill">v${esc(st.sys.version || '3.0.0')}</span></div><div class="card update-card"><div class="update-icon">⟳</div><div class="update-copy"><h2>${st.updateChecking?'Checking for updates…':u?.newer?'A new version is available':u?.found===false?'Release information unavailable':u?'You are up to date':'Keep Orvane up to date'}</h2><p class="mu">${u?.latest?`Installed v${esc(u.current)} · Latest v${esc(u.latest)}`:u?.message?esc(u.message):'Check GitHub for the latest stable release.'}</p><div class="update-progress"><i class="${st.updateChecking?'indeterminate':''}"></i></div><div class="row update-actions"><button class="btn" data-act="checkUpdate" ${st.updateChecking?'disabled':''}>${st.updateChecking?'Checking…':'Check for updates'}</button>${u?.newer?`<button class="btn ghost" data-act="open" data-url="${esc(u.url)}">Download v${esc(u.latest)}</button>`:u?.found===false?`<button class="btn ghost" data-act="open" data-url="${esc(u.url)}">Open GitHub Releases</button>`:''}</div><p class="mu sm">Orvane currently directs you to the official GitHub release to download updates. Silent in-app installation is not enabled yet.</p></div></div>`;
}

function pDownloads() {
  const es = Object.entries(st.dl);
  return `<h1>${t('downloads')}</h1>` + (es.length ? es.map(([k, e]) => {
    const p = e.total ? Math.min(100, Math.round(e.got / e.total * 100)) : 0, mb = e.total && !k.includes(':game') ? ` · ${(e.got / 1048576).toFixed(1)}/${(e.total / 1048576).toFixed(1)} MB` : '';
    return `<div class="card"><b dir="ltr">${esc(e.label || k)}</b> <span class="mu sm">${p}%${mb}</span><div class="bar"><i style="width:${p}%"></i></div></div>`;
  }).join('') : `<p class="mu">${t('noDl')}</p><button class="btn" data-act="nav" data-p="versions">${t('browse')}</button>`);
}
function lchips() { const n = {}; st.logs.forEach(l => n[l.level] = (n[l.level] || 0) + 1); return LV.map(l => `<button class="chip lv-${l} ${st.lv[l] ? 'on' : ''}" data-act="lv" data-v="${l}">${l} ${n[l] || 0}</button>`).join(''); }
function logHTML() {
  const q = st.lq.toLowerCase();
  return st.logs.filter(l => st.lv[l.level] && (!q || (l.msg + l.src).toLowerCase().includes(q))).slice(-500)
    .map(l => `<div class="ln lv-${l.level}"><span class="mu">${new Date(l.t).toLocaleTimeString('en-GB')}</span><b>${l.level.toUpperCase()}</b><span class="mu">${esc(l.src)}</span> ${esc(l.msg)}</div>`).join('') || `<p class="mu">${t('none')}</p>`;
}
function renderLogs() {
  const l = $('#loglist'); if (!l) return;
  const nb = l.scrollTop + l.clientHeight >= l.scrollHeight - 40;
  $('#lchips').innerHTML = lchips(); l.innerHTML = logHTML(); if (nb) l.scrollTop = l.scrollHeight;
}
const pLogs = () => `<h1>${t('logs')}</h1><div class="row"><input id="lq" class="in grow" placeholder="${t('search')}" value="${esc(st.lq)}"><button class="btn sm ghost" data-act="lcopy">${t('copy')}</button><button class="btn sm ghost" data-act="lexp">${t('export')}</button><button class="btn sm ghost" data-act="lclr">${t('clear')}</button></div><div class="chips" id="lchips">${lchips()}</div><div id="loglist" class="logs">${logHTML()}</div>`;
function pSettings() {
  const c = st.cfg, max = Math.max(2048, Math.floor((st.sys.ram - 1024) / 512) * 512);
  const sel = (k, o) => `<select class="in" data-set="${k}">${o.map(([v, n]) => `<option value="${v}" ${c[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  return `<h1>${t('settings')}</h1>
<div class="card"><h3>${t('appearance')}</h3><label>${t('theme')}</label>${sel('theme', [['dark', t('dark')], ['light', t('light')], ['system', t('system')]])}<label>${t('language')}</label>${sel('lang', [['fa', 'فارسی'], ['en', 'English']])}</div>
<div class="card"><h3>Minecraft</h3><label>${t('mcFolder')}</label><div class="row"><input class="in grow" dir="ltr" readonly value="${esc(c.mcDir)}"><button class="btn sm ghost" data-act="pickdir">${t('change')}</button></div>
<label>${t('ram')}: <b id="ramv">${(c.ram / 1024).toFixed(1)} GB</b></label><input type="range" id="ram" min="1024" max="${max}" step="512" value="${Math.min(c.ram, max)}">
<label>${t('java')}</label><div class="row"><input class="in grow" dir="ltr" readonly value="${esc(c.javaPath || t('auto'))}"><button class="btn sm ghost" data-act="pickjava">${t('change')}</button><button class="btn sm ghost" data-act="javaauto">${t('auto')}</button></div>
<label>${t('jvm')}</label><input class="in" dir="ltr" data-set="jvmArgs" value="${esc(c.jvmArgs)}" placeholder="-XX:+UseG1GC">
<label class="chk"><input type="checkbox" data-set="keepOpen" ${c.keepOpen ? 'checked' : ''}> ${t('keepOpen')}</label></div>
<div class="card"><h3>${t('about')}</h3><p class="mu">Orvane v${esc(st.sys.version)}</p><button class="btn sm ghost" data-act="nav" data-p="updates">${t('checkUpd')}</button><p class="mu sm">${t('disclaimer')}</p></div>`;
}


function showProfileDialog() {
  const host=$('#dialogRoot'); if(!host) return;
  host.innerHTML=`<div class="modal-backdrop"><div class="modal" id="profileForm"><div class="modal-head"><div><p class="eyebrow">CONTENT LIBRARY</p><h2>Create a modpack</h2></div><button class="icon-btn" type="button" data-act="closeDialog">×</button></div><label>Modpack name</label><input id="profileName" class="in" maxlength="40" placeholder="My Survival Pack" required><label>Minecraft version</label><input id="profileMc" class="in" value="1.20.1" placeholder="1.20.1" required><label>Mod loader</label><select id="profileLoader" class="in"><option value="fabric">Fabric</option><option value="forge">Forge</option><option value="vanilla">Vanilla</option><option value="quilt">Quilt (profile only)</option><option value="neoforge">NeoForge (profile only)</option></select><p class="mu sm">A profile creates separate folders for mods, resource packs, shaders and worlds.</p><div class="row modal-actions"><button class="btn ghost" type="button" data-act="closeDialog">Cancel</button><button class="btn" type="button" data-act="createProfile">Create Modpack</button></div></div></div>`;
  $('#profileName').focus();
}

/* ---------- actions ---------- */
async function install(loader, mc) {
  const id = `${loader}-${mc}`; st.busy[id] = 1; $('#vlist').innerHTML = vList();
  try { await api('install', { loader, mc }); st.cfg = await api('cfg:get'); } catch (e) { toast(e.message); }
  delete st.busy[id]; if (st.page === 'versions') { const v = $('#vlist'); if (v) v.innerHTML = vList(); }
}
async function play(id) {
  st.launching = true; st.dl[id + ':game'] = { label: id, got: 0, total: 1 }; render();
  try { await api('launch', id); } catch (e) { toast(e.message); }
  st.launching = false; render();
}
document.addEventListener('click', async e => {
  if (e.target.classList?.contains('modal-backdrop')) { $('#dialogRoot').innerHTML=''; return; }
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, d = b.dataset;
  try {
    if (a === 'go') enter();
    else if (a === 'open') api('open', d.url);
    else if (a === 'nav') { st.page = d.p; const contentPages=['content']; if(contentPages.includes(d.p)){ st.modKind='mods'; st.profiles=await api('profiles:list'); if(!st.activeProfile&&st.profiles[0])st.activeProfile=st.profiles[0].id; if(st.activeProfile)st.modFiles=await api('profiles:files',{id:st.activeProfile,kind:st.modKind}); } if(d.p==='screenshots') screenshotItems=await api('screenshots:list'); render(); }
    else if (a === 'tab') { st.tab = d.v; render(); }
    else if (a === 'loader') { st.loader = d.v; render(); }
    else if (a === 'inst') install(d.l, d.v);
    else if (a === 'def') { st.cfg = await api('cfg:set', { defaultId: d.id }); $('#vlist').innerHTML = vList(); }
    else if (a === 'rm') { st.cfg = await api('uninstall', d.id); render(); }
    else if (a === 'play') play(d.id);
    else if (a === 'accountType') { st.cfg = await api('cfg:set', { accountType: d.v }); render(); }
    else if (a === 'saveAccount') {
      const input = $('#accountName'), name = (input?.value || '').trim();
      if (!/^[A-Za-z0-9_]{1,16}$/.test(name)) { toast('Use 1–16 letters, numbers, or underscores only.'); return; }
      st.cfg = await api('cfg:set', { player: name, accountType: 'cracked' }); toast('Account saved.'); render();
    }
    else if (a === 'newProfile') { showProfileDialog(); }
    else if (a === 'createProfile') {
      const name=$('#profileName')?.value.trim(), mc=$('#profileMc')?.value.trim(), loader=$('#profileLoader')?.value||'fabric';
      const p=await api('profiles:create',{name,mc,loader}); st.profiles=await api('profiles:list'); st.activeProfile=p.id; st.modKind='mods'; st.modFiles=await api('profiles:files',{id:p.id,kind:st.modKind}); $('#dialogRoot').innerHTML=''; render(); toast('Modpack created.');
    }
    else if (a === 'closeDialog') { $('#dialogRoot').innerHTML=''; }
    else if (a === 'selectProfile') { st.activeProfile=d.id; st.modKind='mods'; st.modFiles=await api('profiles:files',{id:d.id,kind:st.modKind}); render(); }
    else if (a === 'contentKind') { st.modKind=d.v; st.modType=({mods:'mod',resourcepacks:'resourcepack',shaderpacks:'shader'})[d.v]||'mod'; if(st.activeProfile) st.modFiles=await api('profiles:files',{id:st.activeProfile,kind:st.modKind}); st.modResults=[]; render(); }
    else if (a === 'searchMods') { st.modQuery=$('#modSearch')?.value||''; st.modResults=await api('modrinth:search',{query:st.modQuery,type:st.modType,mc:st.profiles.find(p=>p.id===st.activeProfile)?.mc,loader:st.profiles.find(p=>p.id===st.activeProfile)?.loader}); render(); }
    else if (a === 'modType') { st.modType=d.v; st.modResults=[]; render(); }
    else if (a === 'installMod') { const p=st.profiles.find(p=>p.id===st.activeProfile); await api('modrinth:install',{id:st.activeProfile,projectId:d.id,type:st.modType}); toast('Downloaded successfully.'); st.modFiles=await api('profiles:files',{id:st.activeProfile,kind:st.modKind}); render(); }
    else if (a === 'importContent') { await api('content:import',{id:st.activeProfile,kind:st.modKind}); st.modFiles=await api('profiles:files',{id:st.activeProfile,kind:st.modKind}); render(); }
    else if (a === 'refreshContent') { st.modFiles=await api('profiles:files',{id:st.activeProfile,kind:st.modKind}); render(); }
    else if (a === 'toggleContent') { await api('content:toggle',{id:st.activeProfile,kind:st.modKind,name:d.name}); st.modFiles=await api('profiles:files',{id:st.activeProfile,kind:st.modKind}); render(); }
    else if (a === 'removeContent') { await api('content:delete',{id:st.activeProfile,kind:st.modKind,name:d.name}); st.modFiles=await api('profiles:files',{id:st.activeProfile,kind:st.modKind}); render(); }
    else if (a === 'deleteProfile') { if(confirm('Delete this modpack and all its files?')){await api('profiles:delete',st.activeProfile);st.profiles=await api('profiles:list');st.activeProfile=st.profiles[0]?.id||'';st.modFiles=st.activeProfile?await api('profiles:files',{id:st.activeProfile,kind:st.modKind}):[];render();} }
    else if (a === 'lv') { st.lv[d.v] = st.lv[d.v] ? 0 : 1; renderLogs(); }
    else if (a === 'lcopy') { await navigator.clipboard.writeText(st.logs.map(fmt).join('\n')); toast(t('copied')); }
    else if (a === 'lexp') api('logs:export');
    else if (a === 'lclr') { await api('logs:clear'); st.logs = []; renderLogs(); }
    else if (a === 'pickdir') { const p = await api('pickDir'); if (p) { st.cfg = await api('cfg:set', { mcDir: p, installed: [], defaultId: '' }); toast(t('dirNote')); render(); } }
    else if (a === 'pickjava') { const p = await api('pickJava'); if (p) { st.cfg = await api('cfg:set', { javaPath: p }); render(); } }
    else if (a === 'javaauto') { st.cfg = await api('cfg:set', { javaPath: '' }); render(); }
    else if (a === 'chkupd' || a === 'checkUpdate') { st.page='updates'; st.updateChecking=true; render(); try { st.updateInfo=await api('update'); } finally { st.updateChecking=false; render(); } if(st.updateInfo?.newer) toast(`${t('updAvail')}: v${st.updateInfo.latest}`); else if(st.updateInfo?.found===false) toast(st.updateInfo.message); else toast(t('upToDate')); }
    else if (a === 'openScreenshots') { await api('openFolder','screenshots'); }
    else if (a === 'refreshScreenshots') { screenshotItems=await api('screenshots:list'); render(); }
    else if (a === 'openScreenshot') { await api('openScreenshot',d.name); }
  } catch (err) { toast(err.message); }
});
document.addEventListener('change', async e => {
  const el = e.target;
  try {
    if (el.id === 'profileSelect') { st.activeProfile=el.value; st.modFiles=st.activeProfile?await api('profiles:files',{id:st.activeProfile,kind:st.modKind}):[]; st.modResults=[]; render(); return; }
    if (el.id === 'ram') { st.cfg = await api('cfg:set', { ram: +el.value }); return; }
    const k = el.dataset.set; if (!k) return;
    st.cfg = await api('cfg:set', { [k]: el.type === 'checkbox' ? el.checked : el.value });
    if (k === 'theme' || k === 'lang') { applyTheme(); render(); } else if (k === 'defaultId') render();
  } catch (err) { toast(err.message); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'ram') $('#ramv').textContent = (el.value / 1024).toFixed(1) + ' GB';
  else if (el.id === 'vq') { st.q = el.value; $('#vlist').innerHTML = vList(); }
  else if (el.id === 'lq') { st.lq = el.value; renderLogs(); }
});
window.orvane.on('log', l => { st.logs.push(l); if (st.logs.length > 5000) st.logs.shift(); if (st.page === 'logs') renderLogs(); });
window.orvane.on('status', s => { st.running = s.running; if (!s.running) st.launching = false; render(); });
window.orvane.on('progress', p => {
  const e = st.dl[p.id] = st.dl[p.id] || {};
  if (p.type !== undefined) { e.label = `${p.id.replace(':game', '')} · ${p.type}`; e.got = p.task; e.total = p.total; }
  else { e.label = p.id; e.got = p.got; e.total = p.total; }
  if (st.page === 'downloads') render();
  else { const b = $('#lpb'); if (b) b.style.width = launchPct() + '%'; }
});
boot().catch(e => { document.body.textContent = e.message; });
