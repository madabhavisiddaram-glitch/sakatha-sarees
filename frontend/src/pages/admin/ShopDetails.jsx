import { useState } from 'react';
import { useCart } from '../../context/CartContext.jsx';
import { useShop } from '../../context/ShopContext.jsx';
import { put } from '../../utils/api.js';
import { toNumber } from './SareeRow.jsx';

const FIELDS = [
  { name: 'name', label: 'Shop name', required: true, maxLength: 80 },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'phone', label: 'Phone', type: 'tel', maxLength: 40 },
  { name: 'whatsapp', label: 'WhatsApp number, with country code', inputMode: 'tel', placeholder: '919876543210' },
  { name: 'instagram', label: 'Instagram username', placeholder: 'yourshop' },
  { name: 'address', label: 'Address', maxLength: 400 },
  { name: 'hours', label: 'Opening hours', maxLength: 200 },
  { name: 'freeOver', label: 'Free shipping over (₹)', type: 'number', min: 0, required: true },
  { name: 'shippingFee', label: 'Shipping fee (₹)', type: 'number', min: 0, required: true },
  { name: 'returnDays', label: 'Days allowed for returns', type: 'number', min: 0, required: true },
  { name: 'footerNote', label: 'Note in the footer (optional)', maxLength: 400 },
];

export default function ShopDetails({ onError }) {
  const shop = useShop();
  const { say } = useCart();
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map(({ name }) => [name, shop[name] ?? ''])));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const saved = await put('/admin/settings', {
        ...form,
        freeOver: toNumber(form.freeOver),
        shippingFee: toNumber(form.shippingFee),
        returnDays: toNumber(form.returnDays),
      });
      shop.updateShop(saved);
      setForm(Object.fromEntries(FIELDS.map(({ name }) => [name, saved[name] ?? ''])));
      say('Saved the shop details.');
    } catch (error) {
      if (error.fields) setErrors(error.fields);
      else onError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form shop-details" onSubmit={save}>
      <h1>Shop details</h1>
      <p className="muted">These appear across the website as soon as you save.</p>
      <div className="two">
        {FIELDS.map(({ name, label, ...input }) => (
          <div className="field" key={name}>
            <label htmlFor={`d-${name}`}>{label}</label>
            <input
              id={`d-${name}`}
              value={form[name]}
              onChange={(event) => setForm({ ...form, [name]: event.target.value })}
              aria-invalid={Boolean(errors[name])}
              {...input}
            />
            {errors[name] && <p className="error">{errors[name]}</p>}
          </div>
        ))}
      </div>
      <button className="btn" disabled={busy}>
        {busy ? 'Saving' : 'Save shop details'}
      </button>
    </form>
  );
}
