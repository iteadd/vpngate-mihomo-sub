import { buildProxyList, decodeProfile } from './subscription.mjs';

import { localizeWarning, resolveLocale, sourceLabel, subscriptionURL, translate } from './i18n.mjs';

const el = id => document.getElementById(id);
const preferenceKey = 'vpngate-mihomo-sub.language';
const queryLocale = new URL(location.href).searchParams.get('lang');
let savedLocale;
try { savedLocale = localStorage.getItem(preferenceKey); } catch { /* Storage can be disabled. */ }
const locale = resolveLocale(queryLocale, savedLocale);
const t = (key, values) => translate(locale, key, values);
const regions = new Intl.DisplayNames(locale, { type: 'region', style: 'short', fallback: 'none' });
const numbers = new Intl.NumberFormat(locale);
const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'medium' });
const unitFormat = unit => new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: 1 });
const day = unitFormat('day'), hour = unitFormat('hour'), minute = unitFormat('minute');
const millisecond = unitFormat('millisecond');
const selected = new Set();
let servers = [];
let visible = [];
let openServer;
let filename;
let editedYaml;
let toastTimer;

function region(server) {
  const code = server.countryShort || '';
  if (!/^[A-Z]{2}$/.test(code) || code === 'ZZ') return server.countryLong || t('unknown');
  const flag = String.fromCodePoint(...Array.from(code, letter => 127397 + letter.charCodeAt(0)));
  return flag + ' ' + (regions.of(code) || server.countryLong || code);
}

function duration(ms) {
  const minutes = Math.floor(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return day.format(Math.floor(hours / 24)) + ' ' + hour.format(hours % 24);
  if (hours > 0) return hour.format(hours) + ' ' + minute.format(minutes % 60);
  return minute.format(minutes);
}

function bandwidth(speed) {
  return (speed / 1e6).toLocaleString(locale, { maximumFractionDigits: 1 }) + ' Mbps';
}

function transport(server) {
  try {
    const raw = decodeProfile(server.configDataBase64);
    const match = /^\s*proto\s+(tcp|udp)(?:[46])?(?:-client)?\s*(?:[#;].*)?$/im.exec(raw);
    return match ? match[1].toUpperCase() : t('unknown');
  } catch {
    return t('unknown');
  }
}

function nodeRow(server) {
  const row = document.createElement('tr');
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.className = 'row-check';
  check.checked = selected.has(server);
  check.setAttribute('aria-label', t('selectServer', { ip: server.ip }));
  check.onchange = () => {
    if (check.checked) selected.add(server);
    else selected.delete(server);
    updateSelection();
  };
  row.insertCell().append(check);
  row.insertCell().textContent = region(server);
  const ip = document.createElement('span');
  ip.className = 'ip';
  ip.textContent = server.ip;
  const host = document.createElement('small');
  host.textContent = [server.hostName, server.transport].filter(Boolean).join(' · ');
  row.insertCell().append(ip, host);

  const source = row.insertCell();
  source.className = 'source';
  switch (sourceLabel(server.residentialCheck?.source)) {
    case 'ippure':
      source.textContent = t('ippureSource');
      source.title = t('ippureSourceHint');
      break;
    case 'hostname':
      source.textContent = t('hostnameSource');
      source.title = t('hostnameSourceHint');
      break;
    default:
      source.textContent = t('unknown');
  }

  for (const [className, text] of [
    ['score', numbers.format(server.score)],
    ['ping', server.ping > 0 ? millisecond.format(server.ping) : '—'],
    ['speed', bandwidth(server.speed)],
    ['sessions', numbers.format(server.numSessions)],
  ]) {
    const cell = row.insertCell();
    cell.className = className;
    cell.textContent = text;
  }
  const view = document.createElement('button');
  view.className = 'row-action';
  view.textContent = t('view');
  view.setAttribute('aria-label', t('viewServer', { ip: server.ip }));
  view.onclick = () => showNode(server);
  row.insertCell().append(view);
  return row;
}

function updateSelection() {
  const checked = visible.filter(server => selected.has(server)).length;
  const all = el('selectAllCheckbox');
  all.disabled = !visible.length;
  all.checked = checked > 0 && checked === visible.length;
  all.indeterminate = checked > 0 && checked < visible.length;
  el('bulkExportBtn').disabled = selected.size === 0;
  el('bulkExportBtn').textContent = t('export') + (selected.size ? ' (' + selected.size + ')' : '');
}

function render() {
  const search = el('searchInput').value.trim().toLowerCase();
  const country = el('countrySelect').value;
  const sort = el('sortSelect').value;
  visible = servers.filter(server => {
    if (country && country !== server.countryShort) return false;
    const fields = [server.hostName, server.ip, server.countryLong, server.countryShort, region(server), server.operator];
    return fields.some(field => String(field || '').toLowerCase().includes(search));
  }).sort((a, b) => {
    if (sort === 'ping') return (a.ping || Infinity) - (b.ping || Infinity);
    return b[sort] - a[sort];
  });
  el('list').replaceChildren(...visible.map(nodeRow));
  el('countBadge').textContent = visible.length === servers.length ? numbers.format(servers.length) : numbers.format(visible.length) + ' / ' + numbers.format(servers.length);
  el('emptyState').hidden = visible.length > 0;
  el('emptyState').textContent = servers.length ? t('noMatch') : t('none');
  updateSelection();
}

function fillCountries() {
  const select = el('countrySelect');
  const previous = select.value;
  const countries = new Map(servers.filter(server => server.countryShort).map(server => [server.countryShort, region(server)]));
  const options = [...countries].sort((a, b) => a[1].localeCompare(b[1], locale));
  select.replaceChildren(new Option(t('allCountries'), ''), ...options.map(([code, name]) => new Option(name, code)));
  if (countries.has(previous)) select.value = previous;
}

async function loadServers(force) {
  const refresh = el('refreshBtn');
  refresh.disabled = true;
  el('banner').hidden = true;
  const previousStatus = el('statusText').textContent;
  el('statusText').textContent = t('loading');
  try {
    const response = await fetch('./api/servers.json' + (force ? '?refresh=1' : ''), { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json().catch(() => null);
    if (!data || data.error || !Array.isArray(data.servers)) throw new Error(t('invalidData'));
    servers = data.servers.map(server => ({ ...server, transport: transport(server) }));
    selected.clear();
    fillCountries();
    render();
    const updatedAt = Date.parse(data.updatedAt);
    el('statusText').textContent = Number.isFinite(updatedAt) ? t('updated', { time: dates.format(updatedAt) }) : '';
  } catch (error) {
    el('banner').textContent = t('loadError') + ' ' + (error instanceof TypeError ? t('network') : error.message);
    el('banner').hidden = false;
    el('statusText').textContent = previousStatus;
    if (!servers.length) el('emptyState').textContent = t('retry');
  } finally {
    refresh.disabled = false;
  }
}

function conversionWarnings(warnings) {
  return warnings.map(reason => localizeWarning(locale, reason));
}

function setPreview(text, name, warnings = [], editable = false) {
  filename = name;
  const preview = el('configText');
  preview.value = text;
  preview.readOnly = !editable;
  preview.setAttribute('aria-label', t(preview.readOnly ? 'preview' : 'edit'));
  el('dialogStatus').textContent = '';
  const list = el('warnings');
  list.replaceChildren(...warnings.map(message => {
    const item = document.createElement('li');
    item.textContent = message;
    return item;
  }));
  list.hidden = !warnings.length;
  el('downloadConfig').textContent = t('download', { ext: name.endsWith('.ovpn') ? '.ovpn' : '.yaml' });
  el('copyConfig').disabled = !text.trim();
  el('downloadConfig').disabled = !text.trim();
}

function showFormat(format) {
  const isOvpn = format === 'ovpn';
  el('showOvpn').setAttribute('aria-pressed', String(isOvpn));
  el('showYaml').setAttribute('aria-pressed', String(!isOvpn));
  const stem = 'vpngate-' + openServer.ip.replace(/[^A-Za-z0-9.-]/g, '_');
  if (isOvpn) {
    try {
      setPreview(decodeProfile(openServer.configDataBase64), stem + '.ovpn');
    } catch {
      setPreview('', stem + '.ovpn', [t('decodeError')]);
    }
  } else {
    const { yaml, warnings } = buildProxyList([openServer]);
    setPreview(editedYaml ?? yaml, stem + '.yaml', conversionWarnings(warnings), Boolean(yaml));
  }
}

function showNode(server) {
  openServer = server;
  editedYaml = undefined;
  el('configTitle').textContent = region(server);
  el('configSub').textContent = server.ip + ' · ' + server.hostName;
  el('nodeDetails').hidden = false;
  el('nodeDetails').open = false;
  el('formats').hidden = false;
  const details = el('detailsList');
  details.replaceChildren();
  for (const [label, value] of [
    [t('transport'), server.transport], [t('score'), numbers.format(server.score)], [t('ping'), server.ping > 0 ? millisecond.format(server.ping) : '—'],
    [t('speed'), bandwidth(server.speed)], [t('sessions'), numbers.format(server.numSessions)],
    [t('uptime'), duration(server.uptime)], [t('users'), numbers.format(server.totalUsers)],
    [t('traffic'), numbers.format(server.totalTraffic) + ' B'], [t('logs'), server.logType],
    [t('operator'), server.operator], [t('notes'), server.message],
  ]) {
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = value || '—';
    details.append(term, description);
  }
  showFormat('ovpn');
  el('configDialog').showModal();
}

function showBulk() {
  openServer = undefined;
  const { yaml, count, warnings } = buildProxyList([...selected]);
  el('configTitle').textContent = t('export');
  el('configSub').textContent = t('bulkStats', { selected: numbers.format(selected.size), count: numbers.format(count) });
  el('formats').hidden = true;
  el('nodeDetails').hidden = true;
  setPreview(yaml, 'vpngate-mihomo-proxies.yaml', conversionWarnings(warnings), count > 0);
  el('configDialog').showModal();
}

async function copy(text, isConfig) {
  let message;
  try {
    await navigator.clipboard.writeText(text);
    message = isConfig ? t('copiedConfig') : t('copiedURL');
  } catch {
    if (isConfig) {
      el('configText').focus();
      el('configText').select();
    } else {
      const range = document.createRange();
      range.selectNodeContents(el('subscriptionLink'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    message = t('manual');
  }
  if (isConfig) {
    el('dialogStatus').textContent = message;
  } else {
    const toast = el('toast');
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
  }
}

function downloadConfig() {
  // Textareas normalize line endings. Download the original bytes for .ovpn.
  const contents = filename.endsWith('.ovpn')
    ? Uint8Array.from(atob(openServer.configDataBase64), ch => ch.charCodeAt(0))
    : el('configText').value;
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function applyLocale() {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.title = 'VPN Gate · ' + t('browser');
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll('[data-label]')) {
    element.setAttribute('aria-label', t(element.dataset.label));
  }
  el('searchInput').placeholder = t('placeholder');
  el('emptyState').textContent = t('loading');
  el('guideImage').alt = t('diagram');
  el('guideLink').href = './docs/images/' + locale + '-guide.png';
  el('guideImage').src = el('guideLink').href;
  el('language').value = locale;
  el('readmeLink').href = locale === 'en'
    ? 'https://github.com/webLiang/vpngate-mihomo-sub#readme'
    : 'https://github.com/webLiang/vpngate-mihomo-sub/blob/main/README.' + locale + '.md';
}

applyLocale();
el('language').onchange = event => {
  const chosen = event.target.value;
  try { localStorage.setItem(preferenceKey, chosen); } catch { /* The URL carries the choice. */ }
  const url = new URL(location.href);
  url.searchParams.set('lang', chosen);
  location.assign(url);
};
const subscriptionLink = el('subscriptionLink');
subscriptionLink.href = subscriptionURL(location.href);
subscriptionLink.textContent = subscriptionLink.href;
el('copySubscriptionBtn').onclick = () => copy(el('subscriptionLink').href, false);
el('refreshBtn').onclick = () => loadServers(true);
el('searchInput').oninput = render;
el('countrySelect').onchange = render;
el('sortSelect').onchange = render;
el('selectAllCheckbox').onchange = event => {
  for (const server of visible) {
    if (event.target.checked) selected.add(server);
    else selected.delete(server);
  }
  render();
};
el('bulkExportBtn').onclick = showBulk;
el('showOvpn').onclick = () => showFormat('ovpn');
el('showYaml').onclick = () => showFormat('yaml');
el('configText').oninput = event => {
  const text = event.target.value;
  if (openServer) editedYaml = text;
  el('copyConfig').disabled = !text.trim();
  el('downloadConfig').disabled = !text.trim();
};
el('copyConfig').onclick = () => copy(el('configText').value, true);
el('downloadConfig').onclick = downloadConfig;
el('closeDialog').onclick = () => el('configDialog').close();
loadServers(false);
