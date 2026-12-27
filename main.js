const { app, BrowserWindow, screen, Menu, session } = require('electron');
const path = require('path');
let win = null;

// The other screen (projector or TV), if one is connected in Extend mode.
function otherDisplay() {
  const cur = screen.getDisplayMatching(win.getBounds());
  return screen.getAllDisplays().find(d => d.id !== cur.id) || null;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#14110f',
    title: 'AOG Worship',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  win.maximize();
  win.loadFile(path.join(__dirname, 'index.html'));

  // The projector window the app opens goes full screen on the other display.
  win.webContents.setWindowOpenHandler(() => {
    const ext = otherDisplay();
    const o = {
      autoHideMenuBar: true,
      backgroundColor: '#000000',
      title: 'AOG Projector',
      webPreferences: { backgroundThrottling: false }
    };
    if (ext) {
      const b = ext.bounds;
      Object.assign(o, { x: b.x, y: b.y, width: b.width, height: b.height, frame: false, skipTaskbar: true });
    } else {
      Object.assign(o, { width: 960, height: 540 });
    }
    return { action: 'allow', overrideBrowserWindowOptions: o };
  });

  win.webContents.on('did-create-window', child => {
    child.setMenuBarVisibility(false);
    // Give keyboard focus back to the control window so typing keeps working.
    setTimeout(() => { if (win && !win.isDestroyed()) win.focus(); }, 600);
    const ext = otherDisplay();
    if (ext) {
      child.setBounds(ext.bounds);
      child.setFullScreen(true);
    }
  });

  // If a projector is connected when the app starts, open it automatically.
  win.webContents.on('did-finish-load', () => {
    if (otherDisplay()) {
      win.webContents
        .executeJavaScript("setTimeout(function(){var b=document.getElementById('op');if(b)b.click()},600)")
        .catch(() => {});
    }
  });

  win.on('closed', () => app.quit());
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(true));
  createWindow();
});

app.on('window-all-closed', () => app.quit());
