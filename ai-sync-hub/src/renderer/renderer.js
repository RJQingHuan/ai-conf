// State
let config = { profiles: [], targets: [] };
let currentProfileId = null;
let currentTargetId = null;

// DOM Elements
const navBtns = document.querySelectorAll('.nav-btn');
const views = {
  profiles: document.getElementById('profilesView'),
  targets: document.getElementById('targetsView'),
  sync: document.getElementById('syncView')
};

// Modal elements
const profileModal = document.getElementById('profileModal');
const targetModal = document.getElementById('targetModal');

// Initialize
async function init() {
  await loadConfig();
  setupEventListeners();
  renderProfiles();
  renderTargets();
  updateSyncDropdowns();
}

// Load configuration
async function loadConfig() {
  config = await window.electronAPI.loadConfig();
}

// Setup event listeners
function setupEventListeners() {
  // Navigation
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const viewName = btn.dataset.view;
      switchView(viewName);
    });
  });
  
  // Profile buttons
  document.getElementById('addProfileBtn').addEventListener('click', () => openProfileModal());
  document.getElementById('importBtn').addEventListener('click', handleImport);
  document.getElementById('exportAllBtn').addEventListener('click', handleExportAll);
  
  // Target buttons
  document.getElementById('addTargetBtn').addEventListener('click', () => openTargetModal());
  
  // Sync buttons
  document.getElementById('executeSyncBtn').addEventListener('click', handleSync);
  document.getElementById('quickSyncAllBtn').addEventListener('click', handleQuickSyncAll);
  
  // Profile modal
  document.getElementById('cancelProfileBtn').addEventListener('click', () => closeProfileModal());
  document.getElementById('saveProfileBtn').addEventListener('click', saveProfile);
  document.getElementById('addMcpServerBtn').addEventListener('click', addMcpServerField);
  document.getElementById('addSkillBtn').addEventListener('click', addSkillField);
  document.getElementById('addPromptBtn').addEventListener('click', addPromptField);
  
  // Target modal
  document.getElementById('cancelTargetBtn').addEventListener('click', () => closeTargetModal());
  document.getElementById('saveTargetBtn').addEventListener('click', saveTarget);
  document.getElementById('targetType').addEventListener('change', handleTargetTypeChange);
  document.getElementById('browsePathBtn').addEventListener('click', handleBrowsePath);
  
  // Close modals on close button
  document.querySelectorAll('.close-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modal = e.target.closest('.modal');
      modal.classList.remove('active');
    });
  });
  
  // Close modals on outside click
  [profileModal, targetModal].forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
      }
    });
  });
}

// Switch view
function switchView(viewName) {
  navBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  
  Object.values(views).forEach(view => {
    view.classList.remove('active');
  });
  
  views[viewName].classList.add('active');
  
  if (viewName === 'sync') {
    updateSyncDropdowns();
  }
}

// Render profiles
function renderProfiles() {
  const container = document.getElementById('profilesList');
  
  if (config.profiles.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 3rem;">
        <p style="color: var(--text-secondary);">No profiles yet. Create your first profile!</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = config.profiles.map(profile => `
    <div class="card">
      <div class="card-header">
        <h3 class="card-title">${escapeHtml(profile.name)}</h3>
        <div class="card-actions">
          <button class="card-action-btn" onclick="editProfile('${profile.id}')">✏️ Edit</button>
          <button class="card-action-btn" onclick="deleteProfile('${profile.id}')">🗑️ Delete</button>
        </div>
      </div>
      <div class="card-meta">
        Created: ${new Date(profile.createdAt).toLocaleDateString()}
      </div>
      <div class="card-stats">
        <div class="stat-item">
          <div class="stat-value">${profile.mcpServers?.length || 0}</div>
          <div class="stat-label">MCP Servers</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${profile.skills?.length || 0}</div>
          <div class="stat-label">Skills</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${profile.prompts?.length || 0}</div>
          <div class="stat-label">Prompts</div>
        </div>
      </div>
    </div>
  `).join('');
}

// Render targets
function renderTargets() {
  const container = document.getElementById('targetsList');
  
  if (config.targets.length === 0) {
    container.innerHTML = `
      <div class="list-item" style="justify-content: center; padding: 3rem;">
        <p style="color: var(--text-secondary);">No targets configured. Add your first target!</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = config.targets.map(target => `
    <div class="list-item">
      <div class="list-item-info">
        <div class="list-item-title">${escapeHtml(target.name)}</div>
        <div class="list-item-subtitle">
          ${target.toolType === 'custom' ? 'Custom Path' : getToolDisplayName(target.toolType)}
          ${target.customPath ? ` • ${target.customPath}` : ''}
        </div>
      </div>
      <div class="list-item-actions">
        <button class="card-action-btn" onclick="editTarget('${target.id}')">✏️ Edit</button>
        <button class="card-action-btn" onclick="deleteTarget('${target.id}')">🗑️ Delete</button>
      </div>
    </div>
  `).join('');
}

// Update sync dropdowns
function updateSyncDropdowns() {
  const profileSelect = document.getElementById('syncProfileSelect');
  const targetSelect = document.getElementById('syncTargetSelect');
  
  profileSelect.innerHTML = '<option value="">Choose a profile...</option>' +
    config.profiles.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
  
  targetSelect.innerHTML = '<option value="">Choose a target...</option>' +
    config.targets.filter(t => t.enabled !== false).map(t => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('');
}

// Open profile modal
function openProfileModal(profileId = null) {
  currentProfileId = profileId;
  const form = document.getElementById('profileForm');
  form.reset();
  
  // Clear dynamic lists
  document.getElementById('mcpServersList').innerHTML = '';
  document.getElementById('skillsList').innerHTML = '';
  document.getElementById('promptsList').innerHTML = '';
  
  if (profileId) {
    const profile = config.profiles.find(p => p.id === profileId);
    if (profile) {
      document.getElementById('profileModalTitle').textContent = 'Edit Profile';
      document.getElementById('profileId').value = profile.id;
      document.getElementById('profileName').value = profile.name;
      
      // Populate MCP servers
      (profile.mcpServers || []).forEach(server => addMcpServerField(server));
      
      // Populate skills
      (profile.skills || []).forEach(skill => addSkillField(skill));
      
      // Populate prompts
      (profile.prompts || []).forEach(prompt => addPromptField(prompt));
    }
  } else {
    document.getElementById('profileModalTitle').textContent = 'New Profile';
    document.getElementById('profileId').value = '';
  }
  
  profileModal.classList.add('active');
}

// Close profile modal
function closeProfileModal() {
  profileModal.classList.remove('active');
}

// Save profile
async function saveProfile() {
  const name = document.getElementById('profileName').value.trim();
  if (!name) {
    showToast('Please enter a profile name', 'error');
    return;
  }
  
  const mcpServers = collectMcpServers();
  const skills = collectSkills();
  const prompts = collectPrompts();
  
  const profileData = {
    name,
    mcpServers,
    skills,
    prompts
  };
  
  try {
    if (currentProfileId) {
      await window.electronAPI.updateProfile(currentProfileId, profileData);
      showToast('Profile updated successfully', 'success');
    } else {
      await window.electronAPI.addProfile(profileData);
      showToast('Profile created successfully', 'success');
    }
    
    await loadConfig();
    renderProfiles();
    updateSyncDropdowns();
    closeProfileModal();
  } catch (error) {
    showToast(`Error: ${error.message}`, 'error');
  }
}

// Edit profile (global function)
window.editProfile = (profileId) => {
  openProfileModal(profileId);
};

// Delete profile (global function)
window.deleteProfile = async (profileId) => {
  if (!confirm('Are you sure you want to delete this profile?')) return;
  
  try {
    await window.electronAPI.deleteProfile(profileId);
    await loadConfig();
    renderProfiles();
    updateSyncDropdowns();
    showToast('Profile deleted', 'success');
  } catch (error) {
    showToast(`Error: ${error.message}`, 'error');
  }
};

// Add MCP server field
function addMcpServerField(data = {}) {
  const container = document.getElementById('mcpServersList');
  const id = Date.now();
  
  const div = document.createElement('div');
  div.className = 'dynamic-item';
  div.dataset.type = 'mcp-server';
  div.dataset.id = id;
  
  const type = data.type || 'stdio';
  
  div.innerHTML = `
    <div class="dynamic-item-header">
      <span class="dynamic-item-title">MCP Server</span>
      <button type="button" class="remove-btn" onclick="removeDynamicItem(${id})">&times;</button>
    </div>
    <div class="form-group">
      <label>Name *</label>
      <input type="text" class="mcp-name" value="${escapeHtml(data.name || '')}" required placeholder="e.g., filesystem">
    </div>
    <div class="form-group">
      <label>Type</label>
      <select class="mcp-type" onchange="handleMcpTypeChange(this)">
        <option value="stdio" ${type === 'stdio' ? 'selected' : ''}>STDIO</option>
        <option value="websocket" ${type === 'websocket' ? 'selected' : ''}>WebSocket</option>
        <option value="sse" ${type === 'sse' ? 'selected' : ''}>SSE</option>
      </select>
    </div>
    <div class="mcp-stdio-fields ${type !== 'stdio' ? 'hidden' : ''}">
      <div class="form-group">
        <label>Command *</label>
        <input type="text" class="mcp-command" value="${escapeHtml(data.command || '')}" placeholder="e.g., npx -y @modelcontextprotocol/server-filesystem">
      </div>
      <div class="form-group">
        <label>Arguments (space-separated)</label>
        <input type="text" class="mcp-args" value="${escapeHtml((data.args || []).join(' '))}" placeholder="e.g., /path/to/dir">
      </div>
    </div>
    <div class="mcp-websocket-fields ${type !== 'websocket' ? 'hidden' : ''}">
      <div class="form-group">
        <label>WebSocket URL *</label>
        <input type="url" class="mcp-url" value="${escapeHtml(data.url || '')}" placeholder="ws://localhost:8080">
      </div>
    </div>
    <div class="mcp-sse-fields ${type !== 'sse' ? 'hidden' : ''}">
      <div class="form-group">
        <label>SSE Endpoint *</label>
        <input type="url" class="mcp-endpoint" value="${escapeHtml(data.endpoint || '')}" placeholder="http://localhost:8080/sse">
      </div>
    </div>
  `;
  
  container.appendChild(div);
}

// Handle MCP type change
window.handleMcpTypeChange = (select) => {
  const item = select.closest('.dynamic-item');
  const type = select.value;
  
  item.querySelector('.mcp-stdio-fields').classList.toggle('hidden', type !== 'stdio');
  item.querySelector('.mcp-websocket-fields').classList.toggle('hidden', type !== 'websocket');
  item.querySelector('.mcp-sse-fields').classList.toggle('hidden', type !== 'sse');
};

// Collect MCP servers
function collectMcpServers() {
  const servers = [];
  document.querySelectorAll('#mcpServersList .dynamic-item').forEach(item => {
    const type = item.querySelector('.mcp-type').value;
    const server = {
      name: item.querySelector('.mcp-name').value.trim(),
      type
    };
    
    if (type === 'stdio') {
      server.command = item.querySelector('.mcp-command').value.trim();
      const argsStr = item.querySelector('.mcp-args').value.trim();
      server.args = argsStr ? argsStr.split(/\s+/) : [];
    } else if (type === 'websocket') {
      server.url = item.querySelector('.mcp-url').value.trim();
    } else if (type === 'sse') {
      server.endpoint = item.querySelector('.mcp-endpoint').value.trim();
    }
    
    if (server.name) {
      servers.push(server);
    }
  });
  return servers;
}

// Add skill field
function addSkillField(data = {}) {
  const container = document.getElementById('skillsList');
  const id = Date.now();
  
  const div = document.createElement('div');
  div.className = 'dynamic-item';
  div.dataset.id = id;
  
  div.innerHTML = `
    <div class="dynamic-item-header">
      <span class="dynamic-item-title">Skill</span>
      <button type="button" class="remove-btn" onclick="removeDynamicItem(${id})">&times;</button>
    </div>
    <div class="form-group">
      <label>Name *</label>
      <input type="text" class="skill-name" value="${escapeHtml(data.name || '')}" required placeholder="e.g., Code Review Expert">
    </div>
    <div class="form-group">
      <label>Description</label>
      <textarea class="skill-description" placeholder="Describe what this skill does...">${escapeHtml(data.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label>Instructions/Prompt</label>
      <textarea class="skill-instructions" style="min-height: 150px;" placeholder="Enter the skill instructions or system prompt...">${escapeHtml(data.instructions || '')}</textarea>
    </div>
  `;
  
  container.appendChild(div);
}

// Collect skills
function collectSkills() {
  const skills = [];
  document.querySelectorAll('#skillsList .dynamic-item').forEach(item => {
    const name = item.querySelector('.skill-name').value.trim();
    if (name) {
      skills.push({
        name,
        description: item.querySelector('.skill-description').value.trim(),
        instructions: item.querySelector('.skill-instructions').value.trim()
      });
    }
  });
  return skills;
}

// Add prompt field
function addPromptField(data = {}) {
  const container = document.getElementById('promptsList');
  const id = Date.now();
  
  const div = document.createElement('div');
  div.className = 'dynamic-item';
  div.dataset.id = id;
  
  div.innerHTML = `
    <div class="dynamic-item-header">
      <span class="dynamic-item-title">Prompt</span>
      <button type="button" class="remove-btn" onclick="removeDynamicItem(${id})">&times;</button>
    </div>
    <div class="form-group">
      <label>Name *</label>
      <input type="text" class="prompt-name" value="${escapeHtml(data.name || '')}" required placeholder="e.g., Git Commit Message">
    </div>
    <div class="form-group">
      <label>Prompt Template</label>
      <textarea class="prompt-template" style="min-height: 150px;" placeholder="Enter the prompt template...">${escapeHtml(data.template || '')}</textarea>
    </div>
  `;
  
  container.appendChild(div);
}

// Collect prompts
function collectPrompts() {
  const prompts = [];
  document.querySelectorAll('#promptsList .dynamic-item').forEach(item => {
    const name = item.querySelector('.prompt-name').value.trim();
    if (name) {
      prompts.push({
        name,
        template: item.querySelector('.prompt-template').value.trim()
      });
    }
  });
  return prompts;
}

// Remove dynamic item
window.removeDynamicItem = (id) => {
  const item = document.querySelector(`.dynamic-item[data-id="${id}"]`);
  if (item) {
    item.remove();
  }
};

// Open target modal
function openTargetModal(targetId = null) {
  currentTargetId = targetId;
  const form = document.getElementById('targetForm');
  form.reset();
  
  if (targetId) {
    const target = config.targets.find(t => t.id === targetId);
    if (target) {
      document.getElementById('targetModalTitle').textContent = 'Edit Target';
      document.getElementById('targetId').value = target.id;
      document.getElementById('targetName').value = target.name;
      document.getElementById('targetType').value = target.toolType;
      document.getElementById('targetCustomPath').value = target.customPath || '';
      handleTargetTypeChange();
    }
  } else {
    document.getElementById('targetModalTitle').textContent = 'Add Target';
    document.getElementById('targetId').value = '';
    handleTargetTypeChange();
  }
  
  targetModal.classList.add('active');
}

// Close target modal
function closeTargetModal() {
  targetModal.classList.remove('active');
}

// Handle target type change
function handleTargetTypeChange() {
  const type = document.getElementById('targetType').value;
  const customPathGroup = document.getElementById('customPathGroup');
  customPathGroup.style.display = type === 'custom' ? 'block' : 'none';
}

// Handle browse path
async function handleBrowsePath() {
  const path = await window.electronAPI.selectCustomPath();
  if (path) {
    document.getElementById('targetCustomPath').value = path;
  }
}

// Save target
async function saveTarget() {
  const name = document.getElementById('targetName').value.trim();
  const toolType = document.getElementById('targetType').value;
  
  if (!name) {
    showToast('Please enter a target name', 'error');
    return;
  }
  
  const targetData = {
    name,
    toolType,
    customPath: toolType === 'custom' ? document.getElementById('targetCustomPath').value.trim() : null
  };
  
  try {
    if (currentTargetId) {
      await window.electronAPI.updateTarget(currentTargetId, targetData);
      showToast('Target updated successfully', 'success');
    } else {
      await window.electronAPI.addTarget(targetData);
      showToast('Target added successfully', 'success');
    }
    
    await loadConfig();
    renderTargets();
    updateSyncDropdowns();
    closeTargetModal();
  } catch (error) {
    showToast(`Error: ${error.message}`, 'error');
  }
}

// Edit target (global function)
window.editTarget = (targetId) => {
  openTargetModal(targetId);
};

// Delete target (global function)
window.deleteTarget = async (targetId) => {
  if (!confirm('Are you sure you want to delete this target?')) return;
  
  try {
    await window.electronAPI.deleteTarget(targetId);
    await loadConfig();
    renderTargets();
    updateSyncDropdowns();
    showToast('Target deleted', 'success');
  } catch (error) {
    showToast(`Error: ${error.message}`, 'error');
  }
};

// Handle sync
async function handleSync() {
  const profileId = document.getElementById('syncProfileSelect').value;
  const targetId = document.getElementById('syncTargetSelect').value;
  
  if (!profileId || !targetId) {
    showToast('Please select both a profile and a target', 'error');
    return;
  }
  
  const resultDiv = document.getElementById('syncResult');
  resultDiv.className = 'sync-result';
  resultDiv.textContent = 'Syncing...';
  
  try {
    const result = await window.electronAPI.syncToTarget(profileId, targetId);
    
    if (result.success) {
      resultDiv.className = 'sync-result success';
      resultDiv.textContent = `✓ ${result.message}\nPath: ${result.path}`;
      showToast('Sync completed!', 'success');
    } else {
      resultDiv.className = 'sync-result error';
      resultDiv.textContent = `✗ ${result.error}`;
      showToast('Sync failed', 'error');
    }
  } catch (error) {
    resultDiv.className = 'sync-result error';
    resultDiv.textContent = `✗ Error: ${error.message}`;
    showToast('Sync failed', 'error');
  }
}

// Handle quick sync all
async function handleQuickSyncAll() {
  const profileId = document.getElementById('syncProfileSelect').value;
  
  if (!profileId) {
    showToast('Please select a profile first', 'error');
    return;
  }
  
  const enabledTargets = config.targets.filter(t => t.enabled !== false);
  
  if (enabledTargets.length === 0) {
    showToast('No enabled targets found', 'error');
    return;
  }
  
  let successCount = 0;
  let failCount = 0;
  
  for (const target of enabledTargets) {
    try {
      const result = await window.electronAPI.syncToTarget(profileId, target.id);
      if (result.success) {
        successCount++;
      } else {
        failCount++;
      }
    } catch (error) {
      failCount++;
    }
  }
  
  showToast(`Sync complete: ${successCount} succeeded, ${failCount} failed`, 
    failCount === 0 ? 'success' : 'error');
}

// Handle import
async function handleImport() {
  try {
    const result = await window.electronAPI.importProfile();
    if (result.success) {
      await loadConfig();
      renderProfiles();
      updateSyncDropdowns();
      showToast('Profile imported successfully', 'success');
    } else {
      showToast(result.error || 'Import cancelled', 'error');
    }
  } catch (error) {
    showToast(`Error: ${error.message}`, 'error');
  }
}

// Handle export all
async function handleExportAll() {
  if (config.profiles.length === 0) {
    showToast('No profiles to export', 'error');
    return;
  }
  
  // Export each profile
  for (const profile of config.profiles) {
    try {
      await window.electronAPI.exportProfile(profile.id);
    } catch (error) {
      console.error(`Failed to export ${profile.name}:`, error);
    }
  }
  
  showToast(`Exported ${config.profiles.length} profile(s)`, 'success');
}

// Show toast notification
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Get tool display name
function getToolDisplayName(toolType) {
  const names = {
    vscode: 'Visual Studio Code',
    codex: 'OpenAI Codex',
    qoder: 'Qoder',
    custom: 'Custom'
  };
  return names[toolType] || toolType;
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize app
init();
