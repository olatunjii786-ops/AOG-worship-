const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('AOG_EXE', true);
