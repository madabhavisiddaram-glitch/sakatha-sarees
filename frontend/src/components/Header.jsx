import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useShop } from '../context/ShopContext.jsx';
import { photoUrl } from '../utils/api.js';
import { rupees } from '../utils/format.js';
import Icon from './Icon.jsx';
import Social, { InstagramLink } from './Social.jsx';

function WeaveLinks() {
  const { categories } = useShop();
  return categories.map((weave) => (
    <Link key={weave.slug} to={`/?weave=${weave.slug}`}>
      <img src={photoUrl(weave.photo)} alt="" loading="lazy" />
      <span>{weave.name}</span>
    </Link>
  ));
}

export default function Header() {
  const { count } = useCart();
  const shop = useShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const [weavesOpen, setWeavesOpen] = useState(false);
  const location = useLocation();
  const row = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setWeavesOpen(false);
  }, [location]);

  useEffect(() => {
    function onEvent(event) {
      const outside = event.type === 'pointerdown' && !row.current?.contains(event.target);
      if (event.key === 'Escape' || outside) setWeavesOpen(false);
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', onEvent);
    document.addEventListener('pointerdown', onEvent);
    return () => {
      document.removeEventListener('keydown', onEvent);
      document.removeEventListener('pointerdown', onEvent);
    };
  }, []);

  return (
    <>
      <p className="banner">Free shipping on orders over {rupees(shop.freeOver)}</p>
      <header className="header">
        <div className="wrap header-row" ref={row}>
          <button
            className="icon-btn menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
          <Link className="logo" to="/">
            {shop.name}
          </Link>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>
              Shop
            </NavLink>
            <button aria-expanded={weavesOpen} aria-controls="weaves" onClick={() => setWeavesOpen(!weavesOpen)}>
              Weaves{' '}
              <svg viewBox="0 0 12 8" aria-hidden="true">
                <path d="m1 1.5 5 5 5-5" />
              </svg>
            </button>
            <NavLink to="/about">About us</NavLink>
            <NavLink to="/contact">Contact us</NavLink>
          </nav>
          <InstagramLink className="head-ig" aria-label="Instagram" />
          <Link className="cart-link" to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <Icon name="bag" />
            <span>Cart</span>
            {count > 0 && <b>{count}</b>}
          </Link>
          {weavesOpen && (
            <div className="weaves" id="weaves">
              <WeaveLinks />
            </div>
          )}
        </div>
        {menuOpen && (
          <nav className="mobile-menu" id="mobile-menu" aria-label="Main">
            <Link to="/">Shop all sarees</Link>
            <div className="weaves">
              <WeaveLinks />
            </div>
            <Link to="/about">About us</Link>
            <Link to="/contact">Contact us</Link>
            <Link to="/shipping-returns">Shipping and returns</Link>
            <Social />
          </nav>
        )}
      </header>
    </>
  );
}
