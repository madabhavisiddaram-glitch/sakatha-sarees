import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useShop } from '../context/ShopContext.jsx';
import { post } from '../utils/api.js';
import { telHref } from '../utils/format.js';

const EMPTY = { name: '', email: '', phone: '', message: '' };

export default function Contact() {
  const { clear } = useCart();
  const shop = useShop();
  const { message: order, items } = useLocation().state ?? {};
  const [form, setForm] = useState({ ...EMPTY, message: order ?? '' });
  const [status, setStatus] = useState({});

  const field = (name) => ({
    id: `c-${name}`,
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    setStatus({ busy: true });
    try {
      const { emailing } = await post('/contact', { ...form, items });
      setStatus({ done: true, ordered: Boolean(order), emailing });
      setForm(EMPTY);
      if (order) clear();
    } catch (error) {
      setStatus({ error: error.message });
    }
  }

  return (
    <div className="wrap page-pad contact">
      <div>
        <h1>{order ? 'Place your order' : 'Contact us'}</h1>
        <p>
          {order
            ? 'Your cart is listed in the message. Add your delivery address and phone number.'
            : 'Ask about a saree, an order or a return.'}
        </p>
        <dl>
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${shop.email}`}>{shop.email}</a>
            </dd>
          </div>
          {shop.phone && (
            <div>
              <dt>Phone</dt>
              <dd>
                <a href={telHref(shop.phone)}>{shop.phone}</a>
              </dd>
            </div>
          )}
          <div>
            <dt>Address</dt>
            <dd>{shop.address}</dd>
          </div>
          <div>
            <dt>Hours</dt>
            <dd>{shop.hours}</dd>
          </div>
        </dl>
      </div>
      {status.done ? (
        <div className="sent" role="status">
          <h2>{status.ordered ? 'Your order is confirmed' : 'Message sent'}</h2>
          <p>
            {status.ordered
              ? `Our team will contact you about payment and delivery.${status.emailing ? ' We are sending the details to your email.' : ''}`
              : 'We will reply to your email address.'}
          </p>
          <button className="btn line" onClick={() => setStatus({})}>
            Write another message
          </button>
        </div>
      ) : (
        <form className="form" onSubmit={submit}>
          <label htmlFor="c-name">Name</label>
          <input {...field('name')} required maxLength={100} autoComplete="name" />
          <label htmlFor="c-email">Email address</label>
          <input {...field('email')} type="email" required autoComplete="email" />
          <label htmlFor="c-phone">{order ? 'Phone' : 'Phone (optional)'}</label>
          <input {...field('phone')} required={Boolean(order)} type="tel" maxLength={30} autoComplete="tel" />
          <label htmlFor="c-message">Message</label>
          <textarea {...field('message')} rows={order ? 10 : 6} required maxLength={4000} />
          {status.error && (
            <p className="error" role="alert">
              {status.error}
            </p>
          )}
          <button className="btn" disabled={status.busy}>
            {status.busy ? 'Sending' : order ? 'Place order' : 'Send message'}
          </button>
        </form>
      )}
    </div>
  );
}
