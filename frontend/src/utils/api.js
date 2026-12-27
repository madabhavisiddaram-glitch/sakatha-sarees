import { shrink } from './shrink.js';

// Leave VITE_API_URL empty when the backend serves this site or during local development.
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'admin-token';

let token = null;
try {
  token = sessionStorage.getItem(TOKEN_KEY);
} catch {
  // Storage can be blocked. The admin then signs in again after a reload.
}

export const isSignedIn = () => Boolean(token);

export function setToken(value) {
  token = value;
  try {
    if (value) sessionStorage.setItem(TOKEN_KEY, value);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // See above.
  }
}

async function shrinkAll(form) {
  const small = new FormData();
  for (const file of form.getAll('images')) small.append('images', await shrink(file), file.name);
  return small;
}

async function request(method, path, body) {
  const headers = {};
  if (token && path.startsWith('/admin')) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method,
      headers,
      body: isForm || !body ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('We could not reach the shop. Check your internet and try again.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.message ?? 'Something went wrong. Please try again.');
    throw Object.assign(error, { status: response.status, fields: data?.fields });
  }
  return data;
}

export const get = (path) => request('GET', path);
export const post = async (path, body) =>
  request('POST', path, body instanceof FormData ? await shrinkAll(body) : body);
export const patch = (path, body) => request('PATCH', path, body);
export const put = (path, body) => request('PUT', path, body);
export const del = (path) => request('DELETE', path);

// Uploaded photos come from the backend. Sample photos are part of this site.
export const photoUrl = (url) => (url.startsWith('/api/') ? BASE + url : url);
