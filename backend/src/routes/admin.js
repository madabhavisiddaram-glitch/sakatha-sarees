import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import sharp from 'sharp';
import { login, requireAdmin } from '../auth.js';
import { HttpError } from '../errors.js';
import { newId, present, read, removeUnusedPhotos, savePhoto, update } from '../store.js';
import { isPhoto, MAX_PHOTOS, readProduct, readSettings, slugify } from '../validate.js';

export const adminRouter = Router();

const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: 'Too many tries. Please wait 15 minutes.' },
});

adminRouter.post('/login', loginLimit, (req, res) => res.json({ token: login(req.body) }));

// Everything below needs a signed-in admin.
adminRouter.use(requireAdmin);

adminRouter.get('/session', (_req, res) => res.json({ ok: true }));

const weaveNames = () => read().categories.map((weave) => weave.name);

function findProduct(id) {
  const product = read().products.find((item) => item.id === id);
  if (!product) throw new HttpError(404, 'This saree is no longer in the shop.');
  return product;
}

function freeSlug(name) {
  const taken = new Set(read().products.map((product) => product.slug));
  const base = slugify(name);
  let slug = base;
  for (let n = 2; taken.has(slug); n += 1) slug = `${base}-${n}`;
  return slug;
}

adminRouter.post('/products', (req, res) => {
  const data = readProduct(req.body, weaveNames());
  const product = { id: newId(), slug: freeSlug(data.name), ...data };
  update((shop) => shop.products.unshift(product));
  res.status(201).json(present(product));
});

// The quick edits send only some fields, so fill in the rest before checking.
adminRouter.patch('/products/:id', (req, res) => {
  const before = findProduct(req.params.id);
  const product = { ...before, ...readProduct({ ...before, ...req.body }, weaveNames()) };
  update((shop) => {
    shop.products = shop.products.map((item) => (item.id === product.id ? product : item));
  });
  removeUnusedPhotos(before.images);
  res.json(present(product));
});

adminRouter.delete('/products/:id', (req, res) => {
  const product = findProduct(req.params.id);
  update((shop) => {
    shop.products = shop.products.filter((item) => item.id !== product.id);
  });
  removeUnusedPhotos(product.images);
  res.json({ ok: true });
});

adminRouter.patch('/weaves/:slug', (req, res) => {
  const photo = req.body?.photo;
  if (!isPhoto(photo)) throw new HttpError(400, 'Upload the photo again.');
  const before = read().categories.find((item) => item.slug === req.params.slug);
  if (!before) throw new HttpError(404, 'This weave is no longer in the shop.');
  const weave = { ...before, photo };
  update((shop) => {
    shop.categories = shop.categories.map((item) => (item.slug === weave.slug ? weave : item));
  });
  removeUnusedPhotos([before.photo]);
  res.json(weave);
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_PHOTOS },
});

adminRouter.post('/images', upload.array('images', MAX_PHOTOS), async (req, res) => {
  if (!req.files?.length) throw new HttpError(400, 'Choose a photo to upload.');
  const photos = await Promise.all(
    req.files.map(async (file) => {
      try {
        const photo = sharp(file.buffer, { limitInputPixels: 60_000_000 });
        const { format } = await photo.metadata();
        if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('Unsupported format');
        return await photo.rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      } catch {
        throw new HttpError(400, 'Use JPG, PNG or WebP photos.');
      }
    }),
  );
  res.status(201).json({ urls: photos.map(savePhoto) });
});

adminRouter.get('/inbox', (_req, res) => {
  const { messages, subscribers } = read();
  res.json({ messages, subscribers });
});

function findMessage(id) {
  const message = read().messages.find((item) => item.id === id);
  if (!message) throw new HttpError(404, 'This message has already been deleted.');
  return message;
}

adminRouter.patch('/messages/:id', (req, res) => {
  const message = { ...findMessage(req.params.id), done: req.body?.done === true };
  update((shop) => {
    shop.messages = shop.messages.map((item) => (item.id === message.id ? message : item));
  });
  res.json(message);
});

adminRouter.delete('/messages/:id', (req, res) => {
  const { id } = findMessage(req.params.id);
  update((shop) => {
    shop.messages = shop.messages.filter((item) => item.id !== id);
  });
  res.json({ ok: true });
});

adminRouter.put('/settings', (req, res) => {
  const settings = readSettings(req.body);
  update((shop) => {
    shop.settings = settings;
  });
  res.json(settings);
});
