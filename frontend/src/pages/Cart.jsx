import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Price, Quantity } from '../components/Product.jsx';
import { useCart } from '../context/CartContext.jsx';
import { photoUrl, post } from '../utils/api.js';
import { rupees } from '../utils/format.js';

function orderMessage(items, total) {
  const lines = items.map(({ product, qty }) => `${qty} x ${product.name} (${rupees(product.finalPrice)} each)`);
  return `I would like to order:\n${lines.join('\n')}\nTotal with shipping: ${rupees(total)}\n\nDelivery address:\n`;
}

export default function Cart() {
  const { items, setQty } = useCart();
  const [cart, setCart] = useState(null);
  const [error, setError] = useState('');
  const [notices, setNotices] = useState([]);
  const navigate = useNavigate();

  // The server checks prices and stock every time the cart changes.
  useEffect(() => {
    if (!items.length) {
      setCart(null);
      return undefined;
    }
    let current = true;
    post('/cart', { items }).then(
      (data) => {
        if (!current) return;
        setCart(data);
        setError('');
        const reduced = data.items.filter((item) => item.reduced && item.qty > 0);
        if (reduced.length) {
          setNotices(
            reduced.map((item) => `Only ${item.qty} of ${item.product.name} left, so we changed your quantity.`),
          );
          reduced.forEach((item) => setQty(item.product.id, item.qty));
        }
        items
          .filter((item) => !data.items.some(({ product }) => product.id === item.id))
          .forEach((item) => setQty(item.id, 0));
      },
      (e) => current && setError(e.message),
    );
    return () => {
      current = false;
    };
  }, [items, setQty]);

  if (!items.length) {
    return (
      <div className="wrap state">
        <h1>Your cart is empty</h1>
        <p>Sarees you add will wait for you here.</p>
        <Link className="btn" to="/">
          Browse sarees
        </Link>
      </div>
    );
  }
  if (error && !cart) {
    return (
      <div className="wrap state">
        <h1>Your cart did not load</h1>
        <p>{error}</p>
      </div>
    );
  }
  if (!cart) return <p className="wrap state">Loading your cart.</p>;

  const available = cart.items.filter((item) => item.qty > 0);
  const toFree = cart.freeOver - cart.subtotal;

  return (
    <div className="wrap page-pad">
      <h1>Your cart</h1>
      {notices.map((notice) => (
        <p className="notice" key={notice}>
          {notice}
        </p>
      ))}
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className="cart">
        <ul className="cart-list">
          {cart.items.map(({ product, qty, lineTotal }) => (
            <li key={product.id}>
              <Link to={`/saree/${product.slug}`}>
                {product.images[0] ? (
                  <img src={photoUrl(product.images[0])} alt={product.name} />
                ) : (
                  <span className="no-pic" />
                )}
              </Link>
              <div>
                <h2>
                  <Link to={`/saree/${product.slug}`}>{product.name}</Link>
                </h2>
                <p className="muted">{product.category}</p>
                <Price product={product} />
                {product.inStock ? (
                  <Quantity
                    label={`Quantity of ${product.name}`}
                    value={qty}
                    max={product.stock}
                    onChange={(value) => setQty(product.id, value)}
                  />
                ) : (
                  <p className="stock none">Out of Stock</p>
                )}
              </div>
              <div className="cart-end">
                <strong>{rupees(lineTotal)}</strong>
                <button className="text-link" onClick={() => setQty(product.id, 0)}>
                  Remove<span className="sr"> {product.name}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
        <aside className="summary" aria-label="Order summary">
          <p className="ship-note">
            {toFree > 0 ? `Add ${rupees(toFree)} more for free shipping.` : 'Your order ships free.'}
          </p>
          <progress
            max={cart.freeOver || 1}
            value={cart.freeOver ? Math.min(cart.subtotal, cart.freeOver) : 1}
            aria-label="Progress to free shipping"
          />
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{rupees(cart.subtotal)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>{cart.shipping ? rupees(cart.shipping) : 'Free'}</dd>
            </div>
            <div className="total">
              <dt>Total</dt>
              <dd>{rupees(cart.total)}</dd>
            </div>
          </dl>
          {cart.saved > 0 && <p className="saved">You save {rupees(cart.saved)} on sale prices.</p>}
          <button
            className="btn wide"
            disabled={!available.length}
            onClick={() => navigate('/contact', { state: {
                message: orderMessage(available, cart.total),
                items: available.map(({ product, qty }) => ({ id: product.id, qty })),
              },
            })}
          >
            Place order
          </button>
          <p className="muted">Our team contacts you about payment and delivery.</p>
        </aside>
      </div>
    </div>
  );
}
