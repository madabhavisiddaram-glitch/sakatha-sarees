import { assertValid } from './errors.js';

// Every value from the browser passes through these before it is used or saved.
export const str = (value) => (typeof value === 'string' ? value.trim() : '');
export const isEmail = (value) => value.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const number = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);

const PHOTO = /^\/(photos\/[\w./-]+|api\/images\/[a-f0-9]{24})$/;
export const isPhoto = (url) => typeof url === 'string' && PHOTO.test(url) && !url.includes('..');
export const MAX_PHOTOS = 3;

export function readProduct(body, categoryNames) {
  const details = body?.details ?? {};
  const product = {
    name: str(body?.name),
    category: str(body?.category),
    description: str(body?.description),
    price: number(body?.price),
    salePrice: number(body?.salePrice),
    stock: number(body?.stock),
    images: Array.isArray(body?.images) ? body.images : [],
    details: {
      fabric: str(details.fabric),
      length: str(details.length),
      blouse: str(details.blouse),
      care: str(details.care),
    },
  };

  const errors = {};
  if (!product.name) errors.name = 'Enter a name.';
  else if (product.name.length > 120) errors.name = 'Use 120 characters or fewer.';
  if (!categoryNames.includes(product.category)) errors.category = 'Choose a category.';
  if (!(product.price >= 1)) errors.price = 'Enter a price.';
  if (product.salePrice != null) {
    if (product.salePrice < 1) errors.salePrice = 'Enter a sale price of at least 1.';
    else if (product.salePrice >= product.price) errors.salePrice = 'Sale price must be lower than the price.';
  }
  if (!Number.isInteger(product.stock) || product.stock < 0) errors.stock = 'Enter the stock as a whole number.';
  if (product.images.length > MAX_PHOTOS) errors.images = `Add up to ${MAX_PHOTOS} photos for each saree.`;
  else if (!product.images.every(isPhoto)) {
    errors.images = 'One of the photos could not be used. Upload it again.';
  }
  assertValid(errors);
  return product;
}

export function readContact(body) {
  const data = {
    name: str(body?.name),
    email: str(body?.email).toLowerCase(),
    phone: str(body?.phone),
    message: str(body?.message),
  };
  const errors = {};
  if (!data.name || data.name.length > 100) errors.name = 'Enter your name.';
  if (!isEmail(data.email)) errors.email = 'Enter a valid email address.';
  if (data.phone.length > 30) errors.phone = 'Enter a shorter phone number.';
  if (!data.message) errors.message = 'Write a message.';
  else if (data.message.length > 4000) errors.message = 'Keep the message under 4,000 characters.';
  assertValid(errors);
  return data;
}

export function readSettings(body) {
  const data = {
    name: str(body?.name),
    email: str(body?.email),
    phone: str(body?.phone),
    whatsapp: str(body?.whatsapp).replace(/\D/g, ''),
    instagram: str(body?.instagram)
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
      .replace(/^@/, '')
      .replace(/[/?].*$/, ''),
    address: str(body?.address),
    hours: str(body?.hours),
    footerNote: str(body?.footerNote),
    freeOver: number(body?.freeOver),
    shippingFee: number(body?.shippingFee),
    returnDays: number(body?.returnDays),
  };
  const errors = {};
  if (!data.name) errors.name = 'Enter the shop name.';
  if (!isEmail(data.email)) errors.email = 'Enter a valid email address.';
  if (data.whatsapp && !/^\d{10,15}$/.test(data.whatsapp)) {
    errors.whatsapp = 'Include the country code, for example 919876543210.';
  }
  if (data.instagram && !/^[\w.]{1,30}$/.test(data.instagram)) errors.instagram = 'Enter the username only.';
  for (const key of ['freeOver', 'shippingFee', 'returnDays']) {
    if (data[key] == null || data[key] < 0) errors[key] = 'Enter 0 or more.';
  }
  assertValid(errors);
  return data;
}

export const slugify = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'saree';
