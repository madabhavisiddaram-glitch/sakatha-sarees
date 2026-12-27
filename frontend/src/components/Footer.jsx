import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { post } from '../utils/api.js';
import { numberWord, telHref } from '../utils/format.js';
import Social from './Social.jsx';

function Newsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({});

  async function submit(event) {
    event.preventDefault();
    setStatus({ busy: true });
    try {
      await post('/newsletter', { email });
      setStatus({ done: true });
      setEmail('');
    } catch (error) {
      setStatus({ error: error.message });
    }
  }

  return (
    <form className="newsletter" onSubmit={submit}>
      <div>
        <h2>Hear when new sarees arrive</h2>
        <p>We write when there is something new to see. Unsubscribe whenever you like.</p>
      </div>
      <div>
        <label htmlFor="news-email">Email address</label>
        <div className="join">
          <input
            id="news-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button className="btn turmeric" disabled={status.busy}>
            Subscribe
          </button>
        </div>
        <p role="status" className="form-note">
          {status.done ? 'You are subscribed. Look out for our next email.' : status.error}
        </p>
      </div>
    </form>
  );
}

export default function Footer() {
  const shop = useShop();
  return (
    <footer className="footer">
      <div className="wrap">
        <Newsletter />
        <div className="footer-cols">
          <div>
            <p className="logo">{shop.name}</p>
            <p>Silk and cotton sarees in {numberWord(shop.categories.length)} Indian weaves.</p>
            <Social />
          </div>
          <nav className="foot-weaves" aria-label="Weaves">
            <h3>Weaves</h3>
            {shop.categories.map((weave) => (
              <Link key={weave.slug} to={`/?weave=${weave.slug}`}>
                {weave.name}
              </Link>
            ))}
          </nav>
          <nav aria-label="Help">
            <h3>Help</h3>
            <Link to="/contact">Contact us</Link>
            <Link to="/shipping-returns">Shipping and returns</Link>
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/about">About us</Link>
          </nav>
          <div>
            <h3>Reach us</h3>
            <a href={`mailto:${shop.email}`}>{shop.email}</a>
            {shop.phone && <a href={telHref(shop.phone)}>{shop.phone}</a>}
            <p>{shop.hours}</p>
          </div>
        </div>
        {shop.footerNote && <p className="preview-note">{shop.footerNote}</p>}
        <p className="legal">
          <span>
            © {new Date().getFullYear()} {shop.name}
          </span>
        </p>
      </div>
    </footer>
  );
}
