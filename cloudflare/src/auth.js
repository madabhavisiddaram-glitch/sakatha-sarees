import { HttpError } from '../../backend/src/errors.js';
import { str } from '../../backend/src/validate.js';

const encoder = new TextEncoder();
const base64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function secrets(env) {
  const email = str(env.ADMIN_EMAIL).toLowerCase();
  const password = str(env.ADMIN_PASSWORD);
  const secret = str(env.JWT_SECRET);
  if (!email.includes('@') || password.length < 10 || secret.length < 32) {
    throw new HttpError(503, 'Admin sign-in is not set up yet. Add ADMIN_EMAIL, ADMIN_PASSWORD and JWT_SECRET.');
  }
  // Changing the password also signs out everyone who used the old one.
  return { email, password, key: `${secret}:${email}:${password}` };
}

async function same(a, b) {
  const [x, y] = await Promise.all([a, b].map((v) => crypto.subtle.digest('SHA-256', encoder.encode(v))));
  return crypto.subtle.timingSafeEqual(x, y);
}

async function sign(text, key) {
  const hmac = await crypto.subtle.importKey('raw', encoder.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return base64url(await crypto.subtle.sign('HMAC', hmac, encoder.encode(text)));
}

// A token is "expiry.signature" and lasts 12 hours.
export async function login(env, body) {
  const { email, password, key } = secrets(env);
  const emailOk = await same(str(body?.email).toLowerCase(), email);
  const passwordOk = await same(str(body?.password), password);
  if (!emailOk || !passwordOk) throw new HttpError(401, 'The email or password is not right.');
  const expires = String(Date.now() + 12 * 60 * 60 * 1000);
  return `${expires}.${await sign(expires, key)}`;
}

export async function requireAdmin(env, request) {
  const { key } = secrets(env);
  const [scheme, token = ''] = (request.headers.get('authorization') ?? '').split(' ');
  const [expires = '', signature = ''] = token.split('.');
  const ok = scheme === 'Bearer' && Number(expires) > Date.now() && (await same(signature, await sign(expires, key)));
  if (!ok) throw new HttpError(401, 'Please sign in again.');
}
