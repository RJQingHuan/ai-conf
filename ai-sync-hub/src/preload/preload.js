const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Config operations
  loadConfig: () => ipcRenderer.invoke('load-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  
  // Profile operations
  addProfile: (profile) => ipcRenderer.invoke('add-profile', profile),
  updateProfile: (profileId, updates) => ipcRenderer.invoke('update-profile', profileId, updates),
  deleteProfile: (profileId) => ipcRenderer.invoke('delete-profile', profileId),
  
  // Target operations
  addTarget: (target) => ipcRenderer.invoke('add-target', target),
  updateTarget: (targetId, updates) => ipcRenderer.invoke('update-target', targetId, updates),
  deleteTarget: (targetId) => ipcRenderer.invoke('delete-target', targetId),
  
  // Tool path operations
  getToolPath: (toolType) => ipcRenderer.invoke('get-tool-path', toolType),
  selectCustomPath: () => ipcRenderer.invoke('select-custom-path'),
  
  // Sync operations
  syncToTarget: (profileId, targetId) => ipcRenderer.invoke('sync-to-target', profileId, targetId),
  
  // Import/Export
  exportProfile: (profileId) => ipcRenderer.invoke('export-profile', profileId),
  importProfile: () => ipcRenderer.invoke('import-profile')
});
