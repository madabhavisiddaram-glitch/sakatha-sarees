import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useShop } from '../../context/ShopContext.jsx';
import { patch, photoUrl, post } from '../../utils/api.js';

const ACCEPT = 'image/jpeg,image/png,image/webp';

async function uploadPhoto(file) {
  const data = new FormData();
  data.append('images', file);
  return (await post('/admin/images', data)).urls[0];
}

// One photo with a button. Choosing a file saves it straight away.
function PhotoCard({ name, note, photo, onUpload, onError }) {
  const [busy, setBusy] = useState(false);

  async function choose(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await onUpload(await uploadPhoto(file));
    } catch (error) {
      onError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="photo-card">
      {photo ? <img src={photoUrl(photo)} alt="" loading="lazy" /> : <span className="no-pic">No photo yet</span>}
      <strong>{name}</strong>
      <span className="muted">{note}</span>
      <label className="btn small line upload-btn">
        <input
          type="file"
          accept={ACCEPT}
          disabled={busy}
          onChange={choose}
          aria-label={`${photo ? 'Change' : 'Upload'} photo of ${name}`}
        />
        <Icon name="upload" />
        {busy ? 'Uploading' : photo ? 'Change photo' : 'Upload photo'}
      </label>
    </li>
  );
}

const EMPTY = { name: '', category: '', price: '', stock: '1' };

function NewSaree({ onSaved, onError }) {
  const { categories } = useShop();
  const [form, setForm] = useState(EMPTY);
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  function fail(problem) {
    setError(problem.message);
    if (problem.status === 401) onError(problem);
  }

  async function choose(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    setBusy('photo');
    setError('');
    try {
      setPhoto(await uploadPhoto(file));
    } catch (problem) {
      fail(problem);
    } finally {
      setBusy('');
    }
  }

  async function save(event) {
    event.preventDefault();
    if (!photo) {
      setError('Upload a photo first.');
      return;
    }
    setBusy('save');
    setError('');
    try {
      const saved = await post('/admin/products', {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        salePrice: null,
        images: [photo],
      });
      setForm(EMPTY);
      setPhoto('');
      onSaved(saved);
    } catch (problem) {
      fail(problem);
    } finally {
      setBusy('');
    }
  }

  return (
    <form className="form new-saree" onSubmit={save}>
      <label className={`drop ${photo ? 'has-photo' : ''}`}>
        <input type="file" accept={ACCEPT} disabled={Boolean(busy)} onChange={choose} aria-label="Photo of the new saree" />
        {photo ? (
          <img src={photoUrl(photo)} alt="The photo you chose" />
        ) : (
          <>
            <Icon name="upload" />
            {busy === 'photo' ? 'Uploading' : 'Upload photo'}
          </>
        )}
      </label>
      <div className="new-saree-fields">
        <div className="field">
          <label htmlFor="n-name">Saree name</label>
          <input id="n-name" name="name" required maxLength={120} value={form.name} onChange={change} />
        </div>
        <div className="field">
          <label htmlFor="n-category">Weave</label>
          <select id="n-category" name="category" required value={form.category} onChange={change}>
            <option value="">Choose a weave</option>
            {categories.map((weave) => (
              <option key={weave.slug}>{weave.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="n-price">Price (₹)</label>
          <input id="n-price" name="price" type="number" min={1} required value={form.price} onChange={change} />
        </div>
        <div className="field">
          <label htmlFor="n-stock">How many you have</label>
          <input id="n-stock" name="stock" type="number" min={0} required value={form.stock} onChange={change} />
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn" disabled={Boolean(busy)}>
          {busy === 'save' ? 'Adding' : 'Add to main page'}
        </button>
      </div>
    </form>
  );
}

export default function Photos({ products, onAdded, onChanged, onError }) {
  const { categories, updateShop } = useShop();
  const { say } = useCart();

  async function saveWeave(weave, photo) {
    const saved = await patch(`/admin/weaves/${weave.slug}`, { photo });
    updateShop({ categories: categories.map((item) => (item.slug === saved.slug ? saved : item)) });
    say(`${saved.name} photo changed. It is on the main page now.`);
  }

  async function saveSaree(product, photo) {
    onChanged(await patch(`/admin/products/${product.id}`, { images: [photo, ...product.images.slice(1)] }));
    say(`${product.name} photo changed. It is on the main page now.`);
  }

  return (
    <div className="photos">
      <h1>Photos</h1>
      <p className="muted">Upload a photo and it shows on the main page straight away. JPG, PNG or WebP, up to 5 MB.</p>

      <h2>Add a new saree</h2>
      <NewSaree onSaved={onAdded} onError={onError} />

      <h2>Top of the main page</h2>
      <ul className="photo-grid">
        {categories.map((weave) => (
          <PhotoCard
            key={weave.slug}
            name={weave.name}
            note="Weave tile"
            photo={weave.photo}
            onUpload={(url) => saveWeave(weave, url)}
            onError={onError}
          />
        ))}
      </ul>

      <h2>Sarees</h2>
      <ul className="photo-grid">
        {products?.map((product) => (
          <PhotoCard
            key={product.id}
            name={product.name}
            note={product.category}
            photo={product.images[0]}
            onUpload={(url) => saveSaree(product, url)}
            onError={onError}
          />
        ))}
      </ul>
    </div>
  );
}
