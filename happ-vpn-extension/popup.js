'use strict';

const powerBtn = document.getElementById('powerBtn');
const powerLabel = document.getElementById('powerLabel');
const endpointInfo = document.getElementById('endpointInfo');
const statusBadge = document.getElementById('statusBadge');
const ipResult = document.getElementById('ipResult');
const checkIpBtn = document.getElementById('checkIpBtn');
const serverListEl = document.getElementById('serverList');
const proxyDnsInput = document.getElementById('proxyDnsInput');
const bypassInput = document.getElementById('bypassInput');
const saveBtn = document.getElementById('saveBtn');

function render(state, servers, lastError) {
  const activeSrv = servers.find(s => s.id === state.serverId) || servers[0];

  powerBtn.classList.toggle('active', Boolean(state.enabled));
  powerBtn.setAttribute('aria-pressed', state.enabled ? 'true' : 'false');

  statusBadge.textContent = state.enabled ? 'ВКЛ' : 'ВЫКЛ';
  statusBadge.className = `badge ${state.enabled ? 'on' : 'off'}`;

  powerLabel.textContent = state.enabled ? 'VPN активен в Firefox' : 'VPN отключён';
  endpointInfo.textContent = `${activeSrv.name} · ${activeSrv.subtitle}`;

  serverListEl.innerHTML = '';
  servers.forEach(srv => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `server-item${srv.id === activeSrv.id ? ' active' : ''}`;
    btn.innerHTML = `
      <div class="server-info">
        <span class="server-name">${srv.name}</span>
        <span class="server-sub">${srv.subtitle}</span>
      </div>
      <span class="server-tag">${srv.badge}</span>
    `;
    btn.addEventListener('click', async () => {
      const res = await browser.runtime.sendMessage({ cmd: 'selectServer', serverId: srv.id });
      if (res && res.state) {
        render(res.state, res.servers, res.lastProxyError);
        ipResult.textContent = `Выбран ${srv.name}`;
        ipResult.className = 'ip-text';
      }
    });
    serverListEl.appendChild(btn);
  });

  proxyDnsInput.checked = Boolean(state.proxyDNS);
  bypassInput.value = Array.isArray(state.bypass) ? state.bypass.join(', ') : '';

  if (lastError && state.enabled) {
    ipResult.textContent = `Ошибка: ${lastError}`;
    ipResult.className = 'ip-text err';
  }
}

async function init() {
  const res = await browser.runtime.sendMessage({ cmd: 'getState' });
  if (res && res.state && res.servers) {
    render(res.state, res.servers, res.lastProxyError);
  }
}

powerBtn.addEventListener('click', async () => {
  const res = await browser.runtime.sendMessage({ cmd: 'toggle' });
  if (res && res.state && res.servers) {
    render(res.state, res.servers, res.lastProxyError);
    ipResult.textContent = res.state.enabled
      ? 'VPN включён · нажмите «Проверить IP»'
      : 'Прямое соединение восстановлено';
    ipResult.className = 'ip-text';
  }
});

saveBtn.addEventListener('click', async () => {
  const bypass = bypassInput.value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const res = await browser.runtime.sendMessage({
    cmd: 'saveState',
    patch: {
      proxyDNS: proxyDnsInput.checked,
      bypass
    }
  });

  if (res && res.state && res.servers) {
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
    ipResult.textContent = `Ваш IP в Firefox: ${res.ip}`;
    ipResult.className = 'ip-text ok';
  } else {
    ipResult.textContent = (res && res.error) || 'Сервер не отвечает';
    ipResult.className = 'ip-text err';
  }
});

init();
