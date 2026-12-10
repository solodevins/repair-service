import './styles.css';
import { apiErrorMessage, createApi, normalizeApiUrl, API_URL_KEY, STATUS_LABELS, STATUS_ORDER } from './api.js';

const root = document.querySelector('#app');
const savedUrl = localStorage.getItem(API_URL_KEY) || 'http://localhost:8000';
const state = {
  apiUrl: savedUrl,
  api: null,
  online: false,
  busy: false,
  page: 'repairs',
  search: '',
  statusFilter: 'all',
  clients: [],
  devices: [],
  repairs: [],
  modal: null,
  toast: '',
};

const esc = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const money = (value) => value == null ? '—' : `${new Intl.NumberFormat('ru-RU').format(Number(value))} ₽`;
const date = (value) => value ? new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(new Date(value)) : '—';
const clientFor = (deviceId) => {
  const device = state.devices.find((item) => item.id === deviceId);
  return { device, client: state.clients.find((item) => item.id === device?.client_id) };
};
const deviceName = (device) => device ? `${device.manufacturer} ${device.model}` : 'Устройство не найдено';

function render() {
  const currentRepairs = state.repairs.filter((repair) => {
    const { device, client } = clientFor(repair.device_id);
    const text = `${repair.id} ${repair.problem_description} ${deviceName(device)} ${client?.full_name ?? ''} ${client?.phone ?? ''}`.toLowerCase();
    return (state.statusFilter === 'all' || repair.status === state.statusFilter) && text.includes(state.search.toLowerCase());
  });
  const active = state.repairs.filter((repair) => !['issued', 'rejected'].includes(repair.status)).length;
  const ready = state.repairs.filter((repair) => repair.status === 'ready_for_pickup').length;
  const uniqueClients = new Set(state.devices.map((device) => device.client_id)).size;

  root.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <a class="brand" href="#repairs" aria-label="Ремонтная — главная"><span class="brand-mark">R</span><span>ремонтная<small>сервис заявок</small></span></a>
        <div class="side-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <nav class="nav-list" aria-label="Основная навигация">
          ${navItem('repairs', 'Заявки', '▤', state.repairs.length)}
          ${navItem('devices', 'Устройства', '▣', state.devices.length)}
          ${navItem('clients', 'Клиенты', '♙', state.clients.length)}
        </nav>
        <div class="sidebar-bottom">
          <div class="connection-card"><span class="connection-dot ${state.online ? 'online' : ''}"></span><div><b>${state.online ? 'Сервер доступен' : 'Нет соединения'}</b><small>${esc(state.apiUrl)}</small></div></div>
          <button class="sidebar-link" data-action="open-settings"><span>⚙</span> Настройки API</button>
          <div class="user-chip"><span class="avatar">М</span><div><b>Мастерская</b><small>Панель администратора</small></div></div>
        </div>
      </aside>
      <main class="main-area">
        <header class="topbar"><div class="breadcrumbs">Мастерская <span>/</span> ${state.page === 'repairs' ? 'Заявки' : state.page === 'devices' ? 'Устройства' : 'Клиенты'}</div><div class="topbar-right"><span class="connection-pill ${state.online ? 'online' : ''}"><i></i>${state.online ? 'Подключено' : 'Не подключено'}</span><button class="icon-button" data-action="refresh" title="Обновить данные" aria-label="Обновить данные">↻</button></div></header>
        <div class="page-content">
          ${state.page === 'repairs' ? repairsPage(currentRepairs, active, ready, uniqueClients) : state.page === 'devices' ? devicesPage() : clientsPage()}
        </div>
      </main>
      ${state.modal ? renderModal() : ''}
      ${state.toast ? `<div class="toast" role="status">${esc(state.toast)}</div>` : ''}
    </div>`;
  bindEvents();
}

function navItem(page, label, icon, count) {
  return `<button class="nav-item ${state.page === page ? 'selected' : ''}" data-page="${page}"><span class="nav-icon">${icon}</span><span>${label}</span><span class="nav-count">${count}</span></button>`;
}

function pageHeader(title, subtitle, action, label) {
  return `<div class="page-heading"><div><div class="eyebrow">МАСТЕРСКАЯ · УПРАВЛЕНИЕ</div><h1>${title}</h1><p>${subtitle}</p></div><button class="button primary" data-action="${action}"><span>＋</span>${label}</button></div>`;
}

function repairsPage(repairs, active, ready, clientsCount) {
  const rows = repairs.map((repair) => {
    const { device, client } = clientFor(repair.device_id);
    return `<tr data-action="details" data-id="${repair.id}" tabindex="0" role="button">
      <td><span class="request-id">#${repair.id.toString().padStart(4, '0')}</span><span class="muted cell-sub">${date(repair.received_at)}</span></td>
      <td><span class="cell-title">${esc(deviceName(device))}</span><span class="muted cell-sub">${esc(device?.device_type ?? '')}${device?.serial_number ? ` · ${esc(device.serial_number)}` : ''}</span></td>
      <td><span class="cell-title">${esc(client?.full_name ?? 'Клиент не найден')}</span><span class="muted cell-sub">${esc(client?.phone ?? '')}</span></td>
      <td><span class="status-badge status-${esc(repair.status)}"><i></i>${esc(STATUS_LABELS[repair.status] ?? repair.status)}</span></td>
      <td class="cost-cell">${money(repair.final_cost ?? repair.estimated_cost)}</td><td><button class="row-more" data-action="details" data-id="${repair.id}" aria-label="Открыть заявку ${repair.id}">•••</button></td>
    </tr>`;
  }).join('');
  return `${pageHeader('Заявки на ремонт', 'Контролируйте приём, диагностику и выдачу техники.', 'new-repair', 'Новая заявка')}
    <section class="stats-grid">
      ${statCard('В работе', active, 'Активные заявки', '◷', 'blue')}
      ${statCard('Готовы к выдаче', ready, 'Можно забрать', '✓', 'green')}
      ${statCard('Клиенты', clientsCount, 'С устройствами в базе', '♙', 'violet')}
      ${statCard('Всего заявок', state.repairs.length, 'За всё время', '▤', 'amber')}
    </section>
    <section class="panel table-panel"><div class="panel-heading"><div><h2>Последние заявки</h2><p>${repairs.length} ${plural(repairs.length, 'заявка', 'заявки', 'заявок')} в списке</p></div><button class="button secondary small" data-action="refresh">Обновить</button></div>
      <div class="toolbar"><label class="search-box"><span>⌕</span><input id="search" value="${esc(state.search)}" placeholder="Поиск по заявкам, клиентам, устройствам…" /></label><label class="select-wrap"><span>Статус:</span><select id="status-filter"><option value="all">Все статусы</option>${STATUS_ORDER.map((status) => `<option value="${status}" ${state.statusFilter === status ? 'selected' : ''}>${STATUS_LABELS[status]}</option>`).join('')}</select><b>⌄</b></label></div>
      <div class="table-scroll"><table><thead><tr><th>ЗАЯВКА</th><th>УСТРОЙСТВО</th><th>КЛИЕНТ</th><th>СТАТУС</th><th>СТОИМОСТЬ</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="6"><div class="empty-state"><span>▤</span><b>${state.online ? 'Заявок пока нет' : 'Подключите backend'}</b><p>${state.online ? 'Создайте первую заявку на ремонт.' : 'Укажите адрес API сервера в настройках.'}</p>${state.online ? '<button class="button primary small" data-action="new-repair">＋ Новая заявка</button>' : '<button class="button secondary small" data-action="open-settings">Настроить подключение</button>'}</div></td></tr>`}</tbody></table></div>
      <div class="table-footer"><span>Показано ${repairs.length} из ${state.repairs.length}</span><span class="updated-label">Данные загружаются напрямую из API</span></div>
    </section>`;
}

function statCard(title, value, note, icon, color) {
  return `<article class="stat-card"><div class="stat-icon ${color}">${icon}</div><div><span class="stat-title">${title}</span><strong>${value}</strong><small>${note}</small></div><span class="stat-spark ${color}">⌁</span></article>`;
}

function devicesPage() {
  const rows = state.devices.map((device) => {
    const client = state.clients.find((item) => item.id === device.client_id);
    const repairCount = state.repairs.filter((repair) => repair.device_id === device.id).length;
    return `<tr><td><span class="request-id">#${device.id}</span></td><td><span class="cell-title">${esc(deviceName(device))}</span><span class="muted cell-sub">${esc(device.device_type)}</span></td><td>${esc(device.serial_number)}</td><td>${esc(client?.full_name ?? '—')}<span class="muted cell-sub">${esc(client?.phone ?? '')}</span></td><td>${repairCount}</td></tr>`;
  }).join('');
  return `${pageHeader('Устройства', 'Техника клиентов и история обращений.', 'new-device', 'Добавить устройство')}
    <section class="panel table-panel"><div class="panel-heading"><div><h2>Каталог устройств</h2><p>${state.devices.length} устройств в базе</p></div></div><div class="table-scroll"><table><thead><tr><th>ID</th><th>УСТРОЙСТВО</th><th>СЕРИЙНЫЙ НОМЕР</th><th>ВЛАДЕЛЕЦ</th><th>ЗАЯВОК</th></tr></thead><tbody>${rows || `<tr><td colspan="5"><div class="empty-state"><span>▣</span><b>Устройств пока нет</b><p>Добавьте устройство клиента, чтобы принять заявку.</p><button class="button primary small" data-action="new-device">＋ Добавить устройство</button></div></td></tr>`}</tbody></table></div></section>`;
}

function clientsPage() {
  const rows = state.clients.map((client) => {
    const devices = state.devices.filter((device) => device.client_id === client.id).length;
    return `<tr><td><span class="request-id">#${client.id}</span></td><td><span class="cell-title">${esc(client.full_name)}</span></td><td>${esc(client.phone)}</td><td>${esc(client.email ?? '—')}</td><td>${devices}</td><td>${date(client.created_at)}</td></tr>`;
  }).join('');
  return `${pageHeader('Клиенты', 'Контактные данные и закреплённая техника.', 'new-client', 'Добавить клиента')}
    <section class="panel table-panel"><div class="panel-heading"><div><h2>Клиентская база</h2><p>${state.clients.length} клиентов</p></div></div><div class="table-scroll"><table><thead><tr><th>ID</th><th>ИМЯ</th><th>ТЕЛЕФОН</th><th>EMAIL</th><th>УСТРОЙСТВ</th><th>ДАТА</th></tr></thead><tbody>${rows || `<tr><td colspan="6"><div class="empty-state"><span>♙</span><b>Клиентов пока нет</b><p>Добавьте клиента, чтобы зарегистрировать устройство.</p><button class="button primary small" data-action="new-client">＋ Добавить клиента</button></div></td></tr>`}</tbody></table></div></section>`;
}

function renderModal() {
  if (state.modal.type === 'settings') return settingsModal();
  if (state.modal.type === 'new-client') return formModal('Новый клиент', 'Контактные данные владельца техники.', `<label>ФИО<input name="full_name" required minlength="2" maxlength="150" placeholder="Например, Анна Смирнова" /></label><div class="form-row"><label>Телефон<input name="phone" required minlength="5" maxlength="20" placeholder="+7 900 000-00-00" /></label><label>Email <span class="optional">необязательно</span><input name="email" type="email" placeholder="name@example.com" /></label></div>`);
  if (state.modal.type === 'new-device') return formModal('Новое устройство', 'Привяжите технику к существующему клиенту.', `<label>Владелец<select name="client_id" required>${clientOptions()}</select></label><div class="form-row"><label>Тип устройства<input name="device_type" required minlength="2" placeholder="Ноутбук, смартфон…" /></label><label>Производитель<input name="manufacturer" required placeholder="Apple, Lenovo…" /></label></div><div class="form-row"><label>Модель<input name="model" required placeholder="MacBook Pro 14" /></label><label>Серийный номер<input name="serial_number" required placeholder="Серийный номер" /></label></div>`, state.clients.length === 0 ? '<p class="inline-note">Сначала добавьте клиента.</p>' : '');
  if (state.modal.type === 'new-repair') return formModal('Новая заявка', 'Зарегистрируйте технику и опишите неисправность.', `<label>Устройство<select name="device_id" required>${deviceOptions()}</select></label><label>Описание проблемы<textarea name="problem_description" required minlength="5" rows="4" placeholder="Опишите неисправность со слов клиента…"></textarea></label>`, state.devices.length === 0 ? '<p class="inline-note">Сначала добавьте клиента и устройство.</p>' : '');
  if (state.modal.type === 'details') return detailsModal();
  return '';
}

function clientOptions() { return state.clients.map((client) => `<option value="${client.id}">${esc(client.full_name)} · ${esc(client.phone)}</option>`).join('') || '<option value="">Нет клиентов</option>'; }
function deviceOptions() { return state.devices.map((device) => { const client = state.clients.find((item) => item.id === device.client_id); return `<option value="${device.id}">${esc(deviceName(device))} · ${esc(client?.full_name ?? 'Клиент #' + device.client_id)}</option>`; }).join('') || '<option value="">Нет устройств</option>'; }

function settingsModal() {
  return `<div class="modal-backdrop" data-action="close-modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-action="close-modal" aria-label="Закрыть">×</button><div class="modal-kicker">ПОДКЛЮЧЕНИЕ</div><h2 id="modal-title">Настройки API</h2><p class="modal-description">Укажите корневой адрес FastAPI сервера. Настройка сохранится в этом браузере.</p><form id="settings-form"><label>Адрес сервера<input name="api_url" type="url" required value="${esc(state.apiUrl)}" placeholder="http://localhost:8000" /><small>Локально: http://localhost:8000 · Swagger: /docs</small></label><div class="modal-actions"><button type="button" class="button secondary" data-action="close-modal">Отмена</button><button type="submit" class="button primary">Сохранить и подключить</button></div></form></section></div>`;
}

function formModal(title, description, fields, notice = '') {
  return `<div class="modal-backdrop" data-action="close-modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-action="close-modal" aria-label="Закрыть">×</button><div class="modal-kicker">МАСТЕРСКАЯ · НОВАЯ ЗАПИСЬ</div><h2 id="modal-title">${title}</h2><p class="modal-description">${description}</p>${notice}<form id="entity-form" ${notice ? 'data-disabled="true"' : ''}>${fields}<div class="modal-actions"><button type="button" class="button secondary" data-action="close-modal">Отмена</button><button type="submit" class="button primary" ${notice ? 'disabled' : ''}>Сохранить</button></div></form></section></div>`;
}

function detailsModal() {
  const repair = state.repairs.find((item) => item.id === state.modal.id);
  if (!repair) return '';
  const { device, client } = clientFor(repair.device_id);
  const nextStatuses = STATUS_ORDER.filter((status) => status !== repair.status);
  return `<div class="modal-backdrop" data-action="close-modal"><section class="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" data-action="close-modal" aria-label="Закрыть">×</button><div class="modal-kicker">ЗАЯВКА #${repair.id.toString().padStart(4, '0')} · ПРИНЯТА ${date(repair.received_at)}</div><h2 id="modal-title">${esc(deviceName(device))}</h2><p class="modal-description">${esc(client?.full_name ?? 'Клиент не найден')} · ${esc(client?.phone ?? '')}</p><div class="detail-status"><span class="status-badge status-${esc(repair.status)}"><i></i>${esc(STATUS_LABELS[repair.status] ?? repair.status)}</span><span class="muted">${esc(device?.serial_number ?? '')}</span></div><div class="detail-grid"><div class="detail-block"><h3>Неисправность</h3><p>${esc(repair.problem_description)}</p></div><div class="detail-block"><h3>Диагностика</h3><p>${esc(repair.diagnostic_result || 'Пока не заполнена')}</p></div></div><div class="detail-grid compact"><div class="detail-block"><h3>Оценочная стоимость</h3><p>${money(repair.estimated_cost)}</p></div><div class="detail-block"><h3>Итоговая стоимость</h3><p>${money(repair.final_cost)}</p></div></div><div class="detail-actions"><form id="status-form"><label>Изменить статус<select name="status">${nextStatuses.map((status) => `<option value="${status}">${STATUS_LABELS[status]}</option>`).join('')}</select></label><label>Комментарий<input name="comment" placeholder="Комментарий к изменению" /></label><button class="button secondary" type="submit">Обновить статус</button></form><form id="diagnostics-form"><label>Результат диагностики<textarea name="diagnostic_result" required minlength="3" rows="2" placeholder="Что обнаружил мастер?">${esc(repair.diagnostic_result ?? '')}</textarea></label><button class="button secondary" type="submit">Сохранить диагностику</button></form><form id="cost-form"><label>Оценка, ₽<input name="estimated_cost" type="number" min="0" step="0.01" value="${esc(repair.estimated_cost ?? '')}" /></label><label>Итог, ₽<input name="final_cost" type="number" min="0" step="0.01" value="${esc(repair.final_cost ?? '')}" /></label><button class="button secondary" type="submit">Сохранить стоимость</button></form></div><div class="history-section"><h3>История статусов</h3><div id="history-list" class="history-list"><span class="muted">Загрузка истории…</span></div></div></section></div>`;
}

function bindEvents() {
  root.querySelectorAll('[data-page]').forEach((button) => button.addEventListener('click', () => { state.page = button.dataset.page; render(); }));
  root.querySelectorAll('[data-action]').forEach((button) => button.addEventListener('click', (event) => {
    if (event.target.closest('form')) return;
    const action = button.dataset.action;
    if (action === 'open-settings') { state.modal = { type: 'settings' }; render(); }
    if (action === 'close-modal' && event.target === button) { state.modal = null; render(); }
    if (action === 'new-client') { state.modal = { type: 'new-client' }; render(); }
    if (action === 'new-device') { state.modal = { type: 'new-device' }; render(); }
    if (action === 'new-repair') { state.modal = { type: 'new-repair' }; render(); }
    if (action === 'details') { state.modal = { type: 'details', id: Number(button.dataset.id) }; render(); loadHistory(Number(button.dataset.id)); }
    if (action === 'refresh') loadData();
  }));
  root.querySelector('#search')?.addEventListener('input', (event) => { state.search = event.target.value; const pos = event.target.selectionStart; render(); const input = root.querySelector('#search'); input.focus(); input.setSelectionRange(pos, pos); });
  root.querySelector('#status-filter')?.addEventListener('change', (event) => { state.statusFilter = event.target.value; render(); });
  root.querySelector('#settings-form')?.addEventListener('submit', saveSettings);
  root.querySelector('#entity-form')?.addEventListener('submit', saveEntity);
  root.querySelector('#status-form')?.addEventListener('submit', updateStatus);
  root.querySelector('#diagnostics-form')?.addEventListener('submit', updateDiagnostics);
  root.querySelector('#cost-form')?.addEventListener('submit', updateCost);
}

async function saveSettings(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    state.apiUrl = normalizeApiUrl(form.get('api_url'));
    localStorage.setItem(API_URL_KEY, state.apiUrl);
    state.api = createApi(state.apiUrl);
    state.modal = null;
    await loadData();
  } catch (error) { notify(error.message || apiErrorMessage(error)); }
}

async function loadData() {
  if (!state.api) {
    try { state.api = createApi(state.apiUrl); } catch { state.online = false; render(); return; }
  }
  state.busy = true;
  try {
    const [health, clients, devices, repairs] = await Promise.all([state.api.health(), state.api.clients(), state.api.devices(), state.api.repairs()]);
    state.online = health?.status === 'healthy';
    state.clients = clients;
    state.devices = devices;
    state.repairs = [...repairs].sort((a, b) => b.id - a.id);
  } catch (error) {
    state.online = false;
    if (!state.repairs.length) notify(apiErrorMessage(error));
  } finally { state.busy = false; render(); }
}

async function saveEntity(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (form.dataset.disabled) return;
  const data = Object.fromEntries(new FormData(form));
  try {
    if (state.modal.type === 'new-client') {
      if (!data.email) delete data.email;
      await state.api.createClient(data);
      state.page = 'clients';
    } else if (state.modal.type === 'new-device') {
      data.client_id = Number(data.client_id);
      await state.api.createDevice(data);
      state.page = 'devices';
    } else {
      data.device_id = Number(data.device_id);
      await state.api.createRepair(data);
      state.page = 'repairs';
    }
    state.modal = null;
    await loadData();
    notify('Запись успешно создана');
  } catch (error) { notify(apiErrorMessage(error)); }
}

async function updateStatus(event) {
  event.preventDefault();
  const id = state.modal.id;
  const data = Object.fromEntries(new FormData(event.currentTarget));
  if (!data.comment) delete data.comment;
  try { await state.api.updateStatus(id, data); await loadData(); state.modal = { type: 'details', id }; render(); loadHistory(id); notify('Статус заявки обновлён'); }
  catch (error) { notify(apiErrorMessage(error)); }
}

async function updateDiagnostics(event) {
  event.preventDefault();
  const id = state.modal.id;
  try { await state.api.updateDiagnostics(id, new FormData(event.currentTarget).get('diagnostic_result')); await loadData(); state.modal = { type: 'details', id }; render(); loadHistory(id); notify('Диагностика сохранена'); }
  catch (error) { notify(apiErrorMessage(error)); }
}

async function updateCost(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const asNumber = (value) => value === '' ? null : Number(value);
  const id = state.modal.id;
  try { await state.api.updateCost(id, { estimated_cost: asNumber(form.get('estimated_cost')), final_cost: asNumber(form.get('final_cost')) }); await loadData(); state.modal = { type: 'details', id }; render(); loadHistory(id); notify('Стоимость сохранена'); }
  catch (error) { notify(apiErrorMessage(error)); }
}

async function loadHistory(id) {
  try {
    const history = await state.api.history(id);
    const list = root.querySelector('#history-list');
    if (!list || state.modal?.id !== id) return;
    list.innerHTML = history.map((entry) => `<div class="history-item"><span class="history-dot"></span><div><b>${esc(STATUS_LABELS[entry.new_status] ?? entry.new_status)}</b><small>${esc(entry.comment ?? '')}</small><time>${esc(date(entry.changed_at))}</time></div></div>`).join('') || '<span class="muted">История пока пуста</span>';
  } catch { const list = root.querySelector('#history-list'); if (list) list.innerHTML = '<span class="muted">Не удалось загрузить историю</span>'; }
}

function notify(message) {
  state.toast = message;
  render();
  window.clearTimeout(notify.timeout);
  notify.timeout = window.setTimeout(() => { state.toast = ''; render(); }, 3200);
}

function plural(count, one, few, many) { const n = Math.abs(count) % 100; const last = n % 10; return n > 10 && n < 20 ? many : last > 1 && last < 5 ? few : last === 1 ? one : many; }

render();
loadData();
