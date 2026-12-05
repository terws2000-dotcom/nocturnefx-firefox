'use strict';

const SERVERS = [
  {
    id: 'cascade-ru-fr',
    name: 'Cascade-RU-FR',
    subtitle: 'Москва ➔ Париж · умная маршрутизация',
    badge: 'RU➔FR',
    type: 'socks',
    host: '127.0.0.1',
    port: 10821
  },
  {
    id: 'direct-fr',
    name: 'Direct-FR',
    subtitle: 'Париж напрямую (резервный)',
    badge: 'FR',
    type: 'socks',
    host: '127.0.0.1',
    port: 10822
  },
  {
    id: 'happ-active',
    name: 'Happ (активный)',
    subtitle: 'Текущий сервер в приложении Happ',
    badge: 'HAPP',
    type: 'socks',
    host: '127.0.0.1',
    port: 10808
  }
];

const DEFAULT_CONFIG = {
  enabled: false,
  serverId: 'cascade-ru-fr',
  proxyDNS: true,
  bypass: ['localhost', '127.0.0.1', '::1', '*.local']
};

let state = { ...DEFAULT_CONFIG };
let lastProxyError = null;

function getActiveServer() {
  return SERVERS.find(s => s.id === state.serverId) || SERVERS[0];
}

function updateBadge() {
  const srv = getActiveServer();
  if (state.enabled) {
    browser.browserAction.setBadgeText({ text: 'ON' });
    browser.browserAction.setBadgeBackgroundColor({ color: '#3186FF' });
    if (browser.browserAction.setBadgeTextColor) {
      browser.browserAction.setBadgeTextColor({ color: '#FFFFFF' });
    }
    browser.browserAction.setTitle({
      title: `VPN ВКЛ · ${srv.name}`
    });
  } else {
    browser.browserAction.setBadgeText({ text: '' });
    browser.browserAction.setTitle({ title: 'VPN ВЫКЛ (прямое соединение)' });
  }
}

function matchesBypass(hostname, patterns) {
  if (!hostname || !Array.isArray(patterns)) return false;
  const host = hostname.toLowerCase();
  for (const raw of patterns) {
    const p = String(raw || '').trim().toLowerCase();
    if (!p) continue;
    if (p.startsWith('*.')) {
      const suffix = p.slice(1);
      const bare = p.slice(2);
      if (host === bare || host.endsWith(suffix)) return true;
    } else if (host === p) {
      return true;
    }
  }
  return false;
}

function handleProxyRequest(requestInfo) {
  if (!state.enabled) {
    return { type: 'direct' };
  }

  try {
    const url = new URL(requestInfo.url);
    if (matchesBypass(url.hostname, state.bypass)) {
      return { type: 'direct' };
    }
  } catch {
    return { type: 'direct' };
  }

  const srv = getActiveServer();
  return {
    type: srv.type,
    host: srv.host,
    port: srv.port,
    proxyDNS: Boolean(state.proxyDNS)
  };
}

browser.proxy.onRequest.addListener(handleProxyRequest, { urls: ['<all_urls>'] });

browser.proxy.onError.addListener(err => {
  lastProxyError = err && err.message ? err.message : 'Ошибка подключения к локальному туннелю';
});

async function loadState() {
  const stored = await browser.storage.local.get('happVpnConfigV2');
  if (stored && stored.happVpnConfigV2) {
    state = { ...DEFAULT_CONFIG, ...stored.happVpnConfigV2 };
  }
  updateBadge();
}

async function saveState(patch) {
  state = { ...state, ...patch };
  lastProxyError = null;
  await browser.storage.local.set({ happVpnConfigV2: state });
  updateBadge();
  return { state, servers: SERVERS, lastProxyError };
}

browser.runtime.onMessage.addListener(async msg => {
  if (!msg || !msg.cmd) return;

  if (msg.cmd === 'getState') {
    return { state, servers: SERVERS, lastProxyError };
  }

  if (msg.cmd === 'saveState') {
    return saveState(msg.patch || {});
  }

  if (msg.cmd === 'toggle') {
    return saveState({ enabled: !state.enabled });
  }

  if (msg.cmd === 'selectServer') {
    return saveState({ serverId: msg.serverId });
  }

  if (msg.cmd === 'checkIp') {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch('https://api.ipify.org?format=json', {
        cache: 'no-store',
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      lastProxyError = null;
      return { ok: true, ip: data.ip };
    } catch (e) {
      return {
        ok: false,
        error: lastProxyError || (e && e.message) || 'Сервер не отвечает'
      };
    }
  }
});

loadState();
