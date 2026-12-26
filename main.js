import { app, BrowserWindow, dialog, Menu, powerSaveBlocker } from 'electron';
import { startServer } from './server.js';

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(async () => {
  let port;
  try { ({ port } = await startServer()); } catch (e) {
    dialog.showErrorBox('Bible Buddies could not start', `The game server failed: ${e.message}`);
    return app.quit();
  }
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'windowMenu' }]) : null);
  powerSaveBlocker.start('prevent-display-sleep');
  const win = new BrowserWindow({
    width: 1280, height: 748, minWidth: 640, minHeight: 400, title: 'Bible Buddies', backgroundColor: '#fffdf7',
    // The game loop must keep running when the window loses focus.
    webPreferences: { backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  app.on('second-instance', () => { if (win.isMinimized()) win.restore(); win.focus(); });
  win.loadURL(`http://localhost:${port}/host`);
});
app.on('window-all-closed', () => app.quit());
