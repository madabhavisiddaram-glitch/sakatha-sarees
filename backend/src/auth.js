import { createHash, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { HttpError } from './errors.js';
import { str } from './validate.js';

// Changing the password in .env also signs out everyone who used the old one.
const key = `${config.jwtSecret}:${config.adminEmail}:${config.adminPassword}`;

const digest = (value) => createHash('sha256').update(value).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

export function login(body) {
  const emailOk = same(str(body?.email).toLowerCase(), config.adminEmail);
  const passwordOk = same(str(body?.password), config.adminPassword);
  if (!emailOk || !passwordOk) throw new HttpError(401, 'The email or password is not right.');
  return jwt.sign({}, key, { subject: 'admin', expiresIn: '12h', algorithm: 'HS256' });
}

export function requireAdmin(req, _res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  try {
    if (scheme !== 'Bearer') throw new Error('No token');
    jwt.verify(token, key, { algorithms: ['HS256'], subject: 'admin' });
  } catch {
    throw new HttpError(401, 'Please sign in again.');
  }
  next();
}
