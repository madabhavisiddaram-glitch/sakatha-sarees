import fs from 'node:fs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { HttpError } from '../errors.js';
import { mailReady, sendOrderEmails } from '../mail.js';
import { newId, photoPath, present, read, update } from '../store.js';
import { isEmail, readContact, str } from '../validate.js';

export const shopRouter = Router();

const formLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many tries. Please wait a few minutes.' },
});

shopRouter.get('/shop', (_req, res) => {
  const { settings, categories } = read();
  res.json({ ...settings, categories });
});

shopRouter.get('/products', (_req, res) => res.json(read().products.map(present)));

shopRouter.get('/products/:slug', (req, res) => {
  const product = read().products.find((item) => item.slug === req.params.slug);
  if (!product) throw new HttpError(404, 'This saree is no longer in the shop.');
  res.json(present(product));
});

// The browser sends only ids and quantities. Prices always come from the saved shop.
function priceCart(requested) {
  const { settings, products } = read();
  const byId = new Map(products.map((product) => [product.id, present(product)]));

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
  const shipping = subtotal === 0 || subtotal >= settings.freeOver ? 0 : settings.shippingFee;
  return { items, subtotal, saved, shipping, total: subtotal + shipping, freeOver: settings.freeOver };
}

shopRouter.post('/cart', (req, res) => res.json(priceCart(req.body?.items)));

shopRouter.post('/contact', formLimit, (req, res) => {
  const message = { id: newId(), ...readContact(req.body), createdAt: new Date().toISOString() };

  // Items are sent only with an order from the cart.
  let order;
  if (Array.isArray(req.body?.items) && req.body.items.length) {
    const cart = priceCart(req.body.items);
    const items = cart.items
      .filter((item) => item.qty > 0)
      .map(({ product, qty }) => ({ name: product.name, qty, price: product.finalPrice }));
    if (!items.length) throw new HttpError(400, 'The sarees in your cart are sold out.');
    if (cart.items.length !== req.body.items.length || cart.items.some((item) => item.reduced)) {
      throw new HttpError(409, 'Stock has changed. Please check your cart and order again.');
    }
    if (message.phone.replace(/\D/g, '').length < 10) {
      throw new HttpError(400, 'Enter a phone number so our team can call you.');
    }
    order = { ...message, items, shipping: cart.shipping, total: cart.total };
    Object.assign(message, { isOrder: true, emailStatus: mailReady ? 'sending' : 'off' });
  }

  // Saved first, so an email problem never loses an order.
  update((shop) => shop.messages.unshift(message));
  res.status(201).json({ ok: true, emailing: Boolean(order) && mailReady });

  if (order && mailReady) {
    sendOrderEmails({ order, settings: read().settings })
      .then((sent) =>
        update((shop) => {
          const saved = shop.messages.find((item) => item.id === message.id);
          if (saved) saved.emailStatus = sent ? 'sent' : 'failed';
        }),
      )
      .catch((error) => console.error(error));
  }
});

shopRouter.post('/newsletter', formLimit, (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  if (!isEmail(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (!read().subscribers.some((item) => item.email === email)) {
    update((shop) => shop.subscribers.unshift({ id: newId(), email, createdAt: new Date().toISOString() }));
  }
  res.status(201).json({ ok: true });
});

shopRouter.get('/images/:id', (req, res) => {
  const { id } = req.params;
  if (!/^[a-f0-9]{24}$/.test(id) || !fs.existsSync(photoPath(id))) throw new HttpError(404, 'Photo not found.');
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type('image/webp').send(fs.readFileSync(photoPath(id)));
});
