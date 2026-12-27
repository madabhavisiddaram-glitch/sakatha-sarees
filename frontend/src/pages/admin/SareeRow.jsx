import { useState } from 'react';
import { patch, photoUrl } from '../../utils/api.js';

export const toNumber = (value) => (String(value).trim() === '' ? null : Number(value));

export default function SareeRow({ product, onSaved, onEdit, onDelete, onError }) {
  const original = {
    price: String(product.price),
    salePrice: product.salePrice == null ? '' : String(product.salePrice),
    stock: String(product.stock),
  };
  const [form, setForm] = useState(original);
  const [busy, setBusy] = useState(false);
  const changed = Object.keys(original).some((key) => form[key] !== original[key]);

  const input = (key, label) => (
    <input
      type="number"
      min="0"
      inputMode="numeric"
      aria-label={`${label} for ${product.name}`}
      value={form[key]}
      onChange={(event) => setForm({ ...form, [key]: event.target.value })}
    />
  );
  const addStock = (amount) =>
    setForm({ ...form, stock: String(Math.max(0, (Number(form.stock) || 0) + amount)) });

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      onSaved(
        await patch(`/admin/products/${product.id}`, {
          price: toNumber(form.price),
          salePrice: toNumber(form.salePrice),
          stock: toNumber(form.stock),
        }),
      );
    } catch (error) {
      onError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <form className="row" onSubmit={save}>
        {product.images[0] ? <img src={photoUrl(product.images[0])} alt="" /> : <span className="no-pic" />}
        <div className="row-name">
          <strong>{product.name}</strong>
          <span className="muted">{product.category}</span>
          {!product.inStock && <span className="stock none">Out of Stock</span>}
        </div>
        <label>Price (₹){input('price', 'Price')}</label>
        <label>Sale price (₹){input('salePrice', 'Sale price')}</label>
        <div className="row-stock">
          <span>Stock</span>
          <div className="qty">
            <button type="button" aria-label={`One fewer ${product.name}`} onClick={() => addStock(-1)}>
              −
            </button>
            {input('stock', 'Stock')}
            <button type="button" aria-label={`One more ${product.name}`} onClick={() => addStock(1)}>
              +
            </button>
          </div>
        </div>
        <div className="row-actions">
          {changed ? (
            <>
              <button className="btn small" disabled={busy}>
                Save
              </button>
              <button type="button" className="text-link" onClick={() => setForm(original)}>
                Undo
              </button>
            </>
          ) : (
            <>
              <button key="edit" type="button" className="btn small line" onClick={onEdit}>
                Edit
              </button>
              <button key="delete" type="button" className="text-link" onClick={onDelete}>
                Delete
              </button>
            </>
          )}
        </div>
      </form>
    </li>
  );
}
