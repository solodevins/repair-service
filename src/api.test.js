import { describe, expect, it, vi } from 'vitest';
import { apiErrorMessage, createApi, normalizeApiUrl } from './api.js';

describe('API configuration', () => {
  it('normalizes a server URL and removes trailing slashes', () => {
    expect(normalizeApiUrl('  http://localhost:8000/// ')).toBe('http://localhost:8000');
  });

  it('rejects invalid and unsupported URLs', () => {
    expect(() => normalizeApiUrl('not a url')).toThrow();
    expect(() => normalizeApiUrl('ftp://localhost')).toThrow('http://');
  });
});

describe('API client', () => {
  it('sends JSON requests to the configured backend', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 201, json: async () => ({ id: 8 }) });
    const api = createApi('http://localhost:8000/', fetchImpl);
    await expect(api.createRepair({ device_id: 3, problem_description: 'Не включается' })).resolves.toEqual({ id: 8 });
    expect(fetchImpl).toHaveBeenCalledWith('http://localhost:8000/api/repairs/', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_id: 3, problem_description: 'Не включается' }),
    }));
  });

  it('turns backend validation errors into readable messages', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 422, json: async () => ({ detail: [{ loc: ['body', 'phone'], msg: 'Invalid phone' }] }) });
    await expect(createApi('http://localhost:8000', fetchImpl).clients()).rejects.toThrow('phone: Invalid phone');
  });
});

describe('error messages', () => {
  it('uses backend detail and reports network failures in Russian', () => {
    expect(apiErrorMessage({ detail: 'Client not found' })).toBe('Client not found');
    expect(apiErrorMessage(new TypeError('fetch failed'))).toContain('сервером');
  });
});
