import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { photoUrl } from '../utils/api.js';
import { rupees } from '../utils/format.js';

export function Price({ product }) {
  return (
    <p className="price">
      <span className={product.discount ? 'now' : ''}>
        <span className="sr">{product.discount ? 'Sale price ' : 'Price '}</span>
        {rupees(product.finalPrice)}
      </span>
      {product.discount > 0 && (
        <>
          <s>
            <span className="sr">Was </span>
            {rupees(product.price)}
          </s>
          <em>{product.discount}% off</em>
        </>
      )}
    </p>
  );
}

export function AddButton({ product, qty = 1, onAdded, className = '' }) {
  const { add } = useCart();
  return (
    <button
      className={`btn ${className}`}
      disabled={!product.inStock}
      onClick={() => {
        add(product, qty);
        onAdded?.();
      }}
    >
      {product.inStock ? 'Add to Cart' : 'Out of Stock'}
    </button>
  );
}

export function Quantity({ value, max, onChange, label }) {
  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" aria-label="Fewer" disabled={value <= 1} onClick={() => onChange(value - 1)}>
        −
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="More" disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}

export function BuyBox({ product, onAdded }) {
  const [qty, setQty] = useState(1);
  const stockText = product.stock <= 3 ? `Only ${product.stock} left` : 'In stock';
  return (
    <div className="buy">
      <Price product={product} />
      <p className={`stock ${product.inStock ? '' : 'none'}`}>{product.inStock ? stockText : 'Out of Stock'}</p>
      <div className="buy-row">
        {product.inStock && <Quantity label="Quantity" value={qty} max={product.stock} onChange={setQty} />}
        <AddButton product={product} qty={qty} onAdded={onAdded} />
      </div>
    </div>
  );
}

export function ProductCard({ product, onQuickView }) {
  const to = `/saree/${product.slug}`;
  return (
    <li className={`card${product.inStock ? '' : ' sold-out'}`}>
      <div className="card-pic">
        <Link to={to} tabIndex={-1} aria-hidden="true">
          {product.images[0] ? (
            <img src={photoUrl(product.images[0])} alt="" loading="lazy" width="750" height="1000" />
          ) : (
            <span className="no-pic">Photo coming soon</span>
          )}
          {product.images[1] && (
            <img className="alt" src={photoUrl(product.images[1])} alt="" loading="lazy" width="750" height="1000" />
          )}
        </Link>
        {!product.inStock && <span className="tag out">Out of Stock</span>}
        {product.inStock && product.discount > 0 && <span className="tag">Sale</span>}
        <button className="quick" onClick={() => onQuickView(product)} aria-label={`Quick View of ${product.name}`}>
          Quick View
        </button>
      </div>
      <h3>
        <Link to={to}>{product.name}</Link>
      </h3>
      <p className="muted">{product.category}</p>
      <Price product={product} />
      <AddButton product={product} className="line" />
    </li>
  );
}
