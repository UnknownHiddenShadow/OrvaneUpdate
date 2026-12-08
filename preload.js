const { contextBridge, ipcRenderer } = require('electron');
const CH = ['cfg:get','cfg:set','versions','install','uninstall','launch','pickDir','pickJava','logs','logs:clear','logs:export','update','open','openFolder','sys','profiles:list','profiles:create','profiles:rename','profiles:delete','profiles:files','modrinth:search','modrinth:install','content:import','content:toggle','content:delete','screenshots:list','openScreenshot'];
const EV = ['log','progress','status'];
contextBridge.exposeInMainWorld('orvane', {
  invoke: (ch, ...a) => CH.includes(ch) ? ipcRenderer.invoke(ch, ...a) : Promise.reject(new Error('blocked')),
  on: (ev, cb) => { if (EV.includes(ev)) ipcRenderer.on(ev, (_, d) => cb(d)); }
});
