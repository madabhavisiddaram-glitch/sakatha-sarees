import { useState } from 'react';
import Dialog from '../../components/Dialog.jsx';
import Icon from '../../components/Icon.jsx';
import { useShop } from '../../context/ShopContext.jsx';
import { patch, photoUrl, post } from '../../utils/api.js';
import { toNumber } from './SareeRow.jsx';

const MAX_PHOTOS = 3;

function Field({ id, label, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default function SareeForm({ saree, onClose, onSaved, onError }) {
  const { categories } = useShop();
  const isNew = !saree.id;
  const [form, setForm] = useState({
    name: saree.name ?? '',
    category: saree.category ?? '',
    description: saree.description ?? '',
    price: saree.price ?? '',
    salePrice: saree.salePrice ?? '',
    stock: saree.stock ?? '',
    fabric: saree.details?.fabric ?? '',
    length: saree.details?.length ?? '',
    blouse: saree.details?.blouse ?? '',
    care: saree.details?.care ?? '',
  });
  const [images, setImages] = useState(saree.images ?? []);
  const [busy, setBusy] = useState('');
  const [errors, setErrors] = useState({});

  const field = (name) => ({
    id: `s-${name}`,
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    'aria-invalid': Boolean(errors[name]),
  });
  const number = { type: 'number', inputMode: 'numeric' };

  async function upload(event, slot) {
    const files = [...event.target.files];
    event.target.value = '';
    if (!files.length) return;
    const replacing = slot < images.length;
    if (!replacing && images.length + files.length > MAX_PHOTOS) {
      setErrors({ images: `Add up to ${MAX_PHOTOS} photos for each saree.` });
      return;
    }
    const data = new FormData();
    files.forEach((file) => data.append('images', file));
    setBusy(`photo-${slot}`);
    setErrors({});
    try {
      const { urls } = await post('/admin/images', data);
      setImages((list) =>
        replacing ? list.map((url, index) => (index === slot ? urls[0] : url)) : [...list, ...urls],
      );
    } catch (error) {
      setErrors({ images: error.message });
      if (error.status === 401) onError(error);
    } finally {
      setBusy('');
    }
  }

  async function save(event) {
    event.preventDefault();
    setBusy('save');
    setErrors({});
    const { fabric, length, blouse, care, ...rest } = form;
    const body = {
      ...rest,
      price: toNumber(form.price),
      salePrice: toNumber(form.salePrice),
      stock: toNumber(form.stock),
      images,
      details: { fabric, length, blouse, care },
    };
    try {
      onSaved(isNew ? await post('/admin/products', body) : await patch(`/admin/products/${saree.id}`, body));
    } catch (error) {
      setErrors(error.fields ?? { form: error.message });
      if (error.status === 401) onError(error);
      setBusy('');
    }
  }

  const title = isNew ? 'Add saree' : `Edit ${saree.name}`;

  return (
    <Dialog label={title} className="form-dialog" onClose={onClose}>
      <form className="form" onSubmit={save}>
        <h2>{title}</h2>
        <Field id="s-name" label="Name" error={errors.name}>
          <input {...field('name')} required maxLength={120} />
        </Field>
        <Field id="s-category" label="Category" error={errors.category}>
          <select {...field('category')} required>
            <option value="">Choose a category</option>
            {categories.map((weave) => (
              <option key={weave.slug}>{weave.name}</option>
            ))}
          </select>
        </Field>
        <div className="three">
          <Field id="s-price" label="Price (₹)" error={errors.price}>
            <input {...field('price')} {...number} min={1} required />
          </Field>
          <Field id="s-salePrice" label="Sale price (₹, optional)" error={errors.salePrice}>
            <input {...field('salePrice')} {...number} min={1} />
          </Field>
          <Field id="s-stock" label="Stock" error={errors.stock}>
            <input {...field('stock')} {...number} min={0} required />
          </Field>
        </div>

        <div className="field" role="group" aria-labelledby="photos-label">
          <span className="label" id="photos-label">
            Photos
          </span>
          <p className="muted">
            Add 2 or 3: the full saree, the pallu, and a close-up. JPG, PNG or WebP, up to 5 MB each.
          </p>
          <div className="pics">
            {Array.from({ length: MAX_PHOTOS }, (_, slot) => {
              const url = images[slot];
              const picker = (
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple={!url}
                  disabled={Boolean(busy)}
                  aria-label={`${url ? 'Replace' : 'Upload'} photo ${slot + 1}`}
                  onChange={(event) => upload(event, slot)}
                />
              );
              const uploading = busy === `photo-${slot}`;
              return (
                <figure key={slot}>
                  {url ? (
                    <img src={photoUrl(url)} alt={`Photo ${slot + 1}`} />
                  ) : (
                    <label className="drop">
                      {picker}
                      <Icon name="upload" />
                      {uploading ? 'Uploading' : 'Upload'}
                    </label>
                  )}
                  <figcaption>
                    <strong>{slot === 0 ? 'Photo 1 (main)' : `Photo ${slot + 1}`}</strong>
                    {url && (
                      <span>
                        <label className="text-link replace">
                          {picker}
                          {uploading ? 'Uploading' : 'Replace'}
                        </label>
                        <button
                          type="button"
                          className="text-link"
                          onClick={() => setImages(images.filter((other) => other !== url))}
                        >
                          Remove
                        </button>
                        {slot > 0 && (
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => setImages([url, ...images.filter((other) => other !== url)])}
                          >
                            Make main
                          </button>
                        )}
                      </span>
                    )}
                  </figcaption>
                </figure>
              );
            })}
          </div>
          {errors.images && (
            <p className="error" role="alert">
              {errors.images}
            </p>
          )}
        </div>

        <Field id="s-description" label="Description" error={errors.description}>
          <textarea {...field('description')} rows={4} maxLength={3000} />
        </Field>
        <div className="two">
          <Field id="s-fabric" label="Fabric">
            <input {...field('fabric')} maxLength={300} />
          </Field>
          <Field id="s-length" label="Length">
            <input {...field('length')} maxLength={300} />
          </Field>
          <Field id="s-blouse" label="Blouse">
            <input {...field('blouse')} maxLength={300} />
          </Field>
          <Field id="s-care" label="Care">
            <input {...field('care')} maxLength={300} />
          </Field>
        </div>
        {errors.form && (
          <p className="error" role="alert">
            {errors.form}
          </p>
        )}
        <div className="buy-row">
          <button className="btn" disabled={Boolean(busy)}>
            {busy === 'save' ? 'Saving' : 'Save saree'}
          </button>
          <button type="button" className="btn line" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
