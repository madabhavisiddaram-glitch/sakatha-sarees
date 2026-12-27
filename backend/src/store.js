// Saves everything in one folder on this computer:
//   shop.json   sarees, weaves, shop details, orders and subscribers
//   photos/     uploaded photos
// To back up the shop, copy that folder.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const file = path.join(config.dataDir, 'shop.json');
const photoDir = path.join(config.dataDir, 'photos');
const DAY = 24 * 60 * 60 * 1000;

export const newId = () => randomBytes(12).toString('hex');

function firstData() {
  const sample = JSON.parse(fs.readFileSync(config.sampleData, 'utf8'));
  return {
    settings: {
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
    },
    categories: sample.categories,
    products: sample.products.map((product) => ({ id: newId(), ...product })),
    messages: [],
    subscribers: [],
  };
}

function write(next) {
  const text = JSON.stringify(next, null, 2);
  // Written to a second file first, so a power cut cannot leave shop.json half saved.
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, text);
  try {
    fs.renameSync(temporary, file);
  } catch {
    // Windows can briefly lock the file, for example while antivirus scans it.
    fs.writeFileSync(file, text);
    fs.rmSync(temporary, { force: true });
  }
}

fs.mkdirSync(photoDir, { recursive: true });

let data;
if (fs.existsSync(file)) {
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    console.error(`Could not read ${file}: ${error.message}`);
    console.error('Restore it from a backup. The server stopped so that nothing is overwritten.');
    process.exit(1);
  }
} else {
  data = firstData();
  write(data);
  console.log(`Created the shop with ${data.products.length} sample sarees.`);
}

// Read only. Use update() to change anything.
export const read = () => data;

// Works on a copy, so a failed save leaves the shop as it was.
export function update(change) {
  const next = structuredClone(data);
  const result = change(next);
  write(next);
  data = next;
  return result;
}

const PHOTO_URL = /^\/api\/images\/([a-f0-9]{24})$/;
export const photoPath = (id) => path.join(photoDir, `${id}.webp`);

export function savePhoto(buffer) {
  const id = newId();
  fs.writeFileSync(photoPath(id), buffer);
  return `/api/images/${id}`;
}

function usedPhotoIds() {
  const urls = [...data.products.flatMap((product) => product.images), ...data.categories.map((weave) => weave.photo)];
  return new Set(urls.map((url) => url.match(PHOTO_URL)?.[1]));
}

export function removeUnusedPhotos(urls) {
  const used = usedPhotoIds();
  for (const url of urls) {
    const id = url.match(PHOTO_URL)?.[1];
    if (id && !used.has(id)) fs.rmSync(photoPath(id), { force: true });
  }
}

// Photos that were uploaded but never saved on a saree are cleared at the next start.
const used = usedPhotoIds();
for (const name of fs.readdirSync(photoDir)) {
  const full = path.join(photoDir, name);
  if (/^[a-f0-9]{24}\.webp$/.test(name) && !used.has(name.slice(0, 24)) && Date.now() - fs.statSync(full).mtimeMs > DAY) {
    fs.rmSync(full, { force: true });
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
