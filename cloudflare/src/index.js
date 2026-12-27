// The shop's API on Cloudflare Workers. It answers the same addresses as backend/, so the website is unchanged.
import { assertValid, HttpError } from '../../backend/src/errors.js';
import {
  isEmail,
  isPhoto,
  MAX_PHOTOS,
  readContact,
  readProduct,
  readSettings,
  slugify,
  str,
} from '../../backend/src/validate.js';
import { login, requireAdmin } from './auth.js';
import { newId, present, products, removeUnusedPhotos, settings, setUp, weaves } from './db.js';
import { mailReady, sendOrderEmails } from './mail.js';

const MAX_PHOTO = 1.5 * 1024 * 1024;

const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

async function readJson(request) {
  const text = await request.text();
  if (text.length > 100_000) throw new HttpError(413, 'That is too large to send.');
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new HttpError(400, 'The request could not be read.');
  }
}

// Allows only so many tries from one address in 15 minutes.
async function limit(db, request, name, most) {
  const key = `${name}:${request.headers.get('cf-connecting-ip') ?? 'local'}`;
  const now = Date.now();
  const { count } = await db
    .prepare(
      `INSERT INTO hits (key, count, until) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN until < ?3 THEN 1 ELSE count + 1 END,
         until = CASE WHEN until < ?3 THEN ?2 ELSE until END
       RETURNING count`,
    )
    .bind(key, now + 15 * 60 * 1000, now)
    .first();
  if (count > most) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
}

async function priceCart(db, requested) {
  const shop = await settings(db);
  const byId = new Map((await products(db)).map((product) => [product.id, present(product)]));
  const items = (Array.isArray(requested) ? requested : [])
    .slice(0, 100)
    .filter((item) => byId.has(item?.id) && Number.isInteger(item.qty) && item.qty > 0)
    .map((item) => {
      const product = byId.get(item.id);
      const qty = Math.min(item.qty, product.stock);
      return { product, qty, reduced: qty < item.qty, lineTotal: qty * product.finalPrice };
    });
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const saved = items.reduce((sum, { product, qty }) => sum + qty * (product.price - product.finalPrice), 0);
  const shipping = subtotal === 0 || subtotal >= shop.freeOver ? 0 : shop.shippingFee;
  return { items, subtotal, saved, shipping, total: subtotal + shipping, freeOver: shop.freeOver };
}

const saveMessage = (db, message) =>
  db.prepare('UPDATE messages SET data = ? WHERE id = ?').bind(JSON.stringify(message), message.id).run();

async function contact(request, env, ctx) {
  const db = env.DB;
  await limit(db, request, 'form', 20);
  const body = await readJson(request);
  const message = { id: newId(), ...readContact(body), createdAt: new Date().toISOString() };

  let order;
  if (Array.isArray(body.items) && body.items.length) {
    const cart = await priceCart(db, body.items);
    const items = cart.items
      .filter((item) => item.qty > 0)
      .map(({ product, qty }) => ({ name: product.name, qty, price: product.finalPrice }));
    if (!items.length) throw new HttpError(400, 'The sarees in your cart are sold out.');
    if (cart.items.length !== body.items.length || cart.items.some((item) => item.reduced)) {
      throw new HttpError(409, 'Stock has changed. Please check your cart and order again.');
    }
    if (message.phone.replace(/\D/g, '').length < 10) {
      throw new HttpError(400, 'Enter a phone number so our team can call you.');
    }
    order = { ...message, items, shipping: cart.shipping, total: cart.total };
    Object.assign(message, { isOrder: true, emailStatus: mailReady(env) ? 'sending' : 'off' });
  }

  await db
    .prepare('INSERT INTO messages VALUES (?, ?, ?)')
    .bind(message.id, message.createdAt, JSON.stringify(message))
    .run();

  if (order && mailReady(env)) {
    // Sends after the customer already has the answer.
    ctx.waitUntil(
      (async () => {
        const sent = await sendOrderEmails(env, { order, settings: await settings(db) });
        await saveMessage(db, { ...message, emailStatus: sent ? 'sent' : 'failed' });
      })().catch((error) => console.error(error)),
    );
  }
  return reply({ ok: true, emailing: Boolean(order) && mailReady(env) }, 201);
}

// The file's first bytes say what it is. The name and the browser's label are not trusted.
function photoType(bytes) {
  const text = String.fromCharCode(...bytes.slice(0, 12));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (text.startsWith('\x89PNG')) return 'image/png';
  if (text.startsWith('RIFF') && text.slice(8) === 'WEBP') return 'image/webp';
  return null;
}

async function upload(request, db) {
  if (Number(request.headers.get('content-length')) > MAX_PHOTOS * MAX_PHOTO + 10_000) {
    throw new HttpError(413, 'Those photos are too large.');
  }
  const files = (await request.formData()).getAll('images').filter((file) => typeof file !== 'string');
  if (!files.length) throw new HttpError(400, 'Choose a photo to upload.');
  if (files.length > MAX_PHOTOS) throw new HttpError(400, 'Upload up to 3 photos at a time.');

  // Photos uploaded but never saved on a saree are cleared after a day.
  const old = await db.prepare('SELECT id FROM photos WHERE created < ?').bind(Date.now() - 86_400_000).all();
  await removeUnusedPhotos(db, old.results.map(({ id }) => `/api/images/${id}`).slice(0, 20));

  const urls = [];
  for (const file of files) {
    if (file.size > MAX_PHOTO) throw new HttpError(400, 'This photo is too large. Try a smaller one.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = photoType(bytes);
    if (!type) throw new HttpError(400, 'Use JPG, PNG or WebP photos.');
    const id = newId();
    await db.prepare('INSERT INTO photos VALUES (?, ?, ?, ?)').bind(id, type, bytes, Date.now()).run();
    urls.push(`/api/images/${id}`);
  }
  return reply({ urls }, 201);
}

async function findProduct(db, id) {
  const data = await db.prepare('SELECT data FROM products WHERE id = ?').bind(id).first('data');
  if (!data) throw new HttpError(404, 'This saree is no longer in the shop.');
  return JSON.parse(data);
}

const weaveNames = async (db) => (await weaves(db)).map((weave) => weave.name);

async function admin(method, path, request, env) {
  const db = env.DB;
  if (method === 'POST' && path === '/login') {
    await limit(db, request, 'login', 10);
    return reply({ token: await login(env, await readJson(request)) });
  }
  await requireAdmin(env, request);
  const [, section, id] = path.split('/');

  if (method === 'GET' && section === 'session') return reply({ ok: true });
  if (method === 'POST' && section === 'images') return upload(request, db);

  if (method === 'GET' && section === 'inbox') {
    const messages = await db.prepare('SELECT data FROM messages ORDER BY created DESC LIMIT 500').all();
    const subscribers = await db
      .prepare('SELECT id, email, created AS createdAt FROM subscribers ORDER BY created DESC')
      .all();
    return reply({ messages: messages.results.map((row) => JSON.parse(row.data)), subscribers: subscribers.results });
  }

  if (method === 'PUT' && section === 'settings') {
    const data = readSettings(await readJson(request));
    await db.prepare('UPDATE settings SET data = ? WHERE id = 1').bind(JSON.stringify(data)).run();
    return reply(data);
  }

  if (method === 'POST' && section === 'products' && !id) {
    const data = readProduct(await readJson(request), await weaveNames(db));
    const taken = new Set((await products(db)).map((product) => product.slug));
    const base = slugify(data.name);
    let slug = base;
    for (let n = 2; taken.has(slug); n += 1) slug = `${base}-${n}`;
    const product = { id: newId(), slug, ...data };
    // New sarees go to the top of the list.
    await db
      .prepare('INSERT INTO products SELECT ?, ?, COALESCE(MIN(position), 0) - 1, ? FROM products')
      .bind(product.id, slug, JSON.stringify(product))
      .run();
    return reply(present(product), 201);
  }

  if (section === 'products' && id && (method === 'PATCH' || method === 'DELETE')) {
    const before = await findProduct(db, id);
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
      await removeUnusedPhotos(db, before.images);
      return reply({ ok: true });
    }
    const change = await readJson(request);
    const product = { ...before, ...readProduct({ ...before, ...change }, await weaveNames(db)) };
    await db.prepare('UPDATE products SET data = ? WHERE id = ?').bind(JSON.stringify(product), id).run();
    await removeUnusedPhotos(db, before.images);
    return reply(present(product));
  }

  if (method === 'PATCH' && section === 'weaves' && id) {
    const { photo } = await readJson(request);
    if (!isPhoto(photo)) throw new HttpError(400, 'Upload the photo again.');
    const before = (await weaves(db)).find((weave) => weave.slug === id);
    if (!before) throw new HttpError(404, 'This weave is no longer in the shop.');
    const weave = { ...before, photo };
    await db.prepare('UPDATE weaves SET data = ? WHERE slug = ?').bind(JSON.stringify(weave), id).run();
    await removeUnusedPhotos(db, [before.photo]);
    return reply(weave);
  }

  if (section === 'messages' && id && (method === 'PATCH' || method === 'DELETE')) {
    const data = await db.prepare('SELECT data FROM messages WHERE id = ?').bind(id).first('data');
    if (!data) throw new HttpError(404, 'This message has already been deleted.');
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM messages WHERE id = ?').bind(id).run();
      return reply({ ok: true });
    }
    const message = { ...JSON.parse(data), done: (await readJson(request)).done === true };
    await saveMessage(db, message);
    return reply(message);
  }

  throw new HttpError(404, 'Not found.');
}

async function api(request, env, ctx) {
  const db = env.DB;
  const { method } = request;
  const path = new URL(request.url).pathname.slice(4); // without "/api"
  await setUp(db);

  if (path.startsWith('/admin/')) return admin(method, path.slice(6), request, env);

  if (method === 'GET') {
    if (path === '/health') return reply({ ok: true });
    if (path === '/shop') return reply({ ...(await settings(db)), categories: await weaves(db) });
    if (path === '/products') return reply((await products(db)).map(present));

    const slug = path.match(/^\/products\/([\w-]+)$/)?.[1];
    if (slug) {
      const data = await db.prepare('SELECT data FROM products WHERE slug = ?').bind(slug).first('data');
      if (!data) throw new HttpError(404, 'This saree is no longer in the shop.');
      return reply(present(JSON.parse(data)));
    }

    const id = path.match(/^\/images\/([a-f0-9]{24})$/)?.[1];
    if (id) {
      const photo = await db.prepare('SELECT type, body FROM photos WHERE id = ?').bind(id).first();
      if (!photo) throw new HttpError(404, 'Photo not found.');
      return new Response(new Uint8Array(photo.body), {
        headers: {
          'Content-Type': photo.type,
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
  }

  if (method === 'POST') {
    if (path === '/cart') return reply(await priceCart(db, (await readJson(request)).items));
    if (path === '/contact') return contact(request, env, ctx);
    if (path === '/newsletter') {
      await limit(db, request, 'form', 20);
      const email = str((await readJson(request)).email).toLowerCase();
      assertValid(isEmail(email) ? {} : { email: 'Enter a valid email address.' });
      await db
        .prepare('INSERT OR IGNORE INTO subscribers VALUES (?, ?, ?)')
        .bind(email, newId(), new Date().toISOString())
        .run();
      return reply({ ok: true }, 201);
    }
  }

  throw new HttpError(404, 'Not found.');
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await api(request, env, ctx);
    } catch (error) {
      if (error instanceof HttpError) return reply({ message: error.message, fields: error.fields }, error.status);
      console.error(error);
      return reply({ message: 'Something went wrong. Please try again.' }, 500);
    }
  },
};
