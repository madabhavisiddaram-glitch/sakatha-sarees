// Everything is kept in one Cloudflare D1 database: the shop, orders and uploaded photos.
import sample from '../../backend/sample-data.json';

export const newId = () =>
  [...crypto.getRandomValues(new Uint8Array(12))].map((byte) => byte.toString(16).padStart(2, '0')).join('');

const FIRST_SETTINGS = {
  name: 'Saktha Sarees',
  email: 'hello@example.com',
  phone: '+91 00000 00000',
  whatsapp: '916362168219',
  instagram: '',
  address: 'Your shop address, City, State, PIN',
  hours: 'Monday to Saturday, 10 am to 6 pm',
  freeOver: 3500,
  shippingFee: 99,
  returnDays: 7,
  footerNote: 'Photos are samples from Pexels and Unsplash, not the exact sarees named.',
};

const TABLES = [
  'CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS weaves (slug TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, position INTEGER NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, created TEXT NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, id TEXT NOT NULL, created TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, type TEXT NOT NULL, body BLOB NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS hits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL)',
];

async function prepare(db) {
  await db.batch(TABLES.map((sql) => db.prepare(sql)));
  if (await db.prepare('SELECT 1 FROM settings').first()) return;
  // A batch is saved completely or not at all.
  await db.batch([
    ...sample.categories.map((weave, n) =>
      db.prepare('INSERT OR IGNORE INTO weaves VALUES (?, ?, ?)').bind(weave.slug, n, JSON.stringify(weave)),
    ),
    ...sample.products.map((item, n) => {
      const product = { id: newId(), ...item };
      return db
        .prepare('INSERT OR IGNORE INTO products VALUES (?, ?, ?, ?)')
        .bind(product.id, product.slug, n, JSON.stringify(product));
    }),
    db.prepare('INSERT OR IGNORE INTO settings VALUES (1, ?)').bind(JSON.stringify(FIRST_SETTINGS)),
  ]);
}

let ready;
export function setUp(db) {
  ready ??= prepare(db).catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

const parse = ({ results }) => results.map((row) => JSON.parse(row.data));

export const settings = async (db) => JSON.parse((await db.prepare('SELECT data FROM settings').first('data')));
export const weaves = async (db) => parse(await db.prepare('SELECT data FROM weaves ORDER BY position').all());
export const products = async (db) => parse(await db.prepare('SELECT data FROM products ORDER BY position').all());

export async function removeUnusedPhotos(db, urls) {
  const used = new Set(
    [...(await products(db)).flatMap((p) => p.images), ...(await weaves(db)).map((w) => w.photo)],
  );
  for (const url of new Set(urls)) {
    const id = url.match(/^\/api\/images\/([a-f0-9]{24})$/)?.[1];
    if (id && !used.has(url)) await db.prepare('DELETE FROM photos WHERE id = ?').bind(id).run();
  }
}

export function present(product) {
  const finalPrice = product.salePrice ?? product.price;
  return {
    ...product,
    finalPrice,
    discount: product.salePrice == null ? 0 : Math.round((1 - product.salePrice / product.price) * 100),
    inStock: product.stock > 0,
  };
}
