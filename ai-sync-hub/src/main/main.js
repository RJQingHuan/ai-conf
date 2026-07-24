const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

let mainWindow;

// Default paths for different IDEs/tools
const TOOL_PATHS = {
  vscode: {
    win: process.env.APPDATA + '/Code/User/settings.json',
    mac: process.env.HOME + '/Library/Application Support/Code/User/settings.json',
    linux: process.env.HOME + '/.config/Code/User/settings.json'
  },
  codex: {
    win: process.env.APPDATA + '/OpenAI/Codex/config.json',
    mac: process.env.HOME + '/Library/Application Support/OpenAI/Codex/config.json',
    linux: process.env.HOME + '/.config/openai/codex/config.json'
  },
  qoder: {
    win: process.env.APPDATA + '/Qoder/settings.json',
    mac: process.env.HOME + '/Library/Application Support/Qoder/settings.json',
    linux: process.env.HOME + '/.config/qoder/settings.json'
  }
};

// Local config storage
const CONFIG_FILE = path.join(app.getPath('userData'), 'ai-sync-config.json');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    icon: path.join(__dirname, '../renderer/icon.png')
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  
  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Load configuration from local storage
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const data = fs.readFileSync(CONFIG_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading config:', error);
  }
  return { profiles: [], targets: [] };
}

// Save configuration to local storage
function saveConfig(config) {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error('Error saving config:', error);
    return false;
  }
}

// IPC Handlers
ipcMain.handle('load-config', () => {
  return loadConfig();
});

ipcMain.handle('save-config', (event, config) => {
  return saveConfig(config);
});

ipcMain.handle('add-profile', (event, profile) => {
  const config = loadConfig();
  const newProfile = {
    id: uuidv4(),
    name: profile.name,
    mcpServers: profile.mcpServers || [],
    skills: profile.skills || [],
    prompts: profile.prompts || [],
    createdAt: new Date().toISOString()
  };
  config.profiles.push(newProfile);
  saveConfig(config);
  return newProfile;
});

ipcMain.handle('update-profile', (event, profileId, updates) => {
  const config = loadConfig();
  const index = config.profiles.findIndex(p => p.id === profileId);
  if (index !== -1) {
    config.profiles[index] = { ...config.profiles[index], ...updates };
    saveConfig(config);
    return config.profiles[index];
  }
  return null;
});

ipcMain.handle('delete-profile', (event, profileId) => {
  const config = loadConfig();
  config.profiles = config.profiles.filter(p => p.id !== profileId);
  saveConfig(config);
  return true;
});

ipcMain.handle('add-target', (event, target) => {
  const config = loadConfig();
  const newTarget = {
    id: uuidv4(),
    name: target.name,
    toolType: target.toolType,
    customPath: target.customPath || null,
    enabled: true
  };
  config.targets.push(newTarget);
  saveConfig(config);
  return newTarget;
});

ipcMain.handle('update-target', (event, targetId, updates) => {
  const config = loadConfig();
  const index = config.targets.findIndex(t => t.id === targetId);
  if (index !== -1) {
    config.targets[index] = { ...config.targets[index], ...updates };
    saveConfig(config);
    return config.targets[index];
  }
  return null;
});

ipcMain.handle('delete-target', (event, targetId) => {
  const config = loadConfig();
  config.targets = config.targets.filter(t => t.id !== targetId);
  saveConfig(config);
  return true;
});

ipcMain.handle('get-tool-path', (event, toolType) => {
  const platform = process.platform;
  const paths = TOOL_PATHS[toolType];
  if (!paths) return null;
  
  switch (platform) {
    case 'win32': return paths.win;
    case 'darwin': return paths.mac;
    case 'linux': return paths.linux;
    default: return null;
  }
});

ipcMain.handle('select-custom-path', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory']
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('sync-to-target', async (event, profileId, targetId) => {
  const config = loadConfig();
  const profile = config.profiles.find(p => p.id === profileId);
  const target = config.targets.find(t => t.id === targetId);
  
  if (!profile || !target) {
    return { success: false, error: 'Profile or target not found' };
  }
  
  try {
    let targetPath = target.customPath;
    if (!targetPath) {
      targetPath = TOOL_PATHS[target.toolType];
      if (!targetPath) {
        return { success: false, error: 'Unknown tool type and no custom path provided' };
      }
      
      const platform = process.platform;
      switch (platform) {
        case 'win32': targetPath = targetPath.win; break;
        case 'darwin': targetPath = targetPath.mac; break;
        case 'linux': targetPath = targetPath.linux; break;
        default: return { success: false, error: 'Unsupported platform' };
      }
    }
    
    // Ensure directory exists
    const targetDir = path.dirname(targetPath);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    
    // Read existing config or create new one
    let existingConfig = {};
    if (fs.existsSync(targetPath)) {
      const content = fs.readFileSync(targetPath, 'utf-8');
      existingConfig = JSON.parse(content);
    }
    
    // Merge AI Sync Hub configuration
    const syncConfig = {
      aiSyncHub: {
        profileId: profile.id,
        profileName: profile.name,
        syncedAt: new Date().toISOString(),
        mcpServers: profile.mcpServers,
        skills: profile.skills,
        prompts: profile.prompts
      }
    };
    
    // Merge with existing config (tool-specific merging can be customized here)
    const mergedConfig = {
      ...existingConfig,
      ...syncConfig,
      // Preserve tool-specific settings while adding ours
      'mcpServers': {
        ...(existingConfig.mcpServers || {}),
        ...convertMcpServers(profile.mcpServers)
      },
      'ai.prompts': [
        ...(existingConfig['ai.prompts'] || []),
        ...profile.prompts
      ]
    };
    
    // Write to target file
    fs.writeFileSync(targetPath, JSON.stringify(mergedConfig, null, 2), 'utf-8');
    
    return { 
      success: true, 
      message: `Successfully synced "${profile.name}" to ${target.name}`,
      path: targetPath
    };
  } catch (error) {
    return { 
      success: false, 
      error: `Sync failed: ${error.message}` 
    };
  }
});

// Helper function to convert MCP servers to various formats
function convertMcpServers(mcpServers) {
  const result = {};
  mcpServers.forEach(server => {
    if (server.type === 'stdio') {
      result[server.name] = {
        command: server.command,
        args: server.args || [],
        env: server.env || {}
      };
    } else if (server.type === 'websocket') {
      result[server.name] = {
        url: server.url,
        headers: server.headers || {}
      };
    } else if (server.type === 'sse') {
      result[server.name] = {
        endpoint: server.endpoint,
        headers: server.headers || {}
      };
    }
  });
  return result;
}

ipcMain.handle('export-profile', async (event, profileId) => {
  const config = loadConfig();
  const profile = config.profiles.find(p => p.id === profileId);
  
  if (!profile) {
    return { success: false, error: 'Profile not found' };
  }
  
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Profile',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    defaultPath: `${profile.name.replace(/\s+/g, '_')}.json`
  });
  
  if (result.canceled || !result.filePath) {
    return { success: false, error: 'Export cancelled' };
  }
  
  try {
    fs.writeFileSync(result.filePath, JSON.stringify(profile, null, 2), 'utf-8');
    return { success: true, path: result.filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('import-profile', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  
  if (result.canceled || result.filePaths.length === 0) {
    return { success: false, error: 'Import cancelled' };
  }
  
  try {
    const content = fs.readFileSync(result.filePaths[0], 'utf-8');
    const profile = JSON.parse(content);
    
    // Validate profile structure
    if (!profile.name) {
      return { success: false, error: 'Invalid profile: missing name' };
    }
    
    const config = loadConfig();
    const newProfile = {
      id: uuidv4(),
      name: profile.name,
      mcpServers: profile.mcpServers || [],
      skills: profile.skills || [],
      prompts: profile.prompts || [],
      createdAt: new Date().toISOString()
    };
    
    config.profiles.push(newProfile);
    saveConfig(config);
    
    return { success: true, profile: newProfile };
  } catch (error) {
    return { success: false, error: `Import failed: ${error.message}` };
  }
});
