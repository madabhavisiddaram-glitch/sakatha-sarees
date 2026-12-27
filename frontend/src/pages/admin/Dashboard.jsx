import { useEffect, useState } from 'react';
import { get } from '../../utils/api.js';

const LOW_STOCK = 2;

export default function Dashboard({ products, onError, onOpen, onEdit, onAdd }) {
  const [inbox, setInbox] = useState(null);

  useEffect(() => {
    get('/admin/inbox').then(setInbox, onError);
  }, [onError]);

  if (!products || !inbox) return <p>Loading the dashboard.</p>;

  const waiting = inbox.messages.filter((item) => !item.done);
  const low = products.filter((product) => product.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock);
  const cards = [
    ['Sarees', products.length, 'sarees'],
    ['Out of stock', products.filter((product) => !product.inStock).length, 'sarees'],
    ['New orders and messages', waiting.length, 'inbox'],
    ['Subscribers', inbox.subscribers.length, 'inbox'],
  ];

  return (
    <div className="dash">
      <div className="admin-head">
        <h1>Dashboard</h1>
        <button className="btn" onClick={onAdd}>
          Add saree
        </button>
      </div>
      <ul className="dash-cards">
        {cards.map(([label, value, tab]) => (
          <li key={label}>
            <button onClick={() => onOpen(tab)}>
              <strong>{value}</strong>
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="dash-cols">
        <section>
          <h2>Waiting for a reply</h2>
          {!waiting.length && <p className="muted">Nothing is waiting.</p>}
          <ul>
            {waiting.slice(0, 5).map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <span className="muted">{item.message.split('\n')[0]}</span>
                </div>
                <button className="text-link" onClick={() => onOpen('inbox')}>
                  Open
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Low stock</h2>
          {!low.length && <p className="muted">Every saree has more than {LOW_STOCK} in stock.</p>}
          <ul>
            {low.map((product) => (
              <li key={product.id}>
                <div>
                  <strong>{product.name}</strong>
                  <span className="muted">{product.stock ? `${product.stock} left` : 'Out of stock'}</span>
                </div>
                <button className="text-link" onClick={() => onEdit(product)}>
                  Edit
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
