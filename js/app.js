/**
 * Deep Agentic Research — Frontend Application
 * ============================================
 * UI state, provider configuration, and the streaming research client that
 * talks to the backend API over Server-Sent Events.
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
      models: 'GPT-4o, GPT-4o Mini, o3-mini',
      modelList: [
        { value: 'gpt-4o', label: 'GPT-4o', type: 'router' },
        { value: 'gpt-4o-mini', label: 'GPT-4o Mini', type: 'router' },
        { value: 'o3-mini', label: 'o3-mini', type: 'reasoning' },
      ],
      removable: false,
    },
    {
      id: 'google',
      name: 'Google (Gemini)',
      logo: 'G',
      logoClass: 'google',
      placeholder: 'AIza...',
      models: 'Gemini 3.6 Flash, Gemini 2.5 Pro',
      modelList: [
        { value: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash', type: 'router' },
        { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', type: 'router' },
      ],
      removable: false,
    },
    {
      id: 'anthropic',
      name: 'Anthropic',
      logo: 'A',
      logoClass: 'anthropic',
      placeholder: 'sk-ant-...',
      models: 'Claude Opus 4.8, Sonnet 5, Haiku 4.5',
      modelList: [
        { value: 'claude-opus-4-8', label: 'Claude Opus 4.8', type: 'reasoning' },
        { value: 'claude-sonnet-5', label: 'Claude Sonnet 5', type: 'router' },
        { value: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', type: 'router' },
      ],
      removable: false,
    },
    {
      id: 'deepseek',
      name: 'DeepSeek',
      logo: 'DS',
      logoClass: 'deepseek',
      placeholder: 'sk-...',
      models: 'DeepSeek V3, DeepSeek R1',
      modelList: [
        { value: 'deepseek-chat', label: 'DeepSeek V3', type: 'router' },
        { value: 'deepseek-reasoner', label: 'DeepSeek R1', type: 'reasoning' },
      ],
      removable: false,
    },
    {
      id: 'together',
      name: 'Together AI',
      logo: 'TG',
      logoClass: 'together',
      placeholder: 'tg-...',
      models: 'Llama 3.3 70B, Qwen 2.5 72B',
      modelList: [
        { value: 'meta-llama/Llama-3.3-70B-Instruct-Turbo', label: 'Llama 3.3 70B', type: 'router' },
        { value: 'Qwen/Qwen2.5-72B-Instruct-Turbo', label: 'Qwen 2.5 72B', type: 'router' },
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
    {
      id: 'groq',
      name: 'Groq',
      logo: 'GQ',
      logoClass: 'groq',
      placeholder: 'gsk_...',
      models: 'Llama 3.3 70B, Llama 3.1 8B (very fast)',
      modelList: [
        { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B (Groq)', type: 'router' },
        { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B (Groq)', type: 'router' },
      ],
      removable: false,
    },
    {
      id: 'ollama',
      name: 'Local (Ollama)',
      logo: 'OL',
      logoClass: 'ollama',
      placeholder: 'No key needed. Run ollama serve',
      keyless: true,
      models: 'Any locally pulled model',
      modelList: [
        { value: 'llama3.1', label: 'Llama 3.1 (local)', type: 'router' },
        { value: 'phi4-mini-reasoning:latest', label: 'Phi-4 Mini Reasoning (local)', type: 'reasoning' },
        { value: 'qwen2.5', label: 'Qwen 2.5 (local)', type: 'router' },
      ],
      removable: false,
    },
    {
      id: 'tavily',
      name: 'Tavily (Web Search)',
      logo: 'TV',
      logoClass: 'tavily',
      placeholder: 'tvly-...',
      models: 'Powers web search for research',
      search: true, // not an LLM — excluded from model dropdowns
      modelList: [],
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
    abortController: null,
    serverProviders: [], // providers the host has keys for (usable without a client key)
    serverSearch: false, // host has a Tavily key
    freeRemaining: null, // free messages left on host keys (null = unlimited / own key)
    freeLimit: null,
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
    refreshHistory();
    loadServerConfig();
    updateModeIndicator();
    rebuildModelDropdowns();
    dom.chatInput.focus();
  }

  // Ask the server which providers it has keys for. When the host supplies a
  // key (e.g. a free Gemini key), visitors can use the app with no setup: the
  // matching models become selectable and one is chosen by default.
  async function loadServerConfig() {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) return;
      const cfg = await res.json();
      state.serverProviders = Array.isArray(cfg.serverProviders) ? cfg.serverProviders : [];
      state.serverSearch = !!cfg.search;
      state.freeLimit = cfg.freeLimit ?? null;
      state.freeRemaining = cfg.freeRemaining ?? null;
    } catch {
      return;
    }
    applyServerDefaults();
    rebuildModelDropdowns();
    updateFreeQuota();
  }

  // Show a small "N free messages left" note when the visitor is relying on a
  // host-provided key (they haven't set their own for the selected provider).
  function updateFreeQuota() {
    const el = $('#free-quota');
    if (!el) return;
    const selected = getSelectedModel();
    const usingOwnKey = selected && getApiKey(selected.provider);
    const show = state.freeRemaining !== null && !usingOwnKey && state.serverProviders.length > 0;
    if (!show) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    if (state.freeRemaining > 0) {
      el.classList.remove('exhausted');
      el.textContent = `${state.freeRemaining} free ${state.freeRemaining === 1 ? 'message' : 'messages'} left`;
    } else {
      el.classList.add('exhausted');
      el.textContent = 'Free messages used — add your own key in Settings';
    }
  }

  // If nothing usable is selected but the host provides a key, pick a sensible
  // default model from a host-backed provider.
  function applyServerDefaults() {
    if (!state.serverProviders.length || getSelectedModel()) return;
    const order = ['groq', 'google', 'openai', 'anthropic', 'openrouter', 'deepseek', 'together'];
    for (const id of order.filter((p) => state.serverProviders.includes(p))) {
      const provider = state.providers.find((p) => p.id === id);
      const model = (provider?.modelList || []).find((m) => m.type === 'router') || provider?.modelList?.[0];
      if (model) {
        state.selectedRouterModel = model.value;
        const btn = document.getElementById('btn-router-model');
        btn?.querySelector('.selector-value') && (btn.querySelector('.selector-value').textContent = model.label);
        return;
      }
    }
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
    updateFreeQuota();
    showToast('API key settings saved.', 'success', 2000);
  }

  function renderProviderList() {
    dom.providerList.innerHTML = '';

    state.providers.forEach((provider) => {
      const key = getApiKey(provider.id);
      const serverBacked = state.serverProviders.includes(provider.id);
      const isConfigured = provider.keyless || !!key || serverBacked;
      const statusLabel = provider.keyless
        ? 'Local'
        : serverBacked && !key
        ? 'Host key'
        : isConfigured
        ? 'Active'
        : 'Not set';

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
            ${statusLabel}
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

    // Collect models from configured providers (or all if none configured).
    // Search-only providers (Tavily) never contribute models; keyless
    // providers (local Ollama) count as configured without a key.
    const usableProviders = state.providers.filter((p) => !p.search);
    const configuredProviders = usableProviders.filter(
      (p) => p.keyless || getApiKey(p.id) || state.serverProviders.includes(p.id)
    );
    const sourceProviders = configuredProviders.length > 0 ? configuredProviders : usableProviders;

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
        updateFreeQuota();

        // Check if provider is configured
        const provider = state.providers.find((p) => (p.modelList || []).some((m) => m.value === value));
        if (provider && !provider.keyless && !getApiKey(provider.id) && !state.serverProviders.includes(provider.id)) {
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
        <div class="${contentClass}">${role === 'user' ? formatContent(content) : ''}</div>
        ${role === 'assistant' ? `
        <div class="message-actions">
          <button class="message-action-btn" title="Copy" onclick="window.__app.copyMessage(this)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </button>
          <button class="message-action-btn" title="Thumbs up" onclick="window.__app.showFeatureUnavailable('Feedback voting isn\u2019t wired up yet.')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>
          </button>
          <button class="message-action-btn" title="Thumbs down" onclick="window.__app.showFeatureUnavailable('Feedback voting isn\u2019t wired up yet.')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>
          </button>
        </div>
        ` : ''}
      </div>
    `;

    dom.messagesList.appendChild(msg);
    if (role === 'assistant') {
      renderAssistantContent(msg.querySelector('.message-content'), content, !!options.streaming);
    }
    scrollToBottom();
    state.messages.push({ role, content });
    return msg;
  }

  function updateMessageContent(msgEl, content, streaming = false) {
    const contentEl = msgEl.querySelector('.message-content');
    if (contentEl) {
      renderAssistantContent(contentEl, content, streaming);
      contentEl.className = streaming ? 'message-content streaming-cursor' : 'message-content';
    }
    scrollToBottom();
  }

  // Some models (reasoning models especially) narrate their thinking inside
  // <think>…</think> before the actual answer. Pull that out so it can live in
  // a collapsible block instead of cluttering the response.
  function splitReasoning(text) {
    const open = text.match(/<(think|thinking)>/i);
    if (!open) return { reasoning: '', answer: text };

    const tag = open[1];
    const start = open.index;
    const rest = text.slice(start + open[0].length);
    const closeRe = new RegExp(`</${tag}>`, 'i');
    const closeAt = rest.search(closeRe);

    if (closeAt === -1) {
      // Still streaming inside the thinking block.
      return { reasoning: rest.trim(), answer: text.slice(0, start).trim() };
    }
    const reasoning = rest.slice(0, closeAt);
    const after = rest.slice(closeAt).replace(closeRe, '');
    return { reasoning: reasoning.trim(), answer: (text.slice(0, start) + after).trim() };
  }

  // Renders an assistant turn into a stable two-part structure (a collapsible
  // reasoning block + the answer) so the DOM can be updated in place on every
  // streamed token without losing the reader's expand/collapse state.
  function renderAssistantContent(contentEl, text, streaming) {
    const { reasoning, answer } = splitReasoning(text);

    let answerBody = contentEl.querySelector(':scope > .answer-body');
    let details = contentEl.querySelector(':scope > .reasoning-block');
    if (!answerBody) {
      contentEl.innerHTML = '';
      details = document.createElement('details');
      details.className = 'reasoning-block';
      details.innerHTML =
        '<summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.663 17h4.673M12 3v1M12 3a6 6 0 0 0-3.6 10.8c.6.45.9 1.2.9 1.95V16h5.4v-.25c0-.75.3-1.5.9-1.95A6 6 0 0 0 12 3z"/></svg><span>Model reasoning</span></summary><div class="reasoning-body"></div>';
      answerBody = document.createElement('div');
      answerBody.className = 'answer-body';
      contentEl.appendChild(details);
      contentEl.appendChild(answerBody);
    }

    if (reasoning) {
      details.style.display = '';
      details.querySelector('.reasoning-body').textContent = reasoning;
      // Keep it open while the thinking is streaming and nothing else has
      // arrived yet; tuck it away once the answer lands or the turn finishes.
      if (streaming && !answer) details.open = true;
      else if (!streaming) details.open = false;
    } else {
      details.style.display = 'none';
    }

    answerBody.innerHTML = formatContent(answer);
  }

  // Compact Markdown renderer. Model output is untrusted, so everything is
  // HTML-escaped first and only a known set of inline/block constructs are
  // then re-introduced — no raw HTML from the model ever reaches the DOM.
  function escapeHtml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderInline(text) {
    return escapeHtml(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
      // [text](http…): only http(s) links, rendered safely in a new tab.
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      // [1], [2]… become clickable chips that jump to the matching source.
      .replace(/\[(\d{1,3})\]/g,
        '<sup class="citation" data-ref="$1" role="button" tabindex="0" title="Jump to source $1">$1</sup>');
  }

  // Parse a GitHub-style pipe table starting at lines[i]; returns HTML and how
  // many lines were consumed, or null if it isn't a table.
  function parseTable(lines, i) {
    const header = lines[i];
    const divider = lines[i + 1];
    if (!header || !/\|/.test(header)) return null;
    if (!divider || !/^\s*\|?[\s:|-]+\|?\s*$/.test(divider) || !/-/.test(divider)) return null;

    const cells = (row) => row.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
    const heads = cells(header);
    const rows = [];
    let n = i + 2;
    while (n < lines.length && /\|/.test(lines[n]) && lines[n].trim() !== '') {
      rows.push(cells(lines[n]));
      n++;
    }

    const thead = `<thead><tr>${heads.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
    const tbody = `<tbody>${rows
      .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
      .join('')}</tbody>`;
    return { html: `<div class="table-wrap"><table>${thead}${tbody}</table></div>`, consumed: n - i };
  }

  function formatContent(text) {
    const lines = text.split('\n');
    const html = [];
    let inCode = false;
    let codeBuf = [];
    let listType = null; // 'ul' | 'ol'

    const closeList = () => {
      if (listType) { html.push(`</${listType}>`); listType = null; }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const fence = line.match(/^```/);
      if (fence) {
        if (inCode) { html.push(`<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`); codeBuf = []; inCode = false; }
        else { closeList(); inCode = true; }
        continue;
      }
      if (inCode) { codeBuf.push(line); continue; }

      if (/\|/.test(line)) {
        const table = parseTable(lines, i);
        if (table) { closeList(); html.push(table.html); i += table.consumed - 1; continue; }
      }

      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) { closeList(); const l = heading[1].length; html.push(`<h${l}>${renderInline(heading[2])}</h${l}>`); continue; }

      if (/^\s*([-*])\s+/.test(line)) {
        if (listType !== 'ul') { closeList(); html.push('<ul>'); listType = 'ul'; }
        html.push(`<li>${renderInline(line.replace(/^\s*[-*]\s+/, ''))}</li>`);
        continue;
      }
      if (/^\s*\d+\.\s+/.test(line)) {
        if (listType !== 'ol') { closeList(); html.push('<ol>'); listType = 'ol'; }
        html.push(`<li>${renderInline(line.replace(/^\s*\d+\.\s+/, ''))}</li>`);
        continue;
      }

      if (/^\s*>\s?/.test(line)) { closeList(); html.push(`<blockquote>${renderInline(line.replace(/^\s*>\s?/, ''))}</blockquote>`); continue; }
      if (/^\s*(---|\*\*\*)\s*$/.test(line)) { closeList(); html.push('<hr>'); continue; }

      if (line.trim() === '') { closeList(); continue; }

      closeList();
      html.push(`<p>${renderInline(line)}</p>`);
    }
    if (inCode) html.push(`<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
    closeList();
    return html.join('');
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
  // RESEARCH FLOW (backend-driven, SSE)
  // ============================================
  async function runResearch(query) {
    if (state.isStreaming) return;

    const model = getSelectedModel();
    if (!model) {
      showToast('Select a model with an API key configured, or choose Local (Ollama).', 'error', 5000);
      return;
    }

    state.isStreaming = true;
    dom.btnSend.style.display = 'none';
    dom.btnStop.style.display = 'flex';

    toggleResearchPanel(true);
    const toolEl = addToolCall(state.searchMode === 'deep-research' ? 'Researching…' : 'Searching…');

    if (state.searchMode === 'deep-research') {
      dom.researchProgress.style.display = '';
      updateProgress(0);
    }

    // The assistant bubble is created lazily on the first text token so the
    // activity feed leads while sources are still being gathered.
    let msgEl = null;
    let answer = '';
    const controller = new AbortController();
    state.abortController = controller;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-provider-keys': JSON.stringify(state.apiKeys),
        },
        body: JSON.stringify({
          chatId: state.currentChat,
          message: query,
          mode: state.searchMode,
          provider: model.provider,
          model: model.value,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (res.status === 429 && err.limitReached) {
          state.freeRemaining = 0;
          updateFreeQuota();
        }
        throw new Error(err.error || `Request failed (${res.status})`);
      }

      for await (const { event, data } of parseEventStream(res.body)) {
        switch (event) {
          case 'start':
            state.currentChat = data.chatId;
            if (data.freeRemaining !== null && data.freeRemaining !== undefined) {
              state.freeRemaining = data.freeRemaining;
              updateFreeQuota();
            }
            break;
          case 'activity':
            addActivity(data.type, data.status, data.message);
            break;
          case 'source':
            addSource(data.url, data.title);
            break;
          case 'progress':
            if (data.depth) dom.progressDepthText.textContent = `Depth ${data.depth} / ${data.maxDepth}`;
            updateProgress(data.percent);
            break;
          case 'text-delta':
            if (!msgEl) {
              removeToolCall(toolEl);
              msgEl = addMessage('assistant', '', { streaming: true });
            }
            answer += data.delta;
            updateMessageContent(msgEl, answer, true);
            break;
          case 'done':
            state.currentChat = data.chatId;
            break;
          case 'error':
            if (!msgEl) msgEl = addMessage('assistant', '', {});
            showToast(data.message, 'error', 6000);
            break;
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        showToast(err.message || 'Research failed. Check the server and your API key.', 'error', 6000);
      }
    } finally {
      removeToolCall(toolEl);
      if (msgEl) updateMessageContent(msgEl, answer, false);
      finishStreaming();
      refreshHistory();
    }
  }

  function finishStreaming() {
    state.isStreaming = false;
    state.abortController = null;
    dom.btnSend.style.display = 'flex';
    dom.btnStop.style.display = 'none';
    dom.btnSend.disabled = dom.chatInput.value.trim().length === 0;
    $$('.streaming-cursor').forEach((el) => el.classList.remove('streaming-cursor'));
    setTimeout(() => {
      if (!state.isStreaming) dom.researchProgress.style.display = 'none';
    }, 1500);
  }

  function updateProgress(percent) {
    dom.progressFill.style.width = percent + '%';
    dom.progressPercent.textContent = Math.round(percent) + '%';
  }

  // Resolve the model to run. Prefer the Router Model selection; if its
  // provider has no key configured, fall back to the Reasoning Model so the
  // app uses whichever provider the user has actually set up (including a
  // keyless local one).
  function resolveModel(modelValue) {
    for (const provider of state.providers) {
      const match = (provider.modelList || []).find((m) => m.value === modelValue);
      if (match) {
        const usable =
          provider.keyless || !!getApiKey(provider.id) || state.serverProviders.includes(provider.id);
        return { provider: provider.id, value: match.value, usable };
      }
    }
    return null;
  }

  function getSelectedModel() {
    const router = resolveModel(state.selectedRouterModel);
    if (router && router.usable) return router;
    const reasoning = resolveModel(state.selectedReasoningModel);
    if (reasoning && reasoning.usable) return reasoning;
    return null;
  }

  // Parse a fetch ReadableStream of Server-Sent Events into {event, data}.
  async function* parseEventStream(body) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let sep;
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        const raw = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);

        let event = 'message';
        let dataLine = '';
        for (const line of raw.split('\n')) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          else if (line.startsWith('data:')) dataLine += line.slice(5).trim();
        }
        if (!dataLine) continue;
        try {
          yield { event, data: JSON.parse(dataLine) };
        } catch {
          /* skip malformed frame */
        }
      }
    }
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
    // Number sources in discovery order so inline citations ([1], [2]…) line
    // up with the reference list.
    const index = state.sources.length + 1;

    const item = document.createElement('div');
    item.className = 'source-item';
    item.dataset.index = String(index);

    let hostname = 'unknown';
    try { hostname = new URL(url).hostname; } catch (e) {}

    const favicon = `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;

    item.innerHTML = `
      <div class="source-index">${index}</div>
      <div class="source-main">
        <a href="${url}" target="_blank" rel="noopener noreferrer" class="source-title">${title}</a>
        <div class="source-domain">
          <img src="${favicon}" alt="" class="source-favicon" onerror="this.style.display='none'">
          <span>${hostname}</span>
        </div>
      </div>
    `;

    const emptyState = dom.sourcesFeed.querySelector('.sources-empty');
    if (emptyState) emptyState.remove();

    dom.sourcesFeed.appendChild(item);
    state.sources.push({ url, title });
    dom.sourcesCount.textContent = state.sources.length;
  }

  // Clicking an inline citation opens the Sources tab and flashes the matching
  // reference.
  function focusSource(index) {
    toggleResearchPanel(true);
    $('#tab-sources')?.click();
    const item = dom.sourcesFeed.querySelector(`.source-item[data-index="${index}"]`);
    if (!item) return;
    item.scrollIntoView({ behavior: 'smooth', block: 'center' });
    item.classList.remove('source-flash');
    // Re-trigger the animation.
    void item.offsetWidth;
    item.classList.add('source-flash');
  }

  // ============================================
  // CHAT HISTORY (backend-driven)
  // ============================================
  async function refreshHistory() {
    let chats = [];
    try {
      const res = await fetch('/api/chats');
      if (res.ok) chats = (await res.json()).chats || [];
    } catch {
      return; // server unreachable — leave the sidebar as-is
    }

    const buckets = { today: [], yesterday: [], week: [] };
    const startOfToday = new Date().setHours(0, 0, 0, 0);
    const startOfYesterday = startOfToday - 86400000;
    const startOfWeek = startOfToday - 6 * 86400000;

    for (const chat of chats) {
      if (chat.updated_at >= startOfToday) buckets.today.push(chat);
      else if (chat.updated_at >= startOfYesterday) buckets.yesterday.push(chat);
      else if (chat.updated_at >= startOfWeek) buckets.week.push(chat);
    }

    renderHistory('#history-today', buckets.today);
    renderHistory('#history-yesterday', buckets.yesterday);
    renderHistory('#history-week', buckets.week);
  }

  function renderHistory(containerSel, items) {
    const container = $(containerSel);
    if (!container) return;
    container.innerHTML = '';

    items.forEach((item) => {
      const el = document.createElement('div');
      el.className = 'history-item' + (item.id === state.currentChat ? ' active' : '');
      el.dataset.chatId = item.id;
      const span = document.createElement('span');
      span.textContent = item.title;
      el.appendChild(span);

      const del = document.createElement('button');
      del.className = 'history-delete';
      del.title = 'Delete';
      del.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
      del.addEventListener('click', (e) => { e.stopPropagation(); deleteChat(item.id); });
      el.appendChild(del);

      el.addEventListener('click', () => { loadChat(item.id); closeSidebarMobile(); });
      container.appendChild(el);
    });
  }

  async function loadChat(chatId) {
    if (state.isStreaming) return;
    let chat;
    try {
      const res = await fetch(`/api/chats/${chatId}`);
      if (!res.ok) throw new Error();
      chat = (await res.json()).chat;
    } catch {
      showToast('Could not load that conversation.', 'error', 4000);
      return;
    }

    // Reset the view, then replay the stored transcript and research trail.
    newChat();
    state.currentChat = chat.id;

    for (const m of chat.messages) {
      const el = addMessage(m.role, m.content, {});
      if (m.role === 'assistant') {
        (m.activities || []).forEach((a) => addActivity(a.type, a.status, a.message));
        (m.sources || []).forEach((s) => addSource(s.url, s.title));
      }
      void el;
    }
    if (chat.messages.some((m) => m.role === 'assistant' && (m.sources?.length || m.activities?.length))) {
      toggleResearchPanel(true);
    }

    $$('.history-item').forEach((item) => item.classList.toggle('active', item.dataset.chatId === chatId));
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

  function showFeatureUnavailable(detail) {
    showToast(detail || 'That feature isn\u2019t available yet.', 'info', 4000);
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

    runResearch(text);
  }

  function stopStreaming() {
    if (state.abortController) state.abortController.abort();
    $$('.tool-call').forEach((el) => el.remove());
    finishStreaming();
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
  function copyMessage(btn) {
    const msgBody = btn.closest('.message-body');
    // Copy just the answer, not the collapsed reasoning.
    const answer = msgBody?.querySelector('.answer-body');
    const content = (answer || msgBody?.querySelector('.message-content'))?.textContent || '';
    navigator.clipboard.writeText(content).then(() => {
      showToast('Copied to clipboard!', 'success', 2000);
    }).catch(() => {
      showToast('Failed to copy text.', 'error', 3000);
    });
  }

  async function deleteChat(chatId) {
    const el = $(`.history-item[data-chat-id="${chatId}"]`);
    if (el) el.style.opacity = '0.4';
    try {
      await fetch(`/api/chats/${chatId}`, { method: 'DELETE' });
    } catch {
      showToast('Could not delete the conversation.', 'error', 4000);
      if (el) el.style.opacity = '1';
      return;
    }
    if (chatId === state.currentChat) newChat();
    refreshHistory();
  }

  // ============================================
  // EVENT LISTENERS
  // ============================================
  function setupEventListeners() {
    // Inline citation clicks (delegated) — jump to the cited source.
    dom.messagesList?.addEventListener('click', (e) => {
      const cite = e.target.closest('.citation');
      if (cite) focusSource(cite.dataset.ref);
    });
    dom.messagesList?.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('citation')) {
        e.preventDefault();
        focusSource(e.target.dataset.ref);
      }
    });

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
      showFeatureUnavailable('File attachments aren\u2019t supported yet.');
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
    showFeatureUnavailable,
  };

  // ============================================
  // BOOT
  // ============================================
  document.addEventListener('DOMContentLoaded', init);
})();
