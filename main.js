const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const path = require('path');
let win, tray, open = false, scale = 1, top = true;
const W = 360, PANEL = 290, H = 330;

// Resize while keeping the bottom-right corner anchored and the window on screen.
function layout() {
  const b = win.getBounds();
  const w = Math.round(W * scale) + (open ? PANEL : 0);
  const h = Math.max(Math.round(H * scale), open ? H : 0);
  const wa = screen.getDisplayMatching(b).workArea;
  const x = Math.max(wa.x, Math.min(b.x + b.width - w, wa.x + wa.width - w));
  const y = Math.max(wa.y, Math.min(b.y + b.height - h, wa.y + wa.height - h));
  win.setBounds({ x, y, width: w, height: h });
}

function togglePanel() { open = !open; layout(); win.webContents.send('panel', open); }

function applyTop(v) {
  top = !!v;
  win.setAlwaysOnTop(top, top ? 'screen-saver' : 'normal');
  win.setVisibleOnAllWorkspaces(top, { visibleOnFullScreen: top });
  buildMenu();
  win.webContents.send('top', top);
}

function buildMenu() {
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Customize…', click: togglePanel },
    { label: 'Always on top', type: 'checkbox', checked: top, click: (i) => applyTop(i.checked) },
    { type: 'separator' },
    { label: 'Quit Chibi Doctor', role: 'quit' }
  ]));
}

function startInputHook() {
  try {
    const { uIOhook } = require('uiohook-napi');
    const d = screen.getPrimaryDisplay().size;
    // PRIVACY: only "a key was pressed" / "a click happened" / a 0–1 cursor ratio leave this
    // function. Key codes, characters, modifiers and click coordinates are never read,
    // forwarded, logged or stored. Nothing here touches the disk or network.
    let last = 0;
    uIOhook.on('keydown', () => win.webContents.send('key'));
    uIOhook.on('mousemove', (e) => {
      const t = Date.now(); if (t - last < 16) return; last = t;
      win.webContents.send('move', { x: e.x / d.width, y: e.y / d.height });
    });
    uIOhook.on('click', () => win.webContents.send('click'));
    uIOhook.start();
  } catch (err) { console.warn('Global input hook unavailable:', err.message); }
}

app.whenReady().then(() => {
  const wa = screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow({
    width: W, height: H, x: wa.x + wa.width - W - 20, y: wa.y + wa.height - H - 10,
    transparent: true, frame: false, hasShadow: false, resizable: false, alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, devTools: false }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile('index.html');
  if (app.dock) app.dock.hide();
  tray = new Tray(nativeImage.createEmpty());
  tray.setTitle('🩺');
  applyTop(true);
  startInputHook();
});

// Renderer sends saved/changed window settings: { scale: 0.6–2, top: boolean }
ipcMain.on('settings', (_e, s) => {
  scale = Math.min(2, Math.max(0.6, Number(s.scale) || 1));
  layout();
  if (typeof s.top === 'boolean' && s.top !== top) applyTop(s.top);
});
ipcMain.on('toggle-panel', togglePanel);
ipcMain.on('quit', () => app.quit());
app.on('window-all-closed', () => app.quit());
