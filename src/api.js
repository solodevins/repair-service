export const API_URL_KEY = 'repair-service-api-url';

export const STATUS_LABELS = {
  accepted: 'Принята',
  diagnostics: 'Диагностика',
  awaiting_approval: 'Ждёт согласования',
  awaiting_parts: 'Ожидание запчастей',
  in_repair: 'В ремонте',
  ready_for_pickup: 'Готова к выдаче',
  issued: 'Выдана',
  rejected: 'Отказ',
};

export const STATUS_ORDER = Object.keys(STATUS_LABELS);

export function normalizeApiUrl(value) {
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Адрес должен начинаться с http:// или https://');
  }
  return url.href.replace(/\/+$/, '');
}

export function apiErrorMessage(error) {
  const detail = error?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => `${item.loc?.at(-1) ?? 'Поле'}: ${item.msg}`).join('. ');
  }
  if (error instanceof TypeError) return 'Не удалось связаться с сервером. Проверьте адрес и доступность API.';
  return 'Не удалось выполнить запрос. Попробуйте ещё раз.';
}

export function createApi(baseUrl, fetchImpl = fetch) {
  const base = normalizeApiUrl(baseUrl);

  async function request(path, options = {}) {
    const response = await fetchImpl(`${base}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
    if (!response.ok) {
      let payload = {};
      try { payload = await response.json(); } catch { /* use generic response message */ }
      const error = new Error(apiErrorMessage(payload));
      error.detail = payload.detail;
      error.status = response.status;
      throw error;
    }
    if (response.status === 204) return null;
    return response.json();
  }

  const json = (method, body) => ({ method, body: JSON.stringify(body) });
  return {
    health: () => request('/health'),
    clients: () => request('/api/clients/'),
    createClient: (data) => request('/api/clients/', json('POST', data)),
    devices: () => request('/api/devices/'),
    createDevice: (data) => request('/api/devices/', json('POST', data)),
    repairs: () => request('/api/repairs/'),
    createRepair: (data) => request('/api/repairs/', json('POST', data)),
    updateStatus: (id, data) => request(`/api/repairs/${id}/status`, json('PATCH', data)),
    updateDiagnostics: (id, diagnostic_result) => request(`/api/repairs/${id}/diagnostics`, json('PATCH', { diagnostic_result })),
    updateCost: (id, data) => request(`/api/repairs/${id}/cost`, json('PATCH', data)),
    history: (id) => request(`/api/repairs/${id}/history`),
  };
}
