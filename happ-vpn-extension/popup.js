'use strict';

const powerSection = document.getElementById('powerSection');
const powerBtn = document.getElementById('powerBtn');
const powerLabel = document.getElementById('powerLabel');
const endpointInfo = document.getElementById('endpointInfo');
const statusBadge = document.getElementById('statusBadge');
const ipResult = document.getElementById('ipResult');
const checkIpBtn = document.getElementById('checkIpBtn');
const serverListEl = document.getElementById('serverList');
const proxyDnsInput = document.getElementById('proxyDnsInput');
const includeInput = document.getElementById('includeInput');
const bypassInput = document.getElementById('bypassInput');
const saveBtn = document.getElementById('saveBtn');

const modeAllBtn = document.getElementById('modeAllBtn');
const modeOnlyBtn = document.getElementById('modeOnlyBtn');
const addCurrentBtn = document.getElementById('addCurrentBtn');
const presetWarpBtn = document.getElementById('presetWarpBtn');
const presetHappBtn = document.getElementById('presetHappBtn');

const extraCard = document.getElementById('extraCard');
const extraToggle = document.getElementById('extraToggle');
const quickImportForm = document.getElementById('quickImportForm');
const quickUriInput = document.getElementById('quickUriInput');
const toggleAddBtn = document.getElementById('toggleAddBtn');
const editorWrap = document.getElementById('editorWrap');
const edName = document.getElementById('edName');
const edType = document.getElementById('edType');
const edHost = document.getElementById('edHost');
const edPort = document.getElementById('edPort');
const edCancelBtn = document.getElementById('edCancelBtn');
const edSaveBtn = document.getElementById('edSaveBtn');

let editingServerId = null;

function openEditor(server) {
  editingServerId = server ? server.id : null;
  edName.value = server ? server.name : '';
  edType.value = server && server.type === 'http' ? 'http' : 'socks';
  edHost.value = server ? server.host : '127.0.0.1';
  edPort.value = server ? String(server.port) : '40000';
  editorWrap.classList.add('open');
  setTimeout(() => edName.focus(), 60);
}

function closeEditor() {
  editingServerId = null;
  editorWrap.classList.remove('open');
}

function render(state, servers, lastError) {
  const list = Array.isArray(servers) ? servers : [];
  const activeSrv = list.find(s => s.id === state.serverId) || list[0] || null;
  const active = Boolean(state.enabled && activeSrv);
  const isSplit = state.routingMode === 'only';

  powerBtn.classList.toggle('active', active);
  powerSection.classList.toggle('connected', active);
  powerBtn.setAttribute('aria-pressed', active ? 'true' : 'false');

  statusBadge.textContent = active ? (isSplit ? 'SPLIT' : 'ВКЛ') : 'ВЫКЛ';
  statusBadge.className = `badge ${active ? 'on' : 'off'}`;

  powerLabel.textContent = active
    ? (isSplit ? 'VPN: только Split-список' : 'VPN активен в браузере')
    : 'VPN отключён';
  endpointInfo.textContent = activeSrv
    ? `${activeSrv.name} · ${activeSrv.host}:${activeSrv.port}`
    : 'Добавьте Cloudflare WARP или свой сервер';

  modeAllBtn.classList.toggle('active', !isSplit);
  modeOnlyBtn.classList.toggle('active', isSplit);
  addCurrentBtn.title = isSplit
    ? 'Добавить открытый сайт в Split-список (через VPN)'
    : 'Добавить открытый сайт в исключения (напрямую)';

  serverListEl.textContent = '';
  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'hint';
    empty.textContent = 'Нажмите «+ Cloudflare WARP (:40000)», «+ Happ (:10808)» или введите свой прокси выше.';
    serverListEl.appendChild(empty);
  }

  list.forEach(srv => {
    const row = document.createElement('div');
    row.className = `server-item${activeSrv && srv.id === activeSrv.id ? ' active' : ''}`;
    row.addEventListener('click', async () => {
      const res = await browser.runtime.sendMessage({ cmd: 'selectServer', serverId: srv.id });
      if (res && res.state) {
        render(res.state, res.servers, res.lastProxyError);
        ipResult.textContent = `Выбран ${srv.name}`;
        ipResult.className = 'ip-text';
      }
    });

    const info = document.createElement('div');
    info.className = 'server-info';

    const nameEl = document.createElement('span');
    nameEl.className = 'server-name';
    nameEl.textContent = srv.name;

    const subEl = document.createElement('span');
    subEl.className = 'server-sub';
    subEl.textContent = srv.subtitle || `${srv.host}:${srv.port}`;

    info.appendChild(nameEl);
    info.appendChild(subEl);

    const actions = document.createElement('div');
    actions.className = 'server-actions';

    const tag = document.createElement('span');
    tag.className = 'server-tag';
    tag.textContent = srv.badge || (srv.type === 'http' ? 'HTTP' : 'SOCKS5');
    actions.appendChild(tag);

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'mini-btn';
    editBtn.textContent = '✎';
    editBtn.title = 'Редактировать сервер';
    editBtn.addEventListener('click', e => {
      e.stopPropagation();
      openEditor(srv);
    });
    actions.appendChild(editBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'mini-btn del';
    delBtn.textContent = '×';
    delBtn.title = 'Удалить сервер';
    delBtn.addEventListener('click', async e => {
      e.stopPropagation();
      const res = await browser.runtime.sendMessage({ cmd: 'deleteServer', serverId: srv.id });
      if (res && res.state) {
        render(res.state, res.servers, res.lastProxyError);
      }
    });
    actions.appendChild(delBtn);

    row.appendChild(info);
    row.appendChild(actions);
    serverListEl.appendChild(row);
  });

  proxyDnsInput.checked = Boolean(state.proxyDNS);
  if (document.activeElement !== includeInput) {
    includeInput.value = Array.isArray(state.includeDomains) ? state.includeDomains.join(', ') : '';
  }
  if (document.activeElement !== bypassInput) {
    bypassInput.value = Array.isArray(state.bypass) ? state.bypass.join(', ') : '';
  }

  if (lastError) {
    ipResult.textContent = lastError;
    ipResult.className = 'ip-text err';
  }
}

async function init() {
  const res = await browser.runtime.sendMessage({ cmd: 'getState' });
  if (res && res.state) {
    render(res.state, res.servers, res.lastProxyError);
  }
}

modeAllBtn.addEventListener('click', async () => {
  const res = await browser.runtime.sendMessage({ cmd: 'setRoutingMode', mode: 'all' });
  if (res && res.state) render(res.state, res.servers, res.lastProxyError);
});

modeOnlyBtn.addEventListener('click', async () => {
  const res = await browser.runtime.sendMessage({ cmd: 'setRoutingMode', mode: 'only' });
  if (res && res.state) render(res.state, res.servers, res.lastProxyError);
});

addCurrentBtn.addEventListener('click', async () => {
  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const tabUrl = tabs && tabs[0] && tabs[0].url;
    if (!tabUrl || (!tabUrl.startsWith('http://') && !tabUrl.startsWith('https://'))) {
      ipResult.textContent = 'Откройте сайт http/https, чтобы добавить его';
      ipResult.className = 'ip-text err';
      return;
    }
    const host = new URL(tabUrl).hostname.replace(/^www\./, '');
    const res = await browser.runtime.sendMessage({ cmd: 'addDomain', host });
    if (res && res.state) {
      render(res.state, res.servers, res.lastProxyError);
      ipResult.textContent = `Добавлен ${host} ✓`;
      ipResult.className = 'ip-text ok';
    }
  } catch {
    ipResult.textContent = 'Не удалось определить домен вкладки';
    ipResult.className = 'ip-text err';
  }
});

presetWarpBtn.addEventListener('click', async () => {
  const res = await browser.runtime.sendMessage({
    cmd: 'upsertServer',
    name: 'Cloudflare WARP',
    subtitle: '127.0.0.1:40000 · warp-cli mode proxy',
    badge: 'WARP',
    type: 'socks',
    host: '127.0.0.1',
    port: 40000
  });
  if (res && res.state) {
    render(res.state, res.servers, res.lastProxyError);
    ipResult.textContent = 'Cloudflare WARP добавлен ✓';
    ipResult.className = 'ip-text ok';
  }
});

presetHappBtn.addEventListener('click', async () => {
  const res = await browser.runtime.sendMessage({
    cmd: 'upsertServer',
    name: 'Happ / Xray',
    subtitle: '127.0.0.1:10808 · локальный SOCKS5',
    badge: 'HAPP',
    type: 'socks',
    host: '127.0.0.1',
    port: 10808
  });
  if (res && res.state) {
    render(res.state, res.servers, res.lastProxyError);
    ipResult.textContent = 'Happ (:10808) добавлен ✓';
    ipResult.className = 'ip-text ok';
  }
});

extraToggle.addEventListener('click', () => {
  extraCard.classList.toggle('open');
});

toggleAddBtn.addEventListener('click', () => {
  if (editorWrap.classList.contains('open') && editingServerId === null) {
    closeEditor();
  } else {
    openEditor(null);
  }
});

edCancelBtn.addEventListener('click', closeEditor);

edSaveBtn.addEventListener('click', async () => {
  const res = await browser.runtime.sendMessage({
    cmd: 'upsertServer',
    id: editingServerId,
    name: edName.value.trim(),
    type: edType.value,
    host: edHost.value.trim(),
    port: parseInt(edPort.value, 10)
  });
  if (res && res.state) {
    render(res.state, res.servers, res.lastProxyError);
    if (!res.lastProxyError) {
      closeEditor();
      ipResult.textContent = 'Сервер сохранён ✓';
      ipResult.className = 'ip-text ok';
    }
  }
});

quickImportForm.addEventListener('submit', async e => {
  e.preventDefault();
  const uri = quickUriInput.value.trim();
  if (!uri) return;
  const res = await browser.runtime.sendMessage({ cmd: 'importUri', uri });
  if (res && res.state) {
    render(res.state, res.servers, res.lastProxyError);
    if (!res.lastProxyError) {
      quickUriInput.value = '';
      ipResult.textContent = 'Сервер добавлен ✓';
      ipResult.className = 'ip-text ok';
    }
  }
});

powerBtn.addEventListener('click', async () => {
  const res = await browser.runtime.sendMessage({ cmd: 'toggle' });
  if (res && res.state) {
    render(res.state, res.servers, res.lastProxyError);
    if (!res.lastProxyError) {
      ipResult.textContent = res.state.enabled
        ? 'VPN включён · нажмите «Проверить IP»'
        : 'Прямое соединение восстановлено';
      ipResult.className = 'ip-text';
    }
  }
});

saveBtn.addEventListener('click', async () => {
  const includeDomains = includeInput.value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  const bypass = bypassInput.value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const res = await browser.runtime.sendMessage({
    cmd: 'saveState',
    patch: {
      proxyDNS: proxyDnsInput.checked,
      includeDomains,
      bypass
    }
  });

  if (res && res.state) {
    render(res.state, res.servers, res.lastProxyError);
    saveBtn.textContent = 'Сохранено ✓';
    setTimeout(() => {
      saveBtn.textContent = 'Сохранить';
    }, 1200);
  }
});

checkIpBtn.addEventListener('click', async () => {
  ipResult.textContent = 'Проверяем IP…';
  ipResult.className = 'ip-text';
  const res = await browser.runtime.sendMessage({ cmd: 'checkIp' });
  if (res && res.ok) {
    ipResult.textContent = `Ваш IP в браузере: ${res.ip}`;
    ipResult.className = 'ip-text ok';
  } else {
    ipResult.textContent = (res && res.error) || 'Сервер не отвечает';
    ipResult.className = 'ip-text err';
  }
});

init();
