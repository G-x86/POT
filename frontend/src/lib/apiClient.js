const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class APIError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', fields } = {}) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new APIError('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองอีกครั้ง', { code: 'NETWORK_ERROR' });
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const error = payload?.error;
    throw new APIError(error?.message || 'เกิดข้อผิดพลาด ลองอีกครั้ง', {
      status: response.status,
      code: error?.code || 'HTTP_ERROR',
      fields: error?.fields,
    });
  }

  return payload;
}
