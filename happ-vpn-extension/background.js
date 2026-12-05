'use strict';

const STORAGE_KEY = 'happVpnConfigV3';

const DEFAULT_CONFIG = {
  enabled: false,
  serverId: '',
  proxyDNS: true,
  // 'all' = proxy everything except `bypass`; 'only' = proxy only `includeDomains`
  routingMode: 'all',
  bypass: ['localhost', '127.0.0.1', '::1', '*.local'],
  includeDomains: ['youtube.com', '*.youtube.com', '*.googlevideo.com', 'discord.com', '*.discord.gg'],
  servers: []
};

let state = {
  ...DEFAULT_CONFIG,
  bypass: [...DEFAULT_CONFIG.bypass],
  includeDomains: [...DEFAULT_CONFIG.includeDomains],
  servers: []
};
let lastProxyError = null;

function getActiveServer() {
  if (!Array.isArray(state.servers) || state.servers.length === 0) {
    return null;
  }
  return state.servers.find(s => s.id === state.serverId) || state.servers[0];
}

function makeServerId() {
  return 'srv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

function parseProxyUri(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    throw new Error('Введите адрес прокси (например socks5://127.0.0.1:40000)');
  }
  if (trimmed.startsWith('vless://')) {
    throw new Error('Для vless:// запустите локальный Happ или Xray и укажите его SOCKS5 порт (например 127.0.0.1:10808)');
  }

  let type = 'socks';
  let rest = trimmed;
  if (rest.startsWith('socks5://')) {
    type = 'socks';
    rest = rest.slice('socks5://'.length);
  } else if (rest.startsWith('socks://')) {
    type = 'socks';
    rest = rest.slice('socks://'.length);
  } else if (rest.startsWith('http://')) {
    type = 'http';
    rest = rest.slice('http://'.length);
  } else if (rest.startsWith('https://')) {
    type = 'http';
    rest = rest.slice('https://'.length);
  }

  let remark = '';
  const hashIdx = rest.indexOf('#');
  if (hashIdx >= 0) {
    try {
      remark = decodeURIComponent(rest.slice(hashIdx + 1)).trim();
    } catch {
      remark = rest.slice(hashIdx + 1).trim();
    }
    rest = rest.slice(0, hashIdx);
  }

  rest = rest.replace(/\/+$/, '');
  const atIdx = rest.lastIndexOf('@');
  if (atIdx >= 0) {
    rest = rest.slice(atIdx + 1);
  }

  const colonIdx = rest.lastIndexOf(':');
  if (colonIdx <= 0) {
    throw new Error('Укажите адрес в формате хост:порт (например 127.0.0.1:40000)');
  }

  const host = rest.slice(0, colonIdx).replace(/^\[|\]$/g, '').trim();
  const port = parseInt(rest.slice(colonIdx + 1).trim(), 10);
  if (!host || !Number.isFinite(port) || port < 1 || port > 65535) {
    throw new Error('Некорректный хост или порт (1–65535)');
  }

  const badge = type === 'http' ? 'HTTP' : 'SOCKS5';
  return {
    id: makeServerId(),
    name: remark || `${badge} (${host}:${port})`,
    subtitle: `${host}:${port} · ${badge}`,
    badge,
    type,
    host,
    port
  };
}

function updateBadge() {
  const srv = getActiveServer();
  if (state.enabled && srv) {
    const isSplit = state.routingMode === 'only';
    browser.browserAction.setBadgeText({ text: isSplit ? 'SPL' : 'ON' });
    browser.browserAction.setBadgeBackgroundColor({ color: isSplit ? '#0EA5E9' : '#3186FF' });
    if (browser.browserAction.setBadgeTextColor) {
      browser.browserAction.setBadgeTextColor({ color: '#FFFFFF' });
    }
    browser.browserAction.setTitle({
      title: `VPN ВКЛ (${isSplit ? 'Split' : 'Все сайты'}) · ${srv.name}`
    });
  } else {
    browser.browserAction.setBadgeText({ text: '' });
    browser.browserAction.setTitle({ title: 'VPN ВЫКЛ (прямое соединение)' });
  }
}

function matchesPatternList(hostname, patterns) {
  if (!hostname || !Array.isArray(patterns)) return false;
  const host = hostname.toLowerCase();
  for (const raw of patterns) {
    const p = String(raw || '').trim().toLowerCase();
    if (!p) continue;
    if (p.startsWith('*.')) {
      const suffix = p.slice(1);
      const bare = p.slice(2);
      if (host === bare || host.endsWith(suffix)) return true;
    } else if (host === p || host.endsWith('.' + p)) {
      return true;
    }
  }
  return false;
}

function handleProxyRequest(requestInfo) {
  if (!state.enabled) {
    return { type: 'direct' };
  }

  const srv = getActiveServer();
  if (!srv) {
    return { type: 'direct' };
  }

  let hostname = '';
  try {
    hostname = new URL(requestInfo.url).hostname;
  } catch {
    return { type: 'direct' };
  }

  // Always allow direct access to local loopback / bypass hosts in 'all' mode
  if (state.routingMode === 'only') {
    if (!matchesPatternList(hostname, state.includeDomains)) {
      return { type: 'direct' };
    }
  } else if (matchesPatternList(hostname, state.bypass)) {
    return { type: 'direct' };
  }

  const res = {
    type: srv.type === 'http' ? 'http' : 'socks',
    host: srv.host,
    port: Number(srv.port)
  };
  if (res.type === 'socks') {
    res.proxyDNS = Boolean(state.proxyDNS);
  }
  return res;
}

browser.proxy.onRequest.addListener(handleProxyRequest, { urls: ['<all_urls>'] });

browser.proxy.onError.addListener(err => {
  lastProxyError = err && err.message ? err.message : 'Ошибка подключения к прокси-серверу';
});

function buildResponse() {
  return { state, servers: state.servers, lastProxyError };
}

async function loadState() {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  if (stored && stored[STORAGE_KEY]) {
    const s = stored[STORAGE_KEY];
    state = {
      ...DEFAULT_CONFIG,
      ...s,
      routingMode: s.routingMode === 'only' ? 'only' : 'all',
      bypass: Array.isArray(s.bypass) ? s.bypass : [...DEFAULT_CONFIG.bypass],
      includeDomains: Array.isArray(s.includeDomains)
        ? s.includeDomains
        : [...DEFAULT_CONFIG.includeDomains],
      servers: Array.isArray(s.servers) ? s.servers : []
    };
  }
  if (!getActiveServer()) {
    state.enabled = false;
    state.serverId = '';
  }
  updateBadge();
}

async function saveState(patch) {
  state = { ...state, ...patch };
  if (!Array.isArray(state.servers)) {
    state.servers = [];
  }
  if (state.routingMode !== 'only') {
    state.routingMode = 'all';
  }
  if (state.servers.length === 0) {
    state.enabled = false;
    state.serverId = '';
  } else if (!state.servers.some(s => s.id === state.serverId)) {
    state.serverId = state.servers[0].id;
  }
  lastProxyError = null;
  await browser.storage.local.set({ [STORAGE_KEY]: state });
  updateBadge();
  return buildResponse();
}

browser.runtime.onMessage.addListener(async msg => {
  if (!msg || !msg.cmd) return;

  if (msg.cmd === 'getState') {
    return buildResponse();
  }

  if (msg.cmd === 'saveState') {
    return saveState(msg.patch || {});
  }

  if (msg.cmd === 'toggle') {
    if (!state.enabled && !getActiveServer()) {
      lastProxyError = 'Сначала добавьте хотя бы один сервер ниже';
      return buildResponse();
    }
    return saveState({ enabled: !state.enabled });
  }

  if (msg.cmd === 'selectServer') {
    return saveState({ serverId: msg.serverId });
  }

  if (msg.cmd === 'setRoutingMode') {
    return saveState({ routingMode: msg.mode === 'only' ? 'only' : 'all' });
  }

  if (msg.cmd === 'importUri') {
    try {
      const srv = parseProxyUri(msg.uri);
      const nextServers = [...state.servers, srv];
      return saveState({ servers: nextServers, serverId: srv.id });
    } catch (e) {
      lastProxyError = e && e.message ? e.message : 'Некорректный адрес прокси';
      return buildResponse();
    }
  }

  if (msg.cmd === 'upsertServer') {
    const type = msg.type === 'http' ? 'http' : 'socks';
    const host = String(msg.host || '').trim();
    const port = parseInt(msg.port, 10);
    if (!host || !Number.isFinite(port) || port < 1 || port > 65535) {
      lastProxyError = 'Укажите корректный хост и порт (1–65535)';
      return buildResponse();
    }
    const badge = msg.badge || (type === 'http' ? 'HTTP' : 'SOCKS5');
    const name = String(msg.name || '').trim() || `${badge} (${host}:${port})`;
    const id = msg.id || makeServerId();
    const server = {
      id,
      name,
      subtitle: msg.subtitle || `${host}:${port} · ${type === 'http' ? 'HTTP' : 'SOCKS5'}`,
      badge,
      type,
      host,
      port
    };
    const exists = state.servers.some(s => s.id === id);
    const nextServers = exists
      ? state.servers.map(s => (s.id === id ? server : s))
      : [...state.servers, server];
    return saveState({ servers: nextServers, serverId: id });
  }

  if (msg.cmd === 'deleteServer') {
    const nextServers = state.servers.filter(s => s.id !== msg.serverId);
    const nextActive = nextServers.some(s => s.id === state.serverId)
      ? state.serverId
      : (nextServers[0] ? nextServers[0].id : '');
    const nextEnabled = nextServers.length > 0 ? state.enabled : false;
    return saveState({
      servers: nextServers,
      serverId: nextActive,
      enabled: nextEnabled
    });
  }

  if (msg.cmd === 'addDomain') {
    const host = String(msg.host || '').trim().toLowerCase();
    if (!host) return buildResponse();
    if (state.routingMode === 'only') {
      const next = state.includeDomains.includes(host)
        ? state.includeDomains
        : [...state.includeDomains, host];
      return saveState({ includeDomains: next });
    }
    const next = state.bypass.includes(host)
      ? state.bypass
      : [...state.bypass, host];
    return saveState({ bypass: next });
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
