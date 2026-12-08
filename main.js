const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const { Client, Authenticator } = require('minecraft-launcher-core');

const REPO = 'UnknownHiddenShadow/OrvaneLauncher';
const UA = { 'User-Agent': 'Orvane-Launcher' };
const DEF = { lang: 'fa', theme: 'dark', mcDir: '', ram: 2048, javaPath: '', jvmArgs: '', player: '', accountType: 'cracked', installed: [], defaultId: '', keepOpen: true };
let win, cfgPath, cfg, running = null, vcache = null;
const logs = [];

const send = (c, d) => { if (win && !win.isDestroyed()) win.webContents.send(c, d); };
function log(level, src, msg) {
  const e = { t: Date.now(), level, src, msg: String(msg) };
  logs.push(e); if (logs.length > 5000) logs.shift(); send('log', e);
}
function load() {
  cfgPath = path.join(app.getPath('userData'), 'config.json');
  try { cfg = { ...DEF, ...JSON.parse(fs.readFileSync(cfgPath, 'utf8')) }; } catch { cfg = { ...DEF }; }
  if (!cfg.mcDir) cfg.mcDir = path.join(app.getPath('appData'), '.minecraft');
}
function save() {
  try { fs.mkdirSync(path.dirname(cfgPath), { recursive: true }); fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2)); }
  catch (e) { log('error', 'Launcher', 'Config save failed: ' + e.message); }
}
async function jget(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(url + ' -> HTTP ' + r.status);
  return r.json();
}
async function download(url, dest, id) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const total = +r.headers.get('content-length') || 0; let got = 0;
  const ws = fs.createWriteStream(dest), rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; ws.write(value); got += value.length; send('progress', { id, got, total }); }
  await new Promise((res, rej) => { ws.on('error', rej); ws.end(res); });
  send('progress', { id, got: total || got, total: total || got });
}

/* ---------- versions ---------- */
async function listVersions() {
  if (vcache) return vcache;
  const man = await jget('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json');
  const rel = man.versions.filter(v => v.type === 'release'); // no snapshot / beta / alpha
  const ids = new Set(rel.map(v => v.id));
  const out = { latest: man.latest.release, vanilla: rel.map(v => ({ id: v.id, url: v.url })), fabric: [], forge: {} };
  try { out.fabric = (await jget('https://meta.fabricmc.net/v2/versions/game')).map(x => x.version).filter(v => ids.has(v)); }
  catch (e) { log('warn', 'Versions', 'Fabric list: ' + e.message); }
  try {
    const p = await jget('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json');
    for (const [k, v] of Object.entries(p.promos)) {
      const i = k.lastIndexOf('-'), mc = k.slice(0, i), kind = k.slice(i + 1);
      if (!ids.has(mc)) continue;
      if (kind === 'recommended' || !out.forge[mc]) out.forge[mc] = v;
    }
  } catch (e) { log('warn', 'Versions', 'Forge list: ' + e.message); }
  log('info', 'Launcher', `Version manifest: ${rel.length} releases (latest ${out.latest})`);
  return (vcache = out);
}
async function install({ loader, mc }) {
  const V = await listVersions();
  const v = V.vanilla.find(x => x.id === mc);
  if (!v) throw new Error('Unknown version ' + mc);
  const vj = await jget(v.url);
  const rec = { id: `${loader}-${mc}`, loader, mc, javaMajor: (vj.javaVersion && vj.javaVersion.majorVersion) || 8 };
  if (loader === 'fabric') {
    const lv = await jget('https://meta.fabricmc.net/v2/versions/loader');
    const l = (lv.find(x => x.stable) || lv[0]).version, cid = `fabric-loader-${l}-${mc}`;
    const prof = await jget(`https://meta.fabricmc.net/v2/versions/loader/${mc}/${l}/profile/json`);
    const d = path.join(cfg.mcDir, 'versions', cid);
    fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, cid + '.json'), JSON.stringify(prof));
    rec.custom = cid; rec.loaderVersion = l;
  } else if (loader === 'forge') {
    const fv = V.forge[mc]; if (!fv) throw new Error('No Forge build for ' + mc);
    const dest = path.join(app.getPath('userData'), 'installers', `forge-${mc}-${fv}-installer.jar`);
    const base = 'https://maven.minecraftforge.net/net/minecraftforge/forge/';
    try { await download(`${base}${mc}-${fv}/forge-${mc}-${fv}-installer.jar`, dest, rec.id); }
    catch { await download(`${base}${mc}-${fv}-${mc}/forge-${mc}-${fv}-${mc}-installer.jar`, dest, rec.id); } // old naming
    rec.installer = dest; rec.loaderVersion = fv;
  } else if (loader !== 'vanilla') throw new Error('Unsupported loader');
  cfg.installed = cfg.installed.filter(x => x.id !== rec.id).concat(rec);
  if (!cfg.defaultId) cfg.defaultId = rec.id;
  save(); log('info', 'Launcher', 'Installed ' + rec.id);
  return rec;
}

/* ---------- java ---------- */
function javaMajorOf(p) {
  try {
    const o = cp.spawnSync(p, ['-version'], { encoding: 'utf8', timeout: 8000, windowsHide: true });
    if (o.error || o.status !== 0) return 0;
    const text = (o.stderr || '') + '\n' + (o.stdout || '');
    const m = text.match(/(?:openjdk|java) version\s+"?(\d+)(?:\.(\d+))?/i)
      || text.match(/version\s+"?(\d+)(?:\.(\d+))?/i);
    return !m ? 0 : (+m[1] === 1 ? +m[2] : +m[1]);
  } catch { return 0; }
}
function findJavas() {
  const exe = process.platform === 'win32' ? 'java.exe' : 'java', found = new Set();
  const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')].filter(Boolean);
  for (const r of roots) for (const s of ['Java', 'Eclipse Adoptium', 'Microsoft', 'Zulu', 'BellSoft', 'Amazon Corretto', 'AdoptOpenJDK', 'Semeru']) {
    let es; try { es = fs.readdirSync(path.join(r, s)); } catch { continue; }
    for (const e of es) { const j = path.join(r, s, e, 'bin', exe); if (fs.existsSync(j)) found.add(j); }
  }
  if (process.env.JAVA_HOME) { const j = path.join(process.env.JAVA_HOME, 'bin', exe); if (fs.existsSync(j)) found.add(j); }
  // Resolve PATH Java once; do not treat a failed lookup as a usable runtime.
  const pathJava = process.platform === 'win32' ? 'java.exe' : 'java';
  const where = cp.spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', [pathJava], { encoding: 'utf8', timeout: 5000, windowsHide: true });
  if (!where.error && where.status === 0) for (const line of where.stdout.split(/\r?\n/).filter(Boolean)) found.add(line.trim());
  return [...found];
}
function pickJava(need) {
  const candidates = findJavas().map(p => ({ p, m: javaMajorOf(p) })).filter(x => x.m > 0);
  if (cfg.javaPath) {
    const configured = path.resolve(cfg.javaPath);
    const match = candidates.find(x => path.resolve(x.p).toLowerCase() === configured.toLowerCase());
    const major = match ? match.m : (fs.existsSync(configured) ? javaMajorOf(configured) : 0);
    if (!major) throw new Error(`The selected Java executable could not be run: ${configured}. Choose a valid java.exe in Settings.`);
    if (major < need) throw new Error(`This Minecraft version needs Java ${need} or newer, but the selected Java is ${major}.`);
    return configured;
  }
  const compatible = candidates.filter(x => x.m >= need).sort((a, b) => a.m - b.m);
  if (!compatible.length) throw new Error(`Java ${need} or newer was not found. Install a compatible Java runtime (for Minecraft 1.20.1, use Java 17), then choose its java.exe in Settings.`);
  return compatible[0].p;
}

/* ---------- launch ---------- */
async function launch(id) {
  if (cfg.accountType === 'microsoft') throw new Error('Microsoft sign-in is not configured yet. Select a Cracked / Offline account, or configure Microsoft OAuth before using this account.');
  if (running) throw new Error('The game is already running');
  const rec = cfg.installed.find(x => x.id === id);
  if (!rec) throw new Error('Version is not installed');
  const name = (cfg.player || '').trim();
  if (!/^[A-Za-z0-9_]{1,16}$/.test(name)) throw new Error('Minecraft username must be 1-16 characters: letters, numbers, or underscore only.');
  const java = pickJava(rec.javaMajor); log('info', 'Launcher', `Java: ${java}`);
  const l = new Client(); running = l;
  l.on('debug', m => log('debug', 'Launcher', m));
  l.on('data', m => log('info', 'Minecraft', String(m).trimEnd()));
  l.on('progress', p => send('progress', { id: id + ':game', type: p.type, task: p.task, total: p.total }));
  l.on('close', c => {
    running = null; send('status', { running: false, code: c });
    log(c ? 'warn' : 'info', 'Launcher', 'Game closed (' + c + ')');
    if (win && !win.isDestroyed() && !cfg.keepOpen) win.show();
  });
  const opts = {
    authorization: await Authenticator.getAuth(name), root: cfg.mcDir, javaPath: java,
    version: { number: rec.mc, type: 'release' },
    memory: { max: cfg.ram + 'M', min: Math.min(512, cfg.ram) + 'M' },
    customArgs: (cfg.jvmArgs || '').split(/\s+/).filter(Boolean), overrides: { detached: false }
  };
  if (rec.custom) { opts.version.custom = rec.custom; opts.overrides.minecraftJar = path.join(cfg.mcDir, 'versions', rec.mc, rec.mc + '.jar'); }
  if (rec.installer) opts.forge = rec.installer;
  const proc = await l.launch(opts);
  if (!proc) { running = null; throw new Error('Game failed to start. See Logs.'); }
  send('status', { running: true });
  if (!cfg.keepOpen && win) win.hide();
}


/* ---------- Modrinth + isolated content profiles ---------- */
const profilesRoot = () => path.join(app.getPath('userData'), 'profiles');
const safeId = s => String(s || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'modpack';
function profileDir(id) { const p = path.resolve(profilesRoot(), String(id)); if (!p.startsWith(path.resolve(profilesRoot()) + path.sep)) throw new Error('Invalid modpack id'); return p; }
function profileMeta(id) { return path.join(profileDir(id), 'orvane-profile.json'); }
function readProfile(id) { const f = profileMeta(id); if (!fs.existsSync(f)) throw new Error('Modpack not found'); return JSON.parse(fs.readFileSync(f, 'utf8')); }
function ensureProfileFolders(id) { const d = profileDir(id); for (const x of ['mods','resourcepacks','shaderpacks','saves','config']) fs.mkdirSync(path.join(d,x), {recursive:true}); return d; }
function listProfiles() {
  fs.mkdirSync(profilesRoot(), {recursive:true});
  return fs.readdirSync(profilesRoot(), {withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>{try{return readProfile(x.name)}catch{return null}}).filter(Boolean);
}
function createProfile({name, mc, loader}) {
  name=String(name||'').trim(); mc=String(mc||'').trim(); loader=String(loader||'vanilla');
  if (!name || name.length>40) throw new Error('Enter a modpack name (1–40 characters).');
  if (!/^\d+\.\d+(?:\.\d+)?$/.test(mc)) throw new Error('Choose a valid Minecraft version.');
  if (!['fabric','forge','vanilla','quilt','neoforge'].includes(loader)) throw new Error('Unsupported mod loader.');
  const id=safeId(name)+'-'+Date.now().toString(36), d=ensureProfileFolders(id);
  const p={id,name,mc,loader,createdAt:Date.now(),mods:[],resourcePacks:[],shaderPacks:[]};
  fs.writeFileSync(profileMeta(id),JSON.stringify(p,null,2)); return p;
}
function updateProfile(id, patch) { const p=readProfile(id); Object.assign(p,patch); fs.writeFileSync(profileMeta(id),JSON.stringify(p,null,2)); return p; }
function listProfileFiles({id, kind}) {
  const folder={mods:'mods',resourcepacks:'resourcepacks',shaderpacks:'shaderpacks',worlds:'saves'}[kind];
  if(!folder) throw new Error('Invalid content category');
  const dir=path.join(ensureProfileFolders(id),folder);
  return fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isFile()||x.isDirectory()).map(x=>({name:x.name, enabled:!x.name.endsWith('.disabled'), directory:x.isDirectory()}));
}
async function searchModrinth({query='', type='mod', mc='', loader='', limit=20}) {
  if(!['mod','modpack','resourcepack','shader'].includes(type)) throw new Error('Invalid Modrinth project type');
  const facets=[['project_type:'+type]];
  if(mc) facets.push(['versions:'+mc]);
  if(loader && loader!=='vanilla' && type==='mod') facets.push(['categories:'+loader]);
  const u=new URL('https://api.modrinth.com/v2/search'); u.searchParams.set('query',String(query).slice(0,100)); u.searchParams.set('limit',String(Math.min(50,Math.max(1,+limit||20)))); u.searchParams.set('facets',JSON.stringify(facets));
  const data=await jget(u.toString());
  return (data.hits||[]).map(x=>({projectId:x.project_id,slug:x.slug,title:x.title,description:x.description,downloads:x.downloads,icon:x.icon_url,author:x.author,version:x.latest_version,clientSide:x.client_side,serverSide:x.server_side}));
}
async function installModrinthProject({id, projectId, type='mod'}) {
  const p=readProfile(id), d=ensureProfileFolders(id);
  const project=await jget(`https://api.modrinth.com/v2/project/${encodeURIComponent(projectId)}`);
  const versions=await jget(`https://api.modrinth.com/v2/project/${encodeURIComponent(projectId)}/version`);
  const compatible=versions.filter(v=>v.game_versions?.includes(p.mc) && (type!=='mod' || v.loaders?.includes(p.loader)));
  const v=compatible[0]; if(!v) throw new Error(`No ${type} version matches Minecraft ${p.mc} and ${p.loader}.`);
  const file=v.files?.find(f=>f.primary)||v.files?.[0]; if(!file?.url) throw new Error('Modrinth did not provide a downloadable file.');
  const folder=type==='mod'?'mods':type==='resourcepack'?'resourcepacks':type==='shader'?'shaderpacks':null;
  if(!folder) throw new Error('Modpack downloads are not installed as a single file here; use the modpack import/export workflow.');
  const filename=path.basename(new URL(file.url).pathname);
  if(!filename || filename.includes('..')) throw new Error('Invalid download filename.');
  const dest=path.join(d,folder,filename);
  await download(file.url,dest,`modrinth-${project.slug}`);
  return {name:project.title,file:filename,version:v.version_number};
}
async function importContent({id,kind}) {
  const folder={mods:'mods',resourcepacks:'resourcepacks',shaderpacks:'shaderpacks',worlds:'saves'}[kind];
  if(!folder) throw new Error('Invalid import category');
  const filters=kind==='worlds'?[{name:'Minecraft world archive',extensions:['zip']}]:kind==='mods'?[{name:'Mod files',extensions:['jar']}]:[{name:'Content files',extensions:['zip','jar']}];
  const r=await dialog.showOpenDialog(win,{properties:['openFile','multiSelections'],filters});
  if(r.canceled) return [];
  const dest=path.join(ensureProfileFolders(id),folder); const copied=[];
  for(const src of r.filePaths){const name=path.basename(src); if(name.includes('..')) continue; const target=path.join(dest,name); fs.copyFileSync(src,target); copied.push(name);}
  return copied;
}
function toggleProfileFile({id,kind,name}) {
  const folder={mods:'mods',resourcepacks:'resourcepacks',shaderpacks:'shaderpacks'}[kind]; if(!folder) throw new Error('Invalid category');
  if(path.basename(name)!==name) throw new Error('Invalid filename');
  const dir=path.join(ensureProfileFolders(id),folder), from=path.join(dir,name);
  if(!fs.existsSync(from)) throw new Error('File not found');
  const to=name.endsWith('.disabled')?path.join(dir,name.slice(0,-9)):path.join(dir,name+'.disabled');
  fs.renameSync(from,to); return true;
}
function deleteProfileFile({id,kind,name}) {
  const folder={mods:'mods',resourcepacks:'resourcepacks',shaderpacks:'shaderpacks',worlds:'saves'}[kind]; if(!folder || path.basename(name)!==name) throw new Error('Invalid file');
  const target=path.join(ensureProfileFolders(id),folder,name); if(!fs.existsSync(target)) throw new Error('File not found');
  fs.rmSync(target,{recursive:true,force:true}); return true;
}
function exportProfile(id) {
  const p=readProfile(id), src=profileDir(id), out=path.join(app.getPath('downloads'),`${safeId(p.name)}-orvane-modpack.zip`);
  // Export profile metadata and contents; zip creation is performed by the platform's available archiver only if installed.
  throw new Error('Modpack ZIP export is not available yet. Your profile files are stored locally and can be copied from Orvane data.');
}

/* ---------- updates ---------- */
const num = v => String(v).split('.').map(n => parseInt(n) || 0);
function newer(a, b) { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
async function checkUpdate() {
  const cur = app.getVersion();
  const releasesUrl = `https://github.com/${REPO}/releases`;
  if (REPO.startsWith('YOUR_')) return { current: cur, latest: cur, newer: false, configured: false, url: releasesUrl };
  try {
    const r = await jget(`https://api.github.com/repos/${REPO}/releases/latest`);
    const v = String(r.tag_name || '').replace(/^v/i, '');
    if (!v) throw new Error('Latest release has no version tag.');
    log('info', 'Launcher', `Updates: current ${cur}, latest ${v}`);
    return { current: cur, latest: v, newer: newer(v, cur), url: r.html_url || releasesUrl, configured: true, found: true };
  } catch (e) {
    // GitHub returns 404 when a repository has no published releases (and also for private/missing repos).
    // Do not treat this as an application crash or a false "up to date" result.
    log('warn', 'Updates', `Release check unavailable: ${e.message}`);
    return { current: cur, latest: '', newer: false, configured: true, found: false, url: releasesUrl, message: 'No published GitHub release was found, or the repository is not publicly accessible.' };
  }
}


function listScreenshots() {
  const dir = path.join(cfg.mcDir, 'screenshots');
  if (!fs.existsSync(dir)) return [];
  const allowed = new Set(['.png', '.jpg', '.jpeg']);
  return fs.readdirSync(dir, { withFileTypes: true }).filter(x => x.isFile() && allowed.has(path.extname(x.name).toLowerCase()))
    .map(x => { const full = path.join(dir, x.name), ext = path.extname(x.name).toLowerCase();
      try { const stat = fs.statSync(full); if (stat.size > 2 * 1024 * 1024) return null;
        const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
        return { name: x.name, modified: stat.mtimeMs, data: `data:${mime};base64,${fs.readFileSync(full).toString('base64')}` };
      } catch { return null; }
    }).filter(Boolean).sort((a,b) => b.modified-a.modified).slice(0,24);
}

/* ---------- ipc ---------- */
const fmt = l => `[${new Date(l.t).toISOString()}] ${l.level.toUpperCase()} ${l.src}: ${l.msg}`;
const H = {
  'cfg:get': () => cfg,
  'cfg:set': (_, p) => { Object.assign(cfg, p); save(); return cfg; },
  'versions': () => listVersions(),
  'install': (_, a) => install(a),
  'uninstall': (_, id) => { cfg.installed = cfg.installed.filter(x => x.id !== id); if (cfg.defaultId === id) cfg.defaultId = (cfg.installed[0] || {}).id || ''; save(); return cfg; },
  'launch': (_, id) => launch(id),
  'pickDir': async () => { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? null : r.filePaths[0]; },
  'pickJava': async () => { const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'java', extensions: ['exe'] }] }); return r.canceled ? null : r.filePaths[0]; },
  'logs': () => logs,
  'logs:clear': () => { logs.length = 0; },
  'logs:export': async () => { const r = await dialog.showSaveDialog(win, { defaultPath: 'orvane-log.txt' }); if (!r.canceled) fs.writeFileSync(r.filePath, logs.map(fmt).join('\n')); },
  'update': () => checkUpdate(),
  'open': (_, u) => { if (/^https:\/\//.test(u)) shell.openExternal(u); },
  'screenshots:list': () => listScreenshots(),
  'openScreenshot': async (_, name) => { if (path.basename(name) !== name) throw new Error('Invalid screenshot name'); const target = path.join(cfg.mcDir, 'screenshots', name); if (!fs.existsSync(target)) throw new Error('Screenshot not found'); await shell.openPath(target); return true; },
  'openFolder': async (_, kind) => { const allowed={screenshots:path.join(cfg.mcDir,'screenshots')}; const target=allowed[kind]; if(!target) throw new Error('Invalid folder'); fs.mkdirSync(target,{recursive:true}); await shell.openPath(target); return true; },
  'sys': () => ({ ram: Math.floor(os.totalmem() / 1048576), version: app.getVersion() }),
  'profiles:list': () => listProfiles(),
  'profiles:create': (_, a) => createProfile(a),
  'profiles:rename': (_, a) => updateProfile(a.id,{name:String(a.name||'').trim().slice(0,40)}),
  'profiles:delete': (_, id) => { fs.rmSync(profileDir(id),{recursive:true,force:true}); return true; },
  'profiles:files': (_, a) => listProfileFiles(a),
  'modrinth:search': (_, a) => searchModrinth(a),
  'modrinth:install': (_, a) => installModrinthProject(a),
  'content:import': (_, a) => importContent(a),
  'content:toggle': (_, a) => toggleProfileFile(a),
  'content:delete': (_, a) => deleteProfileFile(a)
};
for (const [k, f] of Object.entries(H)) ipcMain.handle(k, async (e, ...a) => {
  try { return { ok: true, v: await f(e, ...a) }; }
  catch (err) { log('error', 'Launcher', err.message); return { ok: false, e: err.message }; }
});

app.whenReady().then(() => {
  load();
  win = new BrowserWindow({ width: 1040, height: 700, minWidth: 760, minHeight: 540, backgroundColor: '#0b1117', title: 'Orvane', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  log('info', 'Launcher', 'Orvane started');
});
app.on('window-all-closed', () => app.quit());
