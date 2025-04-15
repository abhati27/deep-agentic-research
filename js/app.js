/**
 * Deep Agentic Research — Frontend Application
 * ============================================
 * All interaction logic, simulated flows, and UI state management.
 * Backend integration points throw descriptive errors.
 */

(function () {
  'use strict';

  // ============================================
  // SVG ICON LIBRARY (replaces all emojis)
  // ============================================
  const ICONS = {
    search: `<svg class="activity-type-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    extract: `<svg class="activity-type-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    analyze: `<svg class="activity-type-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
    reasoning: `<svg class="activity-type-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    synthesis: `<svg class="activity-type-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    thought: `<svg class="activity-type-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="9" y1="18" x2="15" y2="18"/><line x1="10" y1="22" x2="14" y2="22"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/></svg>`,
    warning: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    bolt: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    eye: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
  };

  // ============================================
  // PROVIDER REGISTRY (dynamic, extensible)
  // ============================================
  const DEFAULT_PROVIDERS = [
    {
      id: 'openai',
      name: 'OpenAI',
      logo: 'OAI',
      logoClass: 'openai',
      placeholder: 'sk-...',
      models: 'GPT-4o, GPT-4o Mini, o3-mini, o1',
      modelList: [
        { value: 'gpt-4o', label: 'GPT-4o', type: 'router' },
        { value: 'gpt-4o-mini', label: 'GPT-4o Mini', type: 'router' },
        { value: 'o3-mini', label: 'o3-mini', type: 'reasoning' },
        { value: 'o1', label: 'o1', type: 'reasoning' },
      ],
      removable: false,
    },
    {
      id: 'google',
      name: 'Google (Gemini)',
      logo: 'G',
      logoClass: 'google',
      placeholder: 'AIza...',
      models: 'Gemini 2.5 Pro, Gemini 2.5 Flash',
      modelList: [
        { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', type: 'router' },
        { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', type: 'router' },
        { value: 'gemini-2.5-pro-thinking', label: 'Gemini 2.5 Pro Thinking', type: 'reasoning' },
      ],
      removable: false,
    },
    {
      id: 'anthropic',
      name: 'Anthropic',
      logo: 'A',
      logoClass: 'anthropic',
      placeholder: 'sk-ant-...',
      models: 'Claude 4 Sonnet, Claude 3.5 Sonnet, Claude 3.5 Haiku',
      modelList: [
        { value: 'claude-4-sonnet', label: 'Claude 4 Sonnet', type: 'router' },
        { value: 'claude-3.5-sonnet', label: 'Claude 3.5 Sonnet', type: 'router' },
        { value: 'claude-3.5-haiku', label: 'Claude 3.5 Haiku', type: 'router' },
      ],
      removable: false,
    },
    {
      id: 'deepseek',
      name: 'DeepSeek',
      logo: 'DS',
      logoClass: 'deepseek',
      placeholder: 'sk-...',
      models: 'DeepSeek R1, DeepSeek V3',
      modelList: [
        { value: 'deepseek-r1', label: 'DeepSeek R1', type: 'reasoning' },
        { value: 'deepseek-v3', label: 'DeepSeek V3', type: 'router' },
      ],
      removable: false,
    },
    {
      id: 'together',
      name: 'Together AI',
      logo: 'TG',
      logoClass: 'together',
      placeholder: 'tg-...',
      models: 'Llama 3.1 405B, Mixtral, Qwen',
      modelList: [
        { value: 'meta-llama/Meta-Llama-3.1-405B-Instruct', label: 'Llama 3.1 405B', type: 'router' },
        { value: 'Qwen/Qwen2.5-72B-Instruct', label: 'Qwen 2.5 72B', type: 'router' },
      ],
      removable: false,
    },
    {
      id: 'openrouter',
      name: 'OpenRouter',
      logo: 'OR',
      logoClass: 'openrouter',
      placeholder: 'sk-or-...',
      models: 'Access any model via OpenRouter',
      modelList: [
        { value: 'openrouter/auto', label: 'Auto (OpenRouter)', type: 'router' },
      ],
      removable: false,
    },
  ];

  // ============================================
  // STATE
  // ============================================
  const state = {
    sidebarOpen: true,
    researchPanelOpen: false,
    searchMode: 'search',
    currentChat: null,
    messages: [],
    isStreaming: false,
    activities: [],
    sources: [],
    chatHistory: [],
    theme: localStorage.getItem('theme') || 'dark',
    providers: [],
    apiKeys: {},
    selectedRouterModel: 'gpt-4o',
    selectedReasoningModel: 'o3-mini',
  };

  // ============================================
  // DOM REFERENCES
  // ============================================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    sidebar: $('#sidebar'),
    sidebarOverlay: $('#sidebar-overlay'),
    researchPanel: $('#research-panel'),
    messagesArea: $('#messages-area'),
    welcomeScreen: $('#welcome-screen'),
    messagesContainer: $('#messages-container'),
    messagesList: $('#messages-list'),
    scrollAnchor: $('#scroll-anchor'),
    chatInput: $('#chat-input'),
    btnSend: $('#btn-send'),
    btnStop: $('#btn-stop'),
    inputWrapper: $('#input-wrapper'),
    toastContainer: $('#toast-container'),
    activityFeed: $('#activity-feed'),
    sourcesFeed: $('#sources-feed'),
    sourcesCount: $('#sources-count'),
    researchProgress: $('#research-progress'),
    progressFill: $('#progress-fill'),
    progressPercent: $('#progress-percent'),
    progressDepthText: $('#progress-depth-text'),
    modeIndicator: $('#mode-indicator'),
    settingsModal: $('#settings-modal'),
    providerList: $('#provider-list'),
  };

  // ============================================
  // INITIALIZATION
  // ============================================
  function init() {
    loadProviders();
    loadApiKeys();
    applyTheme(state.theme);
    setupEventListeners();
    populateSampleHistory();
    updateModeIndicator();
    rebuildModelDropdowns();
    dom.chatInput.focus();
  }

  // ============================================
  // PROVIDER & API KEY MANAGEMENT
  // ============================================
  function loadProviders() {
    const saved = localStorage.getItem('custom_providers');
    const customProviders = saved ? JSON.parse(saved) : [];
    state.providers = [...DEFAULT_PROVIDERS, ...customProviders];
  }

  function saveCustomProviders() {
    const custom = state.providers.filter((p) => p.removable);
    localStorage.setItem('custom_providers', JSON.stringify(custom));
  }

  function loadApiKeys() {
    const saved = localStorage.getItem('api_keys');
    state.apiKeys = saved ? JSON.parse(saved) : {};
  }

  function saveApiKeys() {
    localStorage.setItem('api_keys', JSON.stringify(state.apiKeys));
  }

  function getApiKey(providerId) {
    return state.apiKeys[providerId] || '';
  }

  function setApiKey(providerId, key) {
    if (key) {
      state.apiKeys[providerId] = key;
    } else {
      delete state.apiKeys[providerId];
    }
    saveApiKeys();
  }

  function addCustomProvider(name) {
    const id = 'custom_' + Date.now();
    const provider = {
      id,
      name: name || 'Custom Provider',
      logo: (name || 'CP').slice(0, 2).toUpperCase(),
      logoClass: 'custom',
      placeholder: 'Enter API key...',
      models: 'Custom endpoint',
      modelList: [
        { value: `${id}/default`, label: name || 'Custom Model', type: 'router' },
      ],
      removable: true,
    };
    state.providers.push(provider);
    saveCustomProviders();
    return provider;
  }

  function removeProvider(providerId) {
    state.providers = state.providers.filter((p) => p.id !== providerId);
    delete state.apiKeys[providerId];
    saveCustomProviders();
    saveApiKeys();
  }

  // ============================================
  // SETTINGS MODAL
  // ============================================
  function openSettings() {
    renderProviderList();
    dom.settingsModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeSettings() {
    // Collect all keys from inputs
    dom.providerList.querySelectorAll('.key-input').forEach((input) => {
      const pid = input.dataset.providerId;
      const val = input.value.trim();
      setApiKey(pid, val);
    });

    dom.settingsModal.classList.remove('open');
    document.body.style.overflow = '';
    rebuildModelDropdowns();
    showToast('API key settings saved.', 'success', 2000);
  }

  function renderProviderList() {
    dom.providerList.innerHTML = '';

    state.providers.forEach((provider) => {
      const key = getApiKey(provider.id);
      const isConfigured = !!key;

      const card = document.createElement('div');
      card.className = 'provider-card';
      card.dataset.providerId = provider.id;

      card.innerHTML = `
        <div class="provider-card-header">
          <div class="provider-logo ${provider.logoClass}">${provider.logo}</div>
          <div class="provider-info">
            <div class="provider-name">${provider.name}</div>
            <div class="provider-models">${provider.models}</div>
          </div>
          <div class="provider-status ${isConfigured ? 'configured' : 'not-configured'}">
            <span class="provider-status-dot"></span>
            ${isConfigured ? 'Active' : 'Not set'}
          </div>
        </div>
        <div class="provider-card-body">
          <div class="provider-input-wrapper">
            <input
              type="password"
              class="key-input"
              data-provider-id="${provider.id}"
              placeholder="${provider.placeholder}"
              value="${key}"
              autocomplete="off"
              spellcheck="false"
            >
            <button class="key-toggle" data-provider-id="${provider.id}" title="Toggle visibility">
              ${ICONS.eye}
            </button>
          </div>
          ${provider.removable ? `
            <button class="btn-remove-provider" data-provider-id="${provider.id}" title="Remove provider">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          ` : ''}
        </div>
      `;

      dom.providerList.appendChild(card);
    });

    // Wire up toggle visibility buttons
    dom.providerList.querySelectorAll('.key-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.providerId;
        const input = dom.providerList.querySelector(`.key-input[data-provider-id="${pid}"]`);
        if (input.type === 'password') {
          input.type = 'text';
          btn.innerHTML = ICONS.eyeOff;
        } else {
          input.type = 'password';
          btn.innerHTML = ICONS.eye;
        }
      });
    });

    // Wire up remove buttons
    dom.providerList.querySelectorAll('.btn-remove-provider').forEach((btn) => {
      btn.addEventListener('click', () => {
        removeProvider(btn.dataset.providerId);
        renderProviderList();
      });
    });

    // Update status on input change
    dom.providerList.querySelectorAll('.key-input').forEach((input) => {
      input.addEventListener('input', () => {
        const card = input.closest('.provider-card');
        const status = card.querySelector('.provider-status');
        const hasValue = input.value.trim().length > 0;
        status.className = `provider-status ${hasValue ? 'configured' : 'not-configured'}`;
        status.innerHTML = `<span class="provider-status-dot"></span>${hasValue ? 'Active' : 'Not set'}`;
      });
    });
  }

  // ============================================
  // DYNAMIC MODEL DROPDOWNS
  // ============================================
  function rebuildModelDropdowns() {
    const routerDropdown = $('#dropdown-router-model');
    const reasoningDropdown = $('#dropdown-reasoning-model');
    if (!routerDropdown || !reasoningDropdown) return;

    // Collect all models from configured providers (or all if none configured)
    const configuredProviders = state.providers.filter((p) => getApiKey(p.id));
    const sourceProviders = configuredProviders.length > 0 ? configuredProviders : state.providers;

    const routerModels = [];
    const reasoningModels = [];

    sourceProviders.forEach((provider) => {
      (provider.modelList || []).forEach((model) => {
        const entry = { ...model, provider: provider.name, providerId: provider.id };
        if (model.type === 'reasoning') {
          reasoningModels.push(entry);
        } else {
          routerModels.push(entry);
        }
      });
    });

    // Render router dropdown
    routerDropdown.innerHTML = '';
    routerModels.forEach((m) => {
      const item = document.createElement('div');
      item.className = 'dropdown-item' + (m.value === state.selectedRouterModel ? ' active' : '');
      item.dataset.value = m.value;
      item.innerHTML = `<span>${m.label}</span><span style="font-size:10px;color:var(--text-muted);margin-left:auto;">${m.provider}</span>`;
      routerDropdown.appendChild(item);
    });

    // Render reasoning dropdown
    reasoningDropdown.innerHTML = '';
    reasoningModels.forEach((m) => {
      const item = document.createElement('div');
      item.className = 'dropdown-item' + (m.value === state.selectedReasoningModel ? ' active' : '');
      item.dataset.value = m.value;
      item.innerHTML = `<span>${m.label}</span><span style="font-size:10px;color:var(--text-muted);margin-left:auto;">${m.provider}</span>`;
      reasoningDropdown.appendChild(item);
    });

    // Re-bind click handlers
    bindDropdownItems(routerDropdown, 'btn-router-model', (value, text) => {
      state.selectedRouterModel = value;
    });
    bindDropdownItems(reasoningDropdown, 'btn-reasoning-model', (value, text) => {
      state.selectedReasoningModel = value;
    });
  }

  function bindDropdownItems(dropdown, btnId, onSelect) {
    const btn = document.getElementById(btnId);
    if (!btn) return;

    dropdown.querySelectorAll('.dropdown-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const value = item.dataset.value;
        const label = item.querySelector('span')?.textContent || item.textContent.trim();

        dropdown.querySelectorAll('.dropdown-item').forEach((i) => i.classList.remove('active'));
        item.classList.add('active');

        btn.querySelector('.selector-value').textContent = label;
        dropdown.classList.remove('open');

        if (onSelect) onSelect(value, label);

        // Check if provider is configured
        const provider = state.providers.find((p) => (p.modelList || []).some((m) => m.value === value));
        if (provider && !getApiKey(provider.id)) {
          showToast(`No API key set for ${provider.name}. Open Settings to configure.`, 'error', 4000);
        }
      });
    });
  }

  // ============================================
  // THEME
  // ============================================
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    state.theme = theme;
    localStorage.setItem('theme', theme);
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  }

  // ============================================
  // SIDEBAR
  // ============================================
  function toggleSidebar() {
    state.sidebarOpen = !state.sidebarOpen;
    dom.sidebar.classList.toggle('collapsed', !state.sidebarOpen);
  }

  function closeSidebarMobile() {
    if (window.innerWidth <= 768) {
      state.sidebarOpen = false;
      dom.sidebar.classList.add('collapsed');
    }
  }

  // ============================================
  // RESEARCH PANEL
  // ============================================
  function toggleResearchPanel(show) {
    const shouldShow = show !== undefined ? show : !state.researchPanelOpen;
    state.researchPanelOpen = shouldShow;
    dom.researchPanel.classList.toggle('visible', shouldShow);
    dom.researchPanel.classList.toggle('hidden', !shouldShow);
  }

  // ============================================
  // DROPDOWNS
  // ============================================
  function setupDropdown(btnId, dropdownId, onSelect) {
    const btn = document.getElementById(btnId);
    const dropdown = document.getElementById(dropdownId);
    if (!btn || !dropdown) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      $$('.selector-dropdown.open').forEach((d) => {
        if (d !== dropdown) d.classList.remove('open');
      });
      dropdown.classList.toggle('open');
    });

    // For static dropdowns (like visibility)
    dropdown.querySelectorAll('.dropdown-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const value = item.dataset.value;
        const text = item.textContent.trim();

        dropdown.querySelectorAll('.dropdown-item').forEach((i) => i.classList.remove('active'));
        item.classList.add('active');

        btn.querySelector('.selector-value').textContent = text;
        dropdown.classList.remove('open');

        if (onSelect) onSelect(value);
      });
    });
  }

  // ============================================
  // MODE TOGGLE
  // ============================================
  function setSearchMode(mode) {
    state.searchMode = mode;
    $$('.mode-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode));
    updateModeIndicator();

    dom.chatInput.placeholder = mode === 'deep-research'
      ? 'Enter a topic for comprehensive deep research analysis...'
      : 'Ask anything... or try Deep Research for comprehensive analysis';
  }

  function updateModeIndicator() {
    const activeBtn = $(`.mode-btn[data-mode="${state.searchMode}"]`);
    if (activeBtn && dom.modeIndicator) {
      const toggle = $('#mode-toggle');
      const toggleRect = toggle.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();

      dom.modeIndicator.style.width = btnRect.width + 'px';
      dom.modeIndicator.style.left = (btnRect.left - toggleRect.left) + 'px';
    }
  }

  // ============================================
  // RESEARCH TABS
  // ============================================
  function setupResearchTabs() {
    $$('.research-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        $$('.research-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        $$('.tab-pane').forEach((pane) => pane.classList.remove('active'));
        $(`#pane-${tabName}`).classList.add('active');
      });
    });
  }

  // ============================================
  // CHAT INPUT
  // ============================================
  function autoResizeTextarea() {
    const el = dom.chatInput;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
    dom.btnSend.disabled = el.value.trim().length === 0;
  }

  // ============================================
  // MESSAGES
  // ============================================
  function showWelcome() {
    dom.welcomeScreen.style.display = '';
    dom.messagesContainer.style.display = 'none';
  }

  function showMessages() {
    dom.welcomeScreen.style.display = 'none';
    dom.messagesContainer.style.display = '';
  }

  function addMessage(role, content, options = {}) {
    showMessages();

    const msg = document.createElement('div');
    msg.className = `message ${role}`;

    const avatarIcon = role === 'user'
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`;

    const roleName = role === 'user' ? 'You' : 'Research Agent';
    const contentClass = options.streaming ? 'message-content streaming-cursor' : 'message-content';

    msg.innerHTML = `
      <div class="message-avatar">${avatarIcon}</div>
      <div class="message-body">
        <div class="message-role">${roleName}</div>
        <div class="${contentClass}">${formatContent(content)}</div>
        ${role === 'assistant' ? `
        <div class="message-actions">
          <button class="message-action-btn" title="Copy" onclick="window.__app.copyMessage(this)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </button>
          <button class="message-action-btn" title="Thumbs up" onclick="window.__app.showBackendError('Vote system requires backend integration.')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>
          </button>
          <button class="message-action-btn" title="Thumbs down" onclick="window.__app.showBackendError('Vote system requires backend integration.')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>
          </button>
        </div>
        ` : ''}
      </div>
    `;

    dom.messagesList.appendChild(msg);
    scrollToBottom();
    state.messages.push({ role, content });
    return msg;
  }

  function updateMessageContent(msgEl, content, streaming = false) {
    const contentEl = msgEl.querySelector('.message-content');
    if (contentEl) {
      contentEl.innerHTML = formatContent(content);
      contentEl.className = streaming ? 'message-content streaming-cursor' : 'message-content';
    }
    scrollToBottom();
  }

  function formatContent(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')
      .replace(/^/, '<p>')
      .replace(/$/, '</p>');
  }

  function addToolCall(text) {
    const tool = document.createElement('div');
    tool.className = 'tool-call';
    tool.innerHTML = `
      <svg class="tool-spinner" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
      <span>${text}</span>
    `;
    dom.messagesList.appendChild(tool);
    scrollToBottom();
    return tool;
  }

  function removeToolCall(toolEl) {
    if (toolEl && toolEl.parentNode) {
      toolEl.parentNode.removeChild(toolEl);
    }
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      dom.scrollAnchor?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // ============================================
  // SIMULATED RESEARCH FLOW
  // ============================================
  async function simulateResponse(query) {
    if (state.isStreaming) return;
    state.isStreaming = true;

    dom.btnSend.style.display = 'none';
    dom.btnStop.style.display = 'flex';

    if (state.searchMode === 'deep-research') {
      await simulateDeepResearch(query);
    } else {
      await simulateSearchResponse(query);
    }

    state.isStreaming = false;
    dom.btnSend.style.display = 'flex';
    dom.btnStop.style.display = 'none';
    dom.btnSend.disabled = dom.chatInput.value.trim().length === 0;
  }

  async function simulateSearchResponse(query) {
    const toolEl = addToolCall(`Searching for "${query.slice(0, 50)}${query.length > 50 ? '...' : ''}"`);
    toggleResearchPanel(true);

    addActivity('search', 'pending', `Searching for "${query.slice(0, 60)}..."`);

    await sleep(1200);

    const mockSources = generateMockSources(query);
    mockSources.forEach((src) => addSource(src.url, src.title));
    addActivity('search', 'complete', `Found ${mockSources.length} relevant results`);

    await sleep(600);

    addActivity('extract', 'pending', `Analyzing top results...`);
    removeToolCall(toolEl);

    const extractTool = addToolCall('Extracting data from top results...');

    await sleep(1500);
    addActivity('extract', 'complete', `Extracted key information from ${mockSources.length} sources`);
    removeToolCall(extractTool);

    const response = generateMockResponse(query);
    const msgEl = addMessage('assistant', '', { streaming: true });
    await streamText(msgEl, response);
  }

  async function simulateDeepResearch(query) {
    toggleResearchPanel(true);

    dom.researchProgress.style.display = '';
    let progress = 0;
    const maxDepth = 5;

    for (let depth = 1; depth <= maxDepth; depth++) {
      if (!state.isStreaming) break;

      dom.progressDepthText.textContent = `Depth ${depth} / ${maxDepth}`;

      addActivity('search', 'pending', `[Depth ${depth}] Searching: "${getSubTopic(query, depth)}"`);
      await sleep(800 + Math.random() * 600);
      if (!state.isStreaming) break;

      const sources = generateMockSources(getSubTopic(query, depth), 3);
      sources.forEach((src) => addSource(src.url, src.title));
      addActivity('search', 'complete', `Found ${sources.length} results at depth ${depth}`);

      progress += 10;
      updateProgress(progress);

      for (const src of sources.slice(0, 2)) {
        if (!state.isStreaming) break;
        addActivity('extract', 'pending', `Analyzing ${new URL(src.url).hostname}`);
        await sleep(600 + Math.random() * 400);
        addActivity('extract', 'complete', `Extracted from ${new URL(src.url).hostname}`);
        progress += 5;
        updateProgress(progress);
      }

      if (!state.isStreaming) break;
      addActivity('analyze', 'pending', 'Analyzing findings...');
      await sleep(1000 + Math.random() * 500);
      addActivity('analyze', 'complete', `Depth ${depth} analysis: Identified ${2 + depth} key insights and ${Math.max(0, 3 - depth)} remaining gaps`);
      progress += 10;
      updateProgress(progress);
    }

    if (!state.isStreaming) {
      dom.researchProgress.style.display = 'none';
      return;
    }

    addActivity('synthesis', 'pending', 'Preparing final comprehensive analysis...');
    await sleep(1500);
    updateProgress(95);
    addActivity('synthesis', 'complete', 'Research completed');
    updateProgress(100);

    const response = generateDeepResearchResponse(query);
    const msgEl = addMessage('assistant', '', { streaming: true });
    await streamText(msgEl, response);

    setTimeout(() => {
      dom.researchProgress.style.display = 'none';
    }, 2000);
  }

  function updateProgress(percent) {
    dom.progressFill.style.width = percent + '%';
    dom.progressPercent.textContent = Math.round(percent) + '%';
  }

  async function streamText(msgEl, fullText) {
    let current = '';
    const words = fullText.split(' ');

    for (let i = 0; i < words.length; i++) {
      if (!state.isStreaming) break;
      current += (i > 0 ? ' ' : '') + words[i];
      updateMessageContent(msgEl, current, i < words.length - 1);
      await sleep(15 + Math.random() * 25);
    }

    updateMessageContent(msgEl, current, false);
  }

  // ============================================
  // ACTIVITY & SOURCES (SVG icons, no emojis)
  // ============================================
  function addActivity(type, status, message) {
    const item = document.createElement('div');
    item.className = 'activity-item';

    const icon = ICONS[type] || ICONS.search;

    item.innerHTML = `
      <div class="activity-dot ${status}"></div>
      <div class="activity-info">
        <div class="activity-message">${icon} ${message}</div>
        <div class="activity-time">${new Date().toLocaleTimeString()}</div>
      </div>
    `;

    const emptyState = dom.activityFeed.querySelector('.activity-empty');
    if (emptyState) emptyState.remove();

    dom.activityFeed.insertBefore(item, dom.activityFeed.firstChild);
    state.activities.push({ type, status, message });

    $('#tab-activity')?.click();
  }

  function addSource(url, title) {
    const item = document.createElement('div');
    item.className = 'source-item';

    let hostname = 'unknown';
    try { hostname = new URL(url).hostname; } catch (e) {}

    const favicon = `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;

    item.innerHTML = `
      <a href="${url}" target="_blank" rel="noopener noreferrer" class="source-title">${title}</a>
      <div class="source-domain">
        <img src="${favicon}" alt="" class="source-favicon" onerror="this.style.display='none'">
        <span>${hostname}</span>
      </div>
    `;

    const emptyState = dom.sourcesFeed.querySelector('.sources-empty');
    if (emptyState) emptyState.remove();

    dom.sourcesFeed.insertBefore(item, dom.sourcesFeed.firstChild);
    state.sources.push({ url, title });
    dom.sourcesCount.textContent = state.sources.length;
  }

  // ============================================
  // CHAT HISTORY
  // ============================================
  function populateSampleHistory() {
    const today = [
      { title: 'Quantum computing breakthroughs 2024', id: 'chat-1' },
      { title: 'Compare GPT-4o vs Claude 3.5', id: 'chat-2' },
    ];
    const yesterday = [
      { title: 'Nuclear fusion commercial viability', id: 'chat-3' },
      { title: 'Cloud GPU pricing comparison', id: 'chat-4' },
    ];
    const week = [
      { title: 'Latest advances in robotics', id: 'chat-5' },
      { title: 'CRISPR gene therapy updates', id: 'chat-6' },
      { title: 'AI regulation landscape', id: 'chat-7' },
    ];

    renderHistory('#history-today', today);
    renderHistory('#history-yesterday', yesterday);
    renderHistory('#history-week', week);
  }

  function renderHistory(containerSel, items) {
    const container = $(containerSel);
    if (!container) return;

    items.forEach((item) => {
      const el = document.createElement('div');
      el.className = 'history-item';
      el.dataset.chatId = item.id;
      el.innerHTML = `
        <span>${item.title}</span>
        <button class="history-delete" title="Delete" onclick="event.stopPropagation(); window.__app.deleteChat('${item.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      `;
      el.addEventListener('click', () => {
        showBackendError('Chat history loading requires backend integration. Local storage or API connection needed.');
        closeSidebarMobile();
      });
      container.appendChild(el);
    });
  }

  // ============================================
  // TOASTS (no emojis)
  // ============================================
  function showToast(message, type = 'info', duration = 4000) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
      error: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
      success: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
      info: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    };

    toast.innerHTML = `
      ${icons[type] || icons.info}
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="this.parentElement.classList.add('toast-exit'); setTimeout(() => this.parentElement.remove(), 200);">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    `;

    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 200);
    }, duration);
  }

  function showBackendError(detail) {
    showToast(
      `Backend not integrated \u2014 ${detail || 'This feature requires server-side implementation.'}`,
      'error',
      5000
    );
  }

  // ============================================
  // MOCK DATA GENERATORS
  // ============================================
  function generateMockSources(query, count = 5) {
    const domains = [
      { domain: 'arxiv.org', prefix: 'https://arxiv.org/abs/' },
      { domain: 'nature.com', prefix: 'https://www.nature.com/articles/' },
      { domain: 'techcrunch.com', prefix: 'https://techcrunch.com/2024/' },
      { domain: 'wired.com', prefix: 'https://www.wired.com/story/' },
      { domain: 'ieee.org', prefix: 'https://spectrum.ieee.org/' },
      { domain: 'mit.edu', prefix: 'https://news.mit.edu/2024/' },
      { domain: 'stanford.edu', prefix: 'https://hai.stanford.edu/news/' },
      { domain: 'reuters.com', prefix: 'https://www.reuters.com/technology/' },
    ];

    const keywords = query.toLowerCase().split(' ').filter((w) => w.length > 3).slice(0, 3);

    return domains.slice(0, count).map((d, i) => ({
      url: `${d.prefix}${keywords.join('-')}-${i + 1}`,
      title: `${capitalize(keywords.join(' '))} \u2014 ${['Latest Research', 'Comprehensive Analysis', 'Expert Review', 'Breaking Developments', 'In-Depth Study'][i % 5]} | ${d.domain}`,
    }));
  }

  function generateMockResponse(query) {
    return `Based on my search and analysis, here's what I found about **${query}**:

**Key Findings:**

1. **Recent Developments** \u2014 The landscape has seen significant advancement over the past year, with multiple research groups publishing breakthrough results. Several key papers highlight novel approaches that challenge conventional understanding.

2. **Technical Analysis** \u2014 Current state-of-the-art methods leverage a combination of advanced algorithms and large-scale data processing. The most promising approaches show a **3-5x improvement** in efficiency compared to previous baselines.

3. **Industry Impact** \u2014 Major technology companies have invested heavily in this area, with estimated R&D spending exceeding **$2.4 billion** globally. The commercial applications are rapidly expanding beyond initial use cases.

**Notable Sources:**
- Research papers from ArXiv and Nature confirm the accelerating pace of innovation
- Expert interviews indicate a consensus on the transformative potential
- Market analysis suggests strong growth trajectory through 2025-2027

**Limitations & Considerations:**
- Current benchmarks may not fully capture real-world performance
- Scalability remains an open challenge for several approaches
- Ethical and regulatory frameworks are still evolving

Would you like me to dive deeper into any specific aspect of this analysis, or shall I extract more detailed data from specific sources?`;
  }

  function generateDeepResearchResponse(query) {
    return `# Comprehensive Deep Research Analysis

## ${query}

### Executive Summary

After conducting an extensive multi-depth analysis spanning **${state.sources.length} sources** across academic papers, industry reports, and expert commentary, this report presents a comprehensive synthesis of the current state of knowledge.

---

### 1. Background & Context

The field has undergone a fundamental transformation over the past 18-24 months. What was once considered a theoretical possibility has rapidly materialized into practical applications with measurable real-world impact. The convergence of three key factors \u2014 advances in computational capability, availability of large-scale datasets, and algorithmic innovations \u2014 has created an unprecedented acceleration curve.

### 2. Current State of the Art

**2.1 Technical Landscape**

The most significant technical developments include:

- **Architecture Innovations** \u2014 Novel approaches have demonstrated **40-60% improvements** in efficiency while maintaining or exceeding previous accuracy benchmarks. The shift toward modular, composable architectures has enabled rapid iteration and customization.

- **Scaling Properties** \u2014 Research groups at Stanford, MIT, and DeepMind have independently confirmed that current methods exhibit favorable scaling laws, suggesting that continued investment in compute will yield proportional improvements in capability.

- **Integration Capabilities** \u2014 The ecosystem has matured significantly, with robust tooling and standardized interfaces enabling seamless integration with existing workflows and infrastructure.

**2.2 Key Players & Contributions**

| Organization | Key Contribution | Impact |
|---|---|---|
| DeepMind | Foundational architectures | High |
| OpenAI | Scaling & alignment | Very High |
| Anthropic | Safety frameworks | High |
| Academic Labs | Theoretical foundations | Critical |

### 3. Market & Industry Analysis

The total addressable market is projected to reach **$47.2 billion by 2027**, growing at a CAGR of 38.4%. Key verticals driving adoption include healthcare (28%), financial services (22%), and autonomous systems (18%).

Investment trends show a clear pattern of consolidation, with larger players acquiring specialized startups to accelerate their capabilities. The past year alone saw **$12.8 billion** in M&A activity within this sector.

### 4. Challenges & Open Questions

Despite remarkable progress, several significant challenges remain:

1. **Reproducibility** \u2014 Approximately 34% of published results lack sufficient detail for independent verification
2. **Energy Consumption** \u2014 Current methods require substantial computational resources, raising sustainability concerns
3. **Regulatory Uncertainty** \u2014 The evolving regulatory landscape creates planning challenges for organizations
4. **Talent Gap** \u2014 Demand for skilled practitioners significantly outpaces supply

### 5. Future Outlook

Based on current trajectories and expert consensus, we project:

- **Short-term (6-12 months)** \u2014 Incremental improvements in existing methods, broader adoption in enterprise settings
- **Medium-term (1-3 years)** \u2014 Breakthrough capabilities in reasoning and planning, new application domains
- **Long-term (3-5+ years)** \u2014 Potential paradigm shifts that could fundamentally alter the competitive landscape

### 6. Recommendations

For stakeholders looking to engage with this domain, we recommend:

1. **Start with well-defined use cases** that have clear ROI metrics
2. **Invest in data infrastructure** as the foundation for future capabilities
3. **Build internal expertise** while maintaining strategic advisor relationships
4. **Monitor regulatory developments** and engage with policy discussions proactively
5. **Adopt an iterative approach** that allows for rapid learning and adjustment

---

*This analysis was synthesized from ${state.sources.length} sources across ${state.activities.filter((a) => a.type === 'search').length} search queries and ${state.activities.filter((a) => a.type === 'extract').length} data extractions. For the most current information, consider verifying key claims against primary sources.*`;
  }

  function getSubTopic(query, depth) {
    const subtopics = [
      query,
      `${query} recent developments 2024`,
      `${query} technical analysis and benchmarks`,
      `${query} industry impact and market size`,
      `${query} future outlook and expert predictions`,
      `${query} challenges and limitations`,
    ];
    return subtopics[depth % subtopics.length];
  }

  // ============================================
  // SEND MESSAGE
  // ============================================
  function sendMessage() {
    const text = dom.chatInput.value.trim();
    if (!text || state.isStreaming) return;

    addMessage('user', text);

    dom.chatInput.value = '';
    dom.chatInput.style.height = 'auto';
    dom.btnSend.disabled = true;

    addToHistory(text);

    showToast('Running simulated response \u2014 Backend system not integrated. Connect your AI provider to enable real responses.', 'info', 6000);

    simulateResponse(text);
  }

  function addToHistory(text) {
    const title = text.length > 40 ? text.slice(0, 40) + '...' : text;
    const el = document.createElement('div');
    el.className = 'history-item active';
    const id = 'chat-' + Date.now();
    el.dataset.chatId = id;
    el.innerHTML = `
      <span>${title}</span>
      <button class="history-delete" title="Delete" onclick="event.stopPropagation(); window.__app.deleteChat('${id}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
      </button>
    `;

    $$('.history-item').forEach((item) => item.classList.remove('active'));

    const todayContainer = $('#history-today');
    todayContainer.insertBefore(el, todayContainer.firstChild);
  }

  function stopStreaming() {
    state.isStreaming = false;
    dom.btnSend.style.display = 'flex';
    dom.btnStop.style.display = 'none';
    dom.btnSend.disabled = dom.chatInput.value.trim().length === 0;

    $$('.streaming-cursor').forEach((el) => {
      el.classList.remove('streaming-cursor');
    });

    $$('.tool-call').forEach((el) => el.remove());
  }

  function newChat() {
    state.messages = [];
    state.activities = [];
    state.sources = [];
    state.isStreaming = false;
    state.currentChat = null;

    dom.messagesList.innerHTML = '';
    dom.activityFeed.innerHTML = `
      <div class="activity-empty">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.3"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
        <p>Research activity will appear here</p>
      </div>`;
    dom.sourcesFeed.innerHTML = `
      <div class="sources-empty">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.3"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        <p>Discovered sources will appear here</p>
      </div>`;
    dom.sourcesCount.textContent = '0';
    dom.researchProgress.style.display = 'none';

    showWelcome();
    toggleResearchPanel(false);

    $$('.history-item').forEach((item) => item.classList.remove('active'));
    dom.chatInput.focus();

    dom.btnSend.style.display = 'flex';
    dom.btnStop.style.display = 'none';
  }

  // ============================================
  // UTILITY
  // ============================================
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function capitalize(str) {
    return str.replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function copyMessage(btn) {
    const msgBody = btn.closest('.message-body');
    const content = msgBody?.querySelector('.message-content')?.textContent || '';
    navigator.clipboard.writeText(content).then(() => {
      showToast('Copied to clipboard!', 'success', 2000);
    }).catch(() => {
      showToast('Failed to copy text.', 'error', 3000);
    });
  }

  function deleteChat(chatId) {
    showBackendError('Chat deletion requires backend integration. Database connection needed.');
    const el = $(`.history-item[data-chat-id="${chatId}"]`);
    if (el) {
      el.style.opacity = '0.5';
      setTimeout(() => el.style.opacity = '1', 1500);
    }
  }

  // ============================================
  // EVENT LISTENERS
  // ============================================
  function setupEventListeners() {
    // Sidebar toggle
    $('#btn-sidebar-toggle')?.addEventListener('click', toggleSidebar);
    dom.sidebarOverlay?.addEventListener('click', closeSidebarMobile);

    // New chat
    $('#btn-new-chat')?.addEventListener('click', () => { newChat(); closeSidebarMobile(); });
    $('#btn-new-chat-header')?.addEventListener('click', newChat);
    $('#brand-home')?.addEventListener('click', (e) => { e.preventDefault(); newChat(); closeSidebarMobile(); });

    // Theme toggle
    $('#btn-theme-toggle')?.addEventListener('click', toggleTheme);

    // Research panel
    $('#btn-close-research')?.addEventListener('click', () => toggleResearchPanel(false));

    // Model selectors (click handlers for opening)
    setupDropdown('btn-router-model', 'dropdown-router-model');
    setupDropdown('btn-reasoning-model', 'dropdown-reasoning-model');
    setupDropdown('btn-visibility', 'dropdown-visibility');

    // Settings modal
    $('#btn-settings')?.addEventListener('click', openSettings);
    $('#btn-close-settings')?.addEventListener('click', closeSettings);
    $('#btn-save-keys')?.addEventListener('click', closeSettings);
    dom.settingsModal?.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) closeSettings();
    });

    // Add custom provider
    $('#btn-add-provider')?.addEventListener('click', () => {
      const name = prompt('Enter provider name (e.g., "Mistral AI", "Groq"):');
      if (name && name.trim()) {
        addCustomProvider(name.trim());
        renderProviderList();
        rebuildModelDropdowns();
      }
    });

    // Research tabs
    setupResearchTabs();

    // Mode toggle
    $$('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setSearchMode(btn.dataset.mode));
    });

    // Chat input
    dom.chatInput?.addEventListener('input', autoResizeTextarea);
    dom.chatInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    // Send / Stop buttons
    dom.btnSend?.addEventListener('click', sendMessage);
    dom.btnStop?.addEventListener('click', stopStreaming);

    // Attach button
    $('#btn-attach')?.addEventListener('click', () => {
      showBackendError('File upload requires storage backend integration.');
    });

    // Suggested actions
    $$('.suggestion-card').forEach((card) => {
      card.addEventListener('click', () => {
        const query = card.dataset.query;
        dom.chatInput.value = query;
        autoResizeTextarea();

        if (query.toLowerCase().includes('deep research')) {
          setSearchMode('deep-research');
        }

        sendMessage();
      });
    });

    // Close dropdowns on outside click
    document.addEventListener('click', () => {
      $$('.selector-dropdown.open').forEach((d) => d.classList.remove('open'));
    });

    // Window resize
    window.addEventListener('resize', () => {
      updateModeIndicator();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        dom.chatInput?.focus();
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'N') {
        e.preventDefault();
        newChat();
      }
      if (e.key === 'Escape') {
        if (dom.settingsModal.classList.contains('open')) {
          closeSettings();
        } else if (state.researchPanelOpen) {
          toggleResearchPanel(false);
        }
      }
    });
  }

  // ============================================
  // PUBLIC API
  // ============================================
  window.__app = {
    copyMessage,
    deleteChat,
    showBackendError,
  };

  // ============================================
  // BOOT
  // ============================================
  document.addEventListener('DOMContentLoaded', init);
})();
