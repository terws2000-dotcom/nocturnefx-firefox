(() => {
  'use strict';

  const STORAGE_KEYS = {
    engine: 'nocturnefx_engine',
    scope: 'nocturnefx_scope',
    userName: 'nocturnefx_username',
    city: 'nocturnefx_city',
    notes: 'nocturnefx_notes',
    activity: 'nocturnefx_activity',
    totalSearches: 'nocturnefx_total_searches',
    ecoMode: 'nocturnefx_eco'
  };

  let ecoMode = localStorage.getItem(STORAGE_KEYS.ecoMode) === '1';
  let rippleController = null;
  let clockIntervalId = null;

  const DEFAULT_CITY = 'Новосибирск';

  const ENGINES = [
    {
      id: 'google',
      name: 'Google',
      bang: '!g',
      placeholder: 'Искать в Google или ввести URL…',
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.47-1.76 4.31-5.27 4.31-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.13 14.68 3.2 12.17 3.2 7.11 3.2 3 7.31 3 12.52s4.11 9.32 9.17 9.32c5.3 0 8.81-3.73 8.81-8.98 0-.6-.06-1.06-.15-1.76Z"/></svg>`,
      scopes: [
        { id: 'web', label: 'Web', url: q => `https://www.google.com/search?q=${q}` },
        { id: 'images', label: 'Images', url: q => `https://www.google.com/search?tbm=isch&q=${q}` },
        { id: 'news', label: 'News', url: q => `https://www.google.com/search?tbm=nws&q=${q}` }
      ]
    },
    {
      id: 'github',
      name: 'GitHub',
      bang: '!gh',
      placeholder: 'Поиск репозиториев, кода, issues на GitHub…',
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>`,
      scopes: [
        { id: 'repositories', label: 'Repos', url: q => `https://github.com/search?q=${q}&type=repositories` },
        { id: 'code', label: 'Code', url: q => `https://github.com/search?q=${q}&type=code` },
        { id: 'issues', label: 'Issues', url: q => `https://github.com/search?q=${q}&type=issues` },
        { id: 'users', label: 'Users', url: q => `https://github.com/search?q=${q}&type=users` }
      ]
    },
    {
      id: 'youtube',
      name: 'YouTube',
      bang: '!yt',
      placeholder: 'Найти видео или канал на YouTube…',
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.12C19.54 3.55 12 3.55 12 3.55s-7.54 0-9.4.53A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.12c1.86.53 9.4.53 9.4.53s7.54 0 9.4-.53a3 3 0 0 0 2.1-2.12A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>`,
      scopes: [
        { id: 'all', label: 'All', url: q => `https://www.youtube.com/results?search_query=${q}` },
        { id: 'live', label: 'Live', url: q => `https://www.youtube.com/results?search_query=${q}&sp=EgJAAQ%253D%253D` },
        { id: 'hd', label: 'HD', url: q => `https://www.youtube.com/results?search_query=${q}&sp=EgIgAQ%253D%253D` }
      ]
    },
    {
      id: 'ddg',
      name: 'DuckDuckGo',
      bang: '!ddg',
      placeholder: 'Приватный поиск в DuckDuckGo…',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8.5 10.5c.8-1.2 2.2-1.8 3.5-1.5"/></svg>`,
      scopes: [
        { id: 'web', label: 'Web', url: q => `https://duckduckgo.com/?q=${q}` },
        { id: 'images', label: 'Images', url: q => `https://duckduckgo.com/?q=${q}&iax=images&ia=images` },
        { id: 'news', label: 'News', url: q => `https://duckduckgo.com/?q=${q}&iar=news&ia=news` }
      ]
    },
    {
      id: 'stackoverflow',
      name: 'StackOverflow',
      bang: '!so',
      placeholder: 'Искать вопросы и ответы на StackOverflow…',
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.36 20.2v-5.38h1.79V22H3.06v-7.18h1.79v5.38h12.51ZM6.8 18.4h8.95v-1.79H6.8v1.79Zm.21-3.9 8.77 1.83.37-1.75-8.77-1.83-.37 1.75Zm1.15-4.12 8.12 3.79.75-1.62-8.12-3.79-.75 1.62Zm2.26-3.9 6.89 5.73 1.14-1.38-6.89-5.73-1.14 1.38ZM14.87 2l-1.43 1.07 5.36 7.19 1.43-1.07L14.87 2Z"/></svg>`,
      scopes: [
        { id: 'relevance', label: 'Top', url: q => `https://stackoverflow.com/search?q=${q}` },
        { id: 'votes', label: 'Votes', url: q => `https://stackoverflow.com/search?tab=votes&q=${q}` },
        { id: 'newest', label: 'New', url: q => `https://stackoverflow.com/search?tab=newest&q=${q}` }
      ]
    },
    {
      id: 'mdn',
      name: 'MDN',
      bang: '!mdn',
      placeholder: 'Документация Web API, CSS, JS на MDN…',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5l5 7 5-7v14"/><path d="M18 5v14"/><path d="M18 12h3"/></svg>`,
      scopes: [
        { id: 'all', label: 'Docs', url: q => `https://developer.mozilla.org/en-US/search?q=${q}` },
        { id: 'ru', label: 'RU', url: q => `https://developer.mozilla.org/ru/search?q=${q}` }
      ]
    },
    {
      id: 'reddit',
      name: 'Reddit',
      bang: '!r',
      placeholder: 'Искать обсуждения на Reddit…',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="7"/><circle cx="9.5" cy="13.5" r="1" fill="currentColor"/><circle cx="14.5" cy="13.5" r="1" fill="currentColor"/><path d="M9.5 17c1.4 1 3.6 1 5 0"/><path d="m12 7 1.4-4 3.6.9"/><circle cx="18" cy="4.2" r="1.2"/></svg>`,
      scopes: [
        { id: 'posts', label: 'Posts', url: q => `https://www.reddit.com/search/?q=${q}` },
        { id: 'top', label: 'Top', url: q => `https://www.reddit.com/search/?q=${q}&sort=top` }
      ]
    },
    {
      id: 'wiki',
      name: 'Wiki',
      bang: '!w',
      placeholder: 'Искать статьи в Википедии…',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h4M17 6h4M5 6l4 12 3-7 3 7 4-12"/></svg>`,
      scopes: [
        { id: 'ru', label: 'RU', url: q => `https://ru.wikipedia.org/w/index.php?search=${q}` },
        { id: 'en', label: 'EN', url: q => `https://en.wikipedia.org/w/index.php?search=${q}` }
      ]
    },
    {
      id: 'ai',
      name: 'Perplexity',
      bang: '!ai',
      placeholder: 'Спросить у Perplexity AI…',
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/></svg>`,
      scopes: [
        { id: 'ask', label: 'AI', url: q => `https://www.perplexity.ai/search?q=${q}` }
      ]
    }
  ];

  // Animated SVG weather templates
  const WEATHER_SCENES = {
    clear: {
      label: 'Ясно',
      emoji: '☀️',
      svg: `<svg viewBox="0 0 64 64" fill="none">
        <g class="w-sun-rays" stroke="#ffd27d" stroke-width="2.6" stroke-linecap="round">
          <line x1="32" y1="6" x2="32" y2="12"/>
          <line x1="32" y1="52" x2="32" y2="58"/>
          <line x1="6" y1="32" x2="12" y2="32"/>
          <line x1="52" y1="32" x2="58" y2="32"/>
          <line x1="13.6" y1="13.6" x2="17.8" y2="17.8"/>
          <line x1="46.2" y1="46.2" x2="50.4" y2="50.4"/>
          <line x1="50.4" y1="13.6" x2="46.2" y2="17.8"/>
          <line x1="17.8" y1="46.2" x2="13.6" y2="50.4"/>
        </g>
        <circle class="w-sun-core" cx="32" cy="32" r="12.5" fill="url(#sunGrad)"/>
        <defs>
          <radialGradient id="sunGrad" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#fff0b8"/>
            <stop offset="55%" stop-color="#ffc85c"/>
            <stop offset="100%" stop-color="#f09235"/>
          </radialGradient>
        </defs>
      </svg>`
    },
    partly: {
      label: 'Переменная облачность',
      emoji: '⛅',
      svg: `<svg viewBox="0 0 64 64" fill="none">
        <g transform="translate(8,-6) scale(0.72)">
          <g class="w-sun-rays" stroke="#ffd27d" stroke-width="3" stroke-linecap="round">
            <line x1="32" y1="6" x2="32" y2="12"/>
            <line x1="52" y1="32" x2="58" y2="32"/>
            <line x1="50.4" y1="13.6" x2="46.2" y2="17.8"/>
            <line x1="13.6" y1="13.6" x2="17.8" y2="17.8"/>
          </g>
          <circle class="w-sun-core" cx="32" cy="32" r="12" fill="#ffc960"/>
        </g>
        <path class="w-cloud-main" d="M18 46h28a9 9 0 0 0 1.4-17.9A12 12 0 0 0 24 25.5 10.5 10.5 0 0 0 18 46Z" fill="url(#cloudGrad1)" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
        <defs>
          <linearGradient id="cloudGrad1" x1="18" y1="22" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#dce7fa"/>
            <stop offset="100%" stop-color="#7c93b8"/>
          </linearGradient>
        </defs>
      </svg>`
    },
    cloudy: {
      label: 'Облачно',
      emoji: '☁️',
      svg: `<svg viewBox="0 0 64 64" fill="none">
        <path class="w-cloud-back" d="M24 34h24a7 7 0 0 0 1-13.9A9.5 9.5 0 0 0 30.5 18 8 8 0 0 0 24 34Z" fill="#5e7294" opacity="0.72"/>
        <path class="w-cloud-main" d="M15 46h32a9.5 9.5 0 0 0 1.3-18.9A12.5 12.5 0 0 0 24 24.5 10.8 10.8 0 0 0 15 46Z" fill="url(#cloudGrad2)" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
        <defs>
          <linearGradient id="cloudGrad2" x1="16" y1="20" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#c9d8f0"/>
            <stop offset="100%" stop-color="#6b80a3"/>
          </linearGradient>
        </defs>
      </svg>`
    },
    fog: {
      label: 'Туман',
      emoji: '🌫️',
      svg: `<svg viewBox="0 0 64 64" fill="none">
        <path class="w-cloud-main" d="M17 34h28a8 8 0 0 0 1.1-15.9A10.5 10.5 0 0 0 25.5 16 9 9 0 0 0 17 34Z" fill="#9fb2cf" opacity="0.85"/>
        <line class="w-fog-line" x1="12" y1="41" x2="50" y2="41" stroke="#9ec4ff" stroke-width="3" stroke-linecap="round"/>
        <line class="w-fog-line l2" x1="16" y1="47" x2="46" y2="47" stroke="#7ea6e0" stroke-width="3" stroke-linecap="round"/>
        <line class="w-fog-line l3" x1="20" y1="53" x2="42" y2="53" stroke="#5e7db0" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },
    rain: {
      label: 'Дождь',
      emoji: '🌧️',
      svg: `<svg viewBox="0 0 64 64" fill="none">
        <path class="w-cloud-main" d="M15 37h32a8.5 8.5 0 0 0 1.2-16.9A11.5 11.5 0 0 0 25.5 17.5 10 10 0 0 0 15 37Z" fill="url(#rainCloud)" stroke="rgba(255,255,255,0.2)" stroke-width="1.2"/>
        <g stroke="#79b8ff" stroke-width="2.6" stroke-linecap="round">
          <line class="w-drop" x1="22" y1="41" x2="19" y2="49"/>
          <line class="w-drop d2" x1="31" y1="41" x2="28" y2="49"/>
          <line class="w-drop d3" x1="40" y1="41" x2="37" y2="49"/>
          <line class="w-drop d4" x1="47" y1="41" x2="44" y2="49"/>
        </g>
        <defs>
          <linearGradient id="rainCloud" x1="16" y1="15" x2="48" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#aec3e3"/>
            <stop offset="100%" stop-color="#52678a"/>
          </linearGradient>
        </defs>
      </svg>`
    },
    snow: {
      label: 'Снег',
      emoji: '❄️',
      svg: `<svg viewBox="0 0 64 64" fill="none">
        <path class="w-cloud-main" d="M15 36h32a8.5 8.5 0 0 0 1.2-16.9A11.5 11.5 0 0 0 25.5 16.5 10 10 0 0 0 15 36Z" fill="url(#snowCloud)" stroke="rgba(255,255,255,0.24)" stroke-width="1.2"/>
        <g fill="#dff0ff">
          <circle class="w-flake" cx="21" cy="43" r="2.6"/>
          <circle class="w-flake f2" cx="31" cy="41" r="2.2"/>
          <circle class="w-flake f3" cx="40" cy="44" r="2.6"/>
          <circle class="w-flake f4" cx="47" cy="41" r="2"/>
        </g>
        <defs>
          <linearGradient id="snowCloud" x1="16" y1="14" x2="48" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#dde9fa"/>
            <stop offset="100%" stop-color="#7c96bd"/>
          </linearGradient>
        </defs>
      </svg>`
    },
    storm: {
      label: 'Гроза',
      emoji: '⛈️',
      svg: `<svg viewBox="0 0 64 64" fill="none">
        <path class="w-cloud-main" d="M14 36h34a8.5 8.5 0 0 0 1.2-16.9A11.5 11.5 0 0 0 26 16.5 10 10 0 0 0 14 36Z" fill="url(#stormCloud)" stroke="rgba(255,255,255,0.18)" stroke-width="1.2"/>
        <polygon class="w-bolt" points="34,34 26,46 32,46 28,57 40,43 34,43" fill="#ffe169"/>
        <g stroke="#6aa7ff" stroke-width="2.2" stroke-linecap="round">
          <line class="w-drop" x1="20" y1="41" x2="17" y2="48"/>
          <line class="w-drop d3" x1="45" y1="41" x2="42" y2="48"/>
        </g>
        <defs>
          <linearGradient id="stormCloud" x1="15" y1="14" x2="48" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#7d90b3"/>
            <stop offset="100%" stop-color="#35425c"/>
          </linearGradient>
        </defs>
      </svg>`
    }
  };

  const DEMO_KEYS = ['clear', 'partly', 'cloudy', 'rain', 'snow', 'storm', 'fog'];

  function wmoToSceneKey(code) {
    if (code === 0) return 'clear';
    if (code === 1 || code === 2) return 'partly';
    if (code === 3) return 'cloudy';
    if (code === 45 || code === 48) return 'fog';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'storm';
    return 'cloudy';
  }

  // State: Google is always selected by default on each new tab; user switches manually
  let activeEngineId = 'google';

  let activeScopeMap = {};
  try {
    activeScopeMap = JSON.parse(localStorage.getItem(STORAGE_KEYS.scope) || '{}');
  } catch {
    activeScopeMap = {};
  }

  let userName = localStorage.getItem(STORAGE_KEYS.userName) || '';
  let currentCity = localStorage.getItem(STORAGE_KEYS.city) || DEFAULT_CITY;
  let demoIdx = -1;

  // DOM Elements
  const greetingText = document.getElementById('greetingText');
  const engineTabsEl = document.getElementById('engineTabs');
  const scopeGroupEl = document.getElementById('scopeGroup');
  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('searchInput');
  const activeEngineIcon = document.getElementById('activeEngineIcon');
  const bangHint = document.getElementById('bangHint');
  const heatmapGrid = document.getElementById('heatmapGrid');
  const statsSummary = document.getElementById('statsSummary');

  // Clock DOM
  const clockHours = document.getElementById('clockHours');
  const clockMinutes = document.getElementById('clockMinutes');
  const clockSeconds = document.getElementById('clockSeconds');
  const secProgress = document.getElementById('secProgress');
  const clockWeekday = document.getElementById('clockWeekday');
  const clockFullDate = document.getElementById('clockFullDate');
  const dayProgressPct = document.getElementById('dayProgressPct');
  const dayProgressFill = document.getElementById('dayProgressFill');

  // Weather DOM
  const weatherCityBtn = document.getElementById('weatherCityBtn');
  const weatherCityName = document.getElementById('weatherCityName');
  const weatherAnimStage = document.getElementById('weatherAnimStage');
  const weatherTemp = document.getElementById('weatherTemp');
  const weatherDesc = document.getElementById('weatherDesc');
  const weatherFeels = document.getElementById('weatherFeels');
  const weatherWind = document.getElementById('weatherWind');
  const weatherHumidity = document.getElementById('weatherHumidity');
  const weatherDemoBtn = document.getElementById('weatherDemoBtn');
  const weatherRefreshBtn = document.getElementById('weatherRefreshBtn');

  // Pomodoro, Notes, Markets DOM
  const pomoDisplay = document.getElementById('pomoDisplay');
  const pomoToggleBtn = document.getElementById('pomoToggleBtn');
  const pomoResetBtn = document.getElementById('pomoResetBtn');
  const pomoModeBtn = document.getElementById('pomoModeBtn');
  const pomoProgressFill = document.getElementById('pomoProgressFill');
  const quickNotesInput = document.getElementById('quickNotesInput');
  const notesStatus = document.getElementById('notesStatus');
  const marketRefreshBtn = document.getElementById('marketRefreshBtn');
  const rateUsdRub = document.getElementById('rateUsdRub');
  const rateEurRub = document.getElementById('rateEurRub');
  const rateBtcUsd = document.getElementById('rateBtcUsd');

  // Settings Modal DOM
  const settingsModal = document.getElementById('settingsModal');
  const settingsBtn = document.getElementById('settingsBtn');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const userNameInput = document.getElementById('userNameInput');
  const cityInput = document.getElementById('cityInput');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const resetDefaultsBtn = document.getElementById('resetDefaultsBtn');

  function getActiveEngine() {
    return ENGINES.find(e => e.id === activeEngineId) || ENGINES[0];
  }

  function getActiveScope(engine) {
    const savedId = activeScopeMap[engine.id];
    return engine.scopes.find(s => s.id === savedId) || engine.scopes[0];
  }

  function updateGreeting() {
    const suffix = userName.trim() ? `, ${userName.trim()}` : '';
    greetingText.textContent = `Куда дальше${suffix}?`;
  }

  // Live Clock Widget
  const RING_CIRCUMFERENCE = 2 * Math.PI * 16; // 100.53
  function updateClock() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();

    clockHours.textContent = String(h).padStart(2, '0');
    clockMinutes.textContent = String(m).padStart(2, '0');
    clockSeconds.textContent = String(s).padStart(2, '0');

    const offset = RING_CIRCUMFERENCE * (1 - s / 60);
    secProgress.style.strokeDashoffset = offset.toFixed(2);

    const weekday = now.toLocaleDateString('ru-RU', { weekday: 'long' });
    clockWeekday.textContent = weekday;

    const fullDate = now.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    clockFullDate.textContent = fullDate;

    const minsPassed = h * 60 + m;
    const pct = Math.round((minsPassed / 1440) * 100);
    dayProgressPct.textContent = `${pct}% дня`;
    dayProgressFill.style.width = `${pct}%`;
  }

  // Search Engine Tabs & Scopes
  function renderEngineTabs() {
    engineTabsEl.innerHTML = '';
    ENGINES.forEach((engine, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `engine-tab${engine.id === activeEngineId ? ' active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', engine.id === activeEngineId ? 'true' : 'false');
      btn.title = `${engine.name} (${engine.bang} · Alt+${idx + 1})`;
      btn.innerHTML = `${engine.icon}<span>${engine.name}</span>`;
      btn.addEventListener('click', () => selectEngine(engine.id, true));
      engineTabsEl.appendChild(btn);
    });
  }

  function renderScopes() {
    const engine = getActiveEngine();
    const activeScope = getActiveScope(engine);
    scopeGroupEl.innerHTML = '';

    engine.scopes.forEach(scope => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scope-btn${scope.id === activeScope.id ? ' active' : ''}`;
      btn.textContent = scope.label;
      btn.addEventListener('click', () => {
        activeScopeMap[engine.id] = scope.id;
        localStorage.setItem(STORAGE_KEYS.scope, JSON.stringify(activeScopeMap));
        renderScopes();
        searchInput.focus();
      });
      scopeGroupEl.appendChild(btn);
    });

    activeEngineIcon.innerHTML = engine.icon;
    searchInput.placeholder = engine.placeholder;
    bangHint.textContent = `Tab · ${engine.bang}`;
  }

  function selectEngine(engineId, focusInput = false) {
    activeEngineId = engineId;
    localStorage.setItem(STORAGE_KEYS.engine, engineId);
    renderEngineTabs();
    renderScopes();
    if (focusInput) searchInput.focus();
  }

  function cycleEngine(delta = 1) {
    const idx = ENGINES.findIndex(e => e.id === activeEngineId);
    const nextIdx = (idx + delta + ENGINES.length) % ENGINES.length;
    selectEngine(ENGINES[nextIdx].id, true);
  }

  // Weather Widget (Open-Meteo live data + animated SVG scenes)
  function applyWeatherScene(sceneKey) {
    const scene = WEATHER_SCENES[sceneKey] || WEATHER_SCENES.cloudy;
    weatherAnimStage.innerHTML = scene.svg;
    return scene;
  }

  async function loadWeather(cityName) {
    demoIdx = -1;
    weatherCityName.textContent = cityName;
    applyWeatherScene('partly');

    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=ru&format=json`;
      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) throw new Error('Geo failed');
      const geoData = await geoRes.json();

      if (!geoData.results || !geoData.results.length) {
        weatherDesc.textContent = 'Город не найден';
        weatherTemp.textContent = '--°';
        return;
      }

      const loc = geoData.results[0];
      weatherCityName.textContent = loc.name;

      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&wind_speed_unit=ms&forecast_days=2&timezone=auto`;
      const wxRes = await fetch(wxUrl);
      if (!wxRes.ok) throw new Error('Weather failed');
      const wx = await wxRes.json();

      const cur = wx.current;
      const sceneKey = wmoToSceneKey(cur.weather_code);
      const scene = applyWeatherScene(sceneKey);

      const temp = Math.round(cur.temperature_2m);
      const feels = Math.round(cur.apparent_temperature);
      const wind = Math.round(cur.wind_speed_10m * 10) / 10;
      const hum = Math.round(cur.relative_humidity_2m);

      weatherTemp.textContent = `${temp > 0 ? '+' : ''}${temp}°`;
      weatherDesc.textContent = scene.label;
      weatherFeels.textContent = `Ощущ. ${feels > 0 ? '+' : ''}${feels}°`;
      weatherWind.textContent = `${wind} м/с`;
      weatherHumidity.textContent = `${hum}%`;
    } catch {
      const fallback = applyWeatherScene('snow');
      weatherTemp.textContent = '-3°';
      weatherDesc.textContent = `${fallback.label} (офлайн)`;
      weatherFeels.textContent = 'Ощущ. -6°';
      weatherWind.textContent = '3.2 м/с';
      weatherHumidity.textContent = '74%';
    }
  }

  weatherDemoBtn.addEventListener('click', () => {
    demoIdx = (demoIdx + 1) % DEMO_KEYS.length;
    const key = DEMO_KEYS[demoIdx];
    const scene = applyWeatherScene(key);
    weatherDesc.textContent = `${scene.label} · превью`;
  });

  weatherRefreshBtn.addEventListener('click', () => loadWeather(currentCity));
  weatherCityBtn.addEventListener('click', () => openSettings(true));

  // Activity Heatmap
  function getTodayKey(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() - offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function loadActivity() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEYS.activity) || '{}');
      return data && typeof data === 'object' ? data : {};
    } catch {
      return {};
    }
  }

  function recordActivity() {
    const map = loadActivity();
    const today = getTodayKey(0);
    map[today] = (map[today] || 0) + 1;
    localStorage.setItem(STORAGE_KEYS.activity, JSON.stringify(map));

    const total = Number(localStorage.getItem(STORAGE_KEYS.totalSearches) || '0') + 1;
    localStorage.setItem(STORAGE_KEYS.totalSearches, String(total));
  }

  function renderHeatmap() {
    const activity = loadActivity();
    const compactRows = window.matchMedia('(max-height: 740px)').matches ? 5 : 7;
    const cols = 26;
    const totalCells = cols * compactRows;

    heatmapGrid.innerHTML = '';
    let weekCount = 0;

    for (let i = totalCells - 1; i >= 0; i--) {
      const key = getTodayKey(i);
      const count = activity[key] || 0;
      if (i < 7) weekCount += count;

      let level = 0;
      if (count >= 12) level = 4;
      else if (count >= 7) level = 3;
      else if (count >= 3) level = 2;
      else if (count >= 1) level = 1;

      const cell = document.createElement('div');
      cell.className = 'heat-cell';
      cell.dataset.level = String(level);
      cell.title = `${key}: ${count} переходов`;
      heatmapGrid.appendChild(cell);
    }

    const totalAll = Number(localStorage.getItem(STORAGE_KEYS.totalSearches) || '0');
    if (totalAll > 0) {
      statsSummary.innerHTML = `За неделю: <strong>${weekCount}</strong> · Всего запросов: <strong>${totalAll}</strong> · <kbd>/</kbd> поиск · <kbd>Tab</kbd> сменить движок`;
    } else {
      statsSummary.innerHTML = `Выберите движок сверху или введите <kbd>!gh</kbd> <kbd>!g</kbd> <kbd>!yt</kbd> <kbd>!so</kbd> <kbd>!mdn</kbd> · <kbd>Tab</kbd> переключить`;
    }
  }

  // Search Execution
  function isLikelyUrl(input) {
    if (/\s/.test(input)) return false;
    if (/^https?:\/\//i.test(input)) return true;
    if (/^localhost(:\d+)?(\/.*)?$/i.test(input)) return true;
    if (/^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i.test(input)) return true;
    return false;
  }

  function executeSearch(rawValue) {
    const trimmed = rawValue.trim();
    if (!trimmed) return;

    recordActivity();

    if (isLikelyUrl(trimmed)) {
      const target = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      window.location.href = target;
      return;
    }

    const bangMatch = trimmed.match(/^(!\w+)\s+(.+)$/);
    if (bangMatch) {
      const found = ENGINES.find(e => e.bang === bangMatch[1].toLowerCase());
      if (found) {
        const scope = getActiveScope(found);
        window.location.href = scope.url(encodeURIComponent(bangMatch[2].trim()));
        return;
      }
    }

    const engine = getActiveEngine();
    const scope = getActiveScope(engine);
    window.location.href = scope.url(encodeURIComponent(trimmed));
  }

  searchInput.addEventListener('input', () => {
    const val = searchInput.value;
    const match = val.match(/^(!\w+)\s$/);
    if (match) {
      const found = ENGINES.find(e => e.bang === match[1].toLowerCase());
      if (found) {
        selectEngine(found.id, true);
        searchInput.value = '';
      }
    }
  });

  searchForm.addEventListener('submit', e => {
    e.preventDefault();
    executeSearch(searchInput.value);
  });

  // Global Keyboard Shortcuts
  document.addEventListener('keydown', e => {
    if (!settingsModal.hidden) {
      if (e.key === 'Escape') closeSettings();
      return;
    }

    if (e.key === 'Tab' && document.activeElement === searchInput) {
      e.preventDefault();
      cycleEngine(e.shiftKey ? -1 : 1);
      return;
    }

    if (e.key === '/' && document.activeElement !== searchInput && document.activeElement !== quickNotesInput) {
      e.preventDefault();
      searchInput.focus();
      return;
    }

    if (e.altKey && e.key >= '1' && e.key <= '9') {
      const idx = Number(e.key) - 1;
      if (ENGINES[idx]) {
        e.preventDefault();
        selectEngine(ENGINES[idx].id, true);
      }
    }
  });

  // Settings Modal
  function openSettings(focusCity = false) {
    userNameInput.value = userName;
    cityInput.value = currentCity;
    settingsModal.hidden = false;
    if (focusCity) cityInput.focus();
    else userNameInput.focus();
  }

  function closeSettings() {
    settingsModal.hidden = true;
    searchInput.focus();
  }

  settingsBtn.addEventListener('click', () => openSettings(false));
  closeModalBtn.addEventListener('click', closeSettings);
  settingsModal.addEventListener('click', e => {
    if (e.target === settingsModal) closeSettings();
  });

  saveSettingsBtn.addEventListener('click', () => {
    userName = userNameInput.value.trim();
    const nextCity = cityInput.value.trim() || DEFAULT_CITY;
    localStorage.setItem(STORAGE_KEYS.userName, userName);
    localStorage.setItem(STORAGE_KEYS.city, nextCity);
    updateGreeting();
    if (nextCity !== currentCity) {
      currentCity = nextCity;
      loadWeather(currentCity);
    }
    closeSettings();
  });

  resetDefaultsBtn.addEventListener('click', () => {
    userName = '';
    currentCity = DEFAULT_CITY;
    localStorage.removeItem(STORAGE_KEYS.userName);
    localStorage.removeItem(STORAGE_KEYS.city);
    updateGreeting();
    loadWeather(currentCity);
    closeSettings();
  });

  // ===== Obsidian Prism: Interactive Optical Glyph Ripple Field (Cobalt · Prism · 70%) =====
  function initObsidianPrismRipple() {
    const canvas = document.getElementById('rippleCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const DIGITS = '0123456789';
    const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const CELL_W = 10;
    const CELL_H = 16;
    const AMBIENT_MUL = 0.62;
    const IDLE_ALPHA = 0.135 * AMBIENT_MUL;

    // Balanced obsidian-cobalt spectrum (clean & vibrant without glare)
    const COBALT_SPECTRUM = [
      [62, 118, 206],
      [88, 144, 224],
      [66, 166, 222],
      [130, 174, 232],
      [186, 198, 218]
    ];

    function hash2(a, b) {
      let h = (a * 374761393 + b * 668265263) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }

    function valueNoise(x, y) {
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const fx = x - x0;
      const fy = y - y0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const top = hash2(x0, y0) + (hash2(x0 + 1, y0) - hash2(x0, y0)) * sx;
      const bot = hash2(x0, y0 + 1) + (hash2(x0 + 1, y0 + 1) - hash2(x0, y0 + 1)) * sx;
      return top + (bot - top) * sy;
    }

    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let uCurr = new Float32Array(0);
    let uPrev = new Float32Array(0);
    let uNext = new Float32Array(0);

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(w / CELL_W) + 1;
      rows = Math.ceil(h / CELL_H) + 1;
      const n = cols * rows;
      uCurr = new Float32Array(n);
      uPrev = new Float32Array(n);
      uNext = new Float32Array(n);
      renderHeatmap();
    }

    function injectWave(px, py, strength = 1.35, radius = 3.2) {
      const cx = Math.floor(px / CELL_W);
      const cy = Math.floor(py / CELL_H);
      const rInt = Math.ceil(radius);
      for (let dy = -rInt; dy <= rInt; dy++) {
        const y = cy + dy;
        if (y <= 0 || y >= rows - 1) continue;
        for (let dx = -rInt; dx <= rInt; dx++) {
          const x = cx + dx;
          if (x <= 0 || x >= cols - 1) continue;
          const dist = Math.hypot(dx, dy);
          if (dist < radius) {
            const falloff = Math.cos((dist / radius) * Math.PI * 0.5);
            const idx = y * cols + x;
            uCurr[idx] = Math.min(2.2, uCurr[idx] + strength * falloff * falloff);
          }
        }
      }
    }

    resize();
    window.addEventListener('resize', resize);

    let lastX = -1;
    let lastY = -1;
    window.addEventListener('pointermove', e => {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (lastX < 0 || dx * dx + dy * dy > 300) {
        injectWave(e.clientX, e.clientY, 0.56, 2.5);
        lastX = e.clientX;
        lastY = e.clientY;
      }
    }, { passive: true });

    window.addEventListener('pointerdown', e => {
      injectWave(e.clientX, e.clientY, 1.15, 3.4);
    }, { passive: true });

    let t = 0;
    let glyphTick = 0;
    let lastAmbientPulse = 0;
    let rafId = null;

    function stepWave() {
      const c2 = 0.205;
      const damp = 0.945;
      for (let y = 1; y < rows - 1; y++) {
        const rowOff = y * cols;
        for (let x = 1; x < cols - 1; x++) {
          const i = rowOff + x;
          const lap = uCurr[i - 1] + uCurr[i + 1] + uCurr[i - cols] + uCurr[i + cols] - 4 * uCurr[i];
          const val = (2 * uCurr[i] - uPrev[i] + c2 * lap) * damp;
          uNext[i] = Math.abs(val) < 0.002 ? 0 : val;
        }
      }
      const tmp = uPrev;
      uPrev = uCurr;
      uCurr = uNext;
      uNext = tmp;
    }

    function draw(now) {
      if (ecoMode || document.hidden) {
        rafId = null;
        return;
      }
      t += 0.016;
      if (Math.floor(t * 2.2) !== glyphTick) {
        glyphTick = Math.floor(t * 2.2);
      }

      // Gentle autonomous ripple every ~7s so background breathes calmly
      if (now - lastAmbientPulse > 7000) {
        lastAmbientPulse = now;
        const rx = w * (0.14 + Math.random() * 0.72);
        const ry = h * (0.14 + Math.random() * 0.72);
        injectWave(rx, ry, 0.52, 2.6);
      }

      stepWave();

      ctx.clearRect(0, 0, w, h);
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textBaseline = 'top';

      const driftX = t * 0.14;
      const driftY = t * 0.08;
      const breath = 1 + 0.22 * Math.sin((t / 10.5) * Math.PI * 2);

      for (let y = 0; y < rows; y++) {
        const py = y * CELL_H;
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
          const wave = uCurr[rowOff + x];
          const absWave = Math.abs(wave);

          // Cloud noise mask for resting glyph field
          const cloud = valueNoise(x * 0.085 + driftX, y * 0.085 + driftY);
          if (cloud < 0.36 && absWave < 0.04) continue;

          const isDigit = hash2(x * 7 + glyphTick * 13, y * 11 + glyphTick * 3) < 0.3;
          const pool = isDigit ? DIGITS : LETTERS;
          const ch = pool[Math.floor(hash2(x * 17 + glyphTick, y * 29) * pool.length)];

          const px = x * CELL_W;

          if (absWave > 0.04) {
            const intensity = Math.min(1, absWave * 1.25);
            const bandIdx = Math.min(
              COBALT_SPECTRUM.length - 1,
              Math.floor(((x * 0.09 + y * 0.05 + absWave * 2.1) % 1 + 1) % 1 * COBALT_SPECTRUM.length)
            );
            const [r, g, b] = COBALT_SPECTRUM[bandIdx];
            const alpha = Math.min(0.66, (IDLE_ALPHA + intensity * 0.58) * AMBIENT_MUL * 1.25);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
            ctx.fillText(ch, px, py);
          } else {
            const maskAlpha = ((cloud - 0.36) / 0.64) * IDLE_ALPHA * breath;
            if (maskAlpha < 0.012) continue;
            // Resting obsidian ink: #92949C
            ctx.fillStyle = `rgba(146, 148, 156, ${maskAlpha.toFixed(3)})`;
            ctx.fillText(ch, px, py);
          }
        }
      }

      rafId = requestAnimationFrame(draw);
    }

    function startRipple() {
      if (!ecoMode && !document.hidden && !rafId) {
        rafId = requestAnimationFrame(draw);
      }
    }

    function stopRipple() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopRipple();
      } else {
        startRipple();
      }
    });

    startRipple();
    return { start: startRipple, stop: stopRipple };
  }

  // ===== 3. Pomodoro Focus Timer =====
  function initPomodoro() {
    let isBreak = false;
    let totalSec = 25 * 60;
    let remainingSec = totalSec;
    let timerId = null;

    function renderPomo() {
      const m = Math.floor(remainingSec / 60);
      const s = remainingSec % 60;
      pomoDisplay.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      const pct = ((totalSec - remainingSec) / totalSec) * 100;
      pomoProgressFill.style.width = `${pct.toFixed(1)}%`;
      pomoModeBtn.textContent = isBreak ? 'Отдых 5м' : 'Фокус 25м';
      pomoToggleBtn.textContent = timerId ? 'Пауза' : 'Старт';
    }

    function stopTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      renderPomo();
    }

    pomoToggleBtn.addEventListener('click', () => {
      if (timerId) {
        stopTimer();
        return;
      }
      if (remainingSec <= 0) remainingSec = totalSec;
      timerId = setInterval(() => {
        remainingSec--;
        if (remainingSec <= 0) {
          remainingSec = 0;
          stopTimer();
          pomoDisplay.textContent = 'Готово!';
          return;
        }
        renderPomo();
      }, 1000);
      renderPomo();
    });

    pomoResetBtn.addEventListener('click', () => {
      remainingSec = totalSec;
      stopTimer();
    });

    pomoModeBtn.addEventListener('click', () => {
      isBreak = !isBreak;
      totalSec = isBreak ? 5 * 60 : 25 * 60;
      remainingSec = totalSec;
      stopTimer();
    });

    renderPomo();
  }

  // ===== 4. Quick Notes (localStorage) =====
  function initQuickNotes() {
    if (!quickNotesInput) return;
    quickNotesInput.value = localStorage.getItem(STORAGE_KEYS.notes) || '';

    let saveTimer = null;
    quickNotesInput.addEventListener('input', () => {
      notesStatus.textContent = 'Сохранение…';
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        localStorage.setItem(STORAGE_KEYS.notes, quickNotesInput.value);
        notesStatus.textContent = 'Сохранено ✓';
      }, 300);
    });
  }

  // ===== 5. Market Rates (USD/RUB, EUR/RUB, BTC/USD) =====
  async function loadMarkets() {
    if (!rateUsdRub) return;
    rateUsdRub.textContent = '…';
    rateEurRub.textContent = '…';
    rateBtcUsd.textContent = '…';

    try {
      const fxRes = await fetch('https://open.er-api.com/v6/latest/USD');
      if (fxRes.ok) {
        const fx = await fxRes.json();
        const rub = fx.rates && fx.rates.RUB;
        const eur = fx.rates && fx.rates.EUR;
        if (rub) rateUsdRub.textContent = `${rub.toFixed(2)} ₽`;
        if (rub && eur) rateEurRub.textContent = `${(rub / eur).toFixed(2)} ₽`;
      }
    } catch {
      rateUsdRub.textContent = '—';
      rateEurRub.textContent = '—';
    }

    try {
      const btcRes = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT');
      if (btcRes.ok) {
        const btc = await btcRes.json();
        const price = Math.round(Number(btc.price));
        if (price) rateBtcUsd.textContent = `$${price.toLocaleString('en-US')}`;
      }
    } catch {
      rateBtcUsd.textContent = '—';
    }
  }

  if (marketRefreshBtn) {
    marketRefreshBtn.addEventListener('click', loadMarkets);
  }

  document.querySelectorAll('.dock-pill').forEach(link => {
    link.addEventListener('click', () => recordActivity());
  });

  function restartClockTimer() {
    if (clockIntervalId) {
      clearInterval(clockIntervalId);
      clockIntervalId = null;
    }
    updateClock();
    // In Eco Mode update every 15s instead of every 1s to avoid waking CPU cores on laptops.
    clockIntervalId = setInterval(() => {
      if (!document.hidden) updateClock();
    }, ecoMode ? 15000 : 1000);
  }

  function applyEcoMode(enabled) {
    ecoMode = Boolean(enabled);
    localStorage.setItem(STORAGE_KEYS.ecoMode, ecoMode ? '1' : '0');
    document.documentElement.classList.toggle('eco-mode', ecoMode);

    const ecoBtn = document.getElementById('ecoToggleBtn');
    const ecoLabel = document.getElementById('ecoLabel');
    if (ecoBtn) {
      ecoBtn.classList.toggle('active', ecoMode);
      ecoBtn.setAttribute('aria-pressed', ecoMode ? 'true' : 'false');
    }
    if (ecoLabel) {
      ecoLabel.textContent = ecoMode ? 'Eco ON' : 'Eco';
    }

    if (rippleController) {
      if (ecoMode) {
        rippleController.stop();
      } else {
        rippleController.start();
      }
    }
    restartClockTimer();
  }

  const ecoToggleBtn = document.getElementById('ecoToggleBtn');
  if (ecoToggleBtn) {
    ecoToggleBtn.addEventListener('click', () => applyEcoMode(!ecoMode));
  }

  // Boot
  updateGreeting();
  renderEngineTabs();
  renderScopes();
  renderHeatmap();
  loadWeather(currentCity);
  initPomodoro();
  initQuickNotes();
  loadMarkets();
  rippleController = initObsidianPrismRipple();
  applyEcoMode(ecoMode);
})();
