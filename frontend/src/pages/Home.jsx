import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Dialog from '../components/Dialog.jsx';
import { BuyBox, ProductCard } from '../components/Product.jsx';
import { useShop } from '../context/ShopContext.jsx';
import { get, photoUrl } from '../utils/api.js';
import { numberWord, scrollBehavior } from '../utils/format.js';

export default function Home() {
  const { categories } = useShop();
  const [params] = useSearchParams();
  const weave = categories.find((item) => item.slug === params.get('weave'));
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [quickView, setQuickView] = useState(null);
  const listing = useRef(null);

  const load = useCallback(() => {
    setError('');
    get('/products').then(setProducts, (e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  useEffect(() => {
    if (weave && products) listing.current?.scrollIntoView();
  }, [weave, products]);

  const shown = products?.filter((product) => !weave || product.category === weave.name);

  return (
    <>
      <section className="hero">
        <div className="wrap hero-text">
          <h1>Find your next favourite saree</h1>
          <div className="hero-side">
            <p>Silk and cotton from {numberWord(categories.length)} weaving traditions, from Mysore to Kota.</p>
            <button
              type="button"
              className="btn turmeric"
              onClick={() => listing.current?.scrollIntoView({ behavior: scrollBehavior() })}
            >
              Shop all sarees
            </button>
          </div>
        </div>
        <ul className="rail">
          {categories.map((item) => (
            <li key={item.slug}>
              <Link to={`/?weave=${item.slug}`}>
                <img src={photoUrl(item.photo)} alt="" width="420" height="1000" />
                <span className="rail-label">
                  <strong>{item.name}</strong>
                  <span>{item.origin}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap listing" ref={listing}>
        <div className="listing-head">
          <h2>{weave ? weave.name : 'All sarees'}</h2>
          {weave && <p>{weave.note}</p>}
        </div>
        <nav className="filters" aria-label="Filter by weave">
          <Link to="/" aria-current={weave ? undefined : 'true'}>
            All
          </Link>
          {categories.map((item) => (
            <Link key={item.slug} to={`/?weave=${item.slug}`} aria-current={weave === item ? 'true' : undefined}>
              {item.name}
            </Link>
          ))}
        </nav>

        {error && (
          <div className="state">
            <p>{error}</p>
            <button className="btn" onClick={load}>
              Try again
            </button>
          </div>
        )}
        {!products && !error && (
          <ul className="grid" aria-label="Loading sarees">
            {Array.from({ length: 8 }, (_, index) => (
              <li className="ghost" key={index} />
            ))}
          </ul>
        )}
        {shown?.length === 0 && (
          <div className="state">
            <p>No {weave?.name ?? 'sarees'} in the shop right now.</p>
            {weave && (
              <Link className="btn" to="/">
                See all sarees
              </Link>
            )}
          </div>
        )}
        {shown?.length > 0 && (
          <ul className="grid">
            {shown.map((product) => (
              <ProductCard key={product.id} product={product} onQuickView={setQuickView} />
            ))}
          </ul>
        )}
      </section>

      {quickView && (
        <Dialog label={quickView.name} className="quick-dialog" onClose={() => setQuickView(null)}>
          <div className="quick-pics">
            {quickView.images[0] ? (
              <img src={photoUrl(quickView.images[0])} alt={`${quickView.name}, ${quickView.category}`} />
            ) : (
              <span className="no-pic">Photo coming soon</span>
            )}
          </div>
          <div className="quick-info">
            <p className="muted">{quickView.category}</p>
            <h2>{quickView.name}</h2>
            <p>{quickView.description}</p>
            <BuyBox product={quickView} onAdded={() => setQuickView(null)} />
            <Link className="text-link" to={`/saree/${quickView.slug}`}>
              See full details
            </Link>
          </div>
        </Dialog>
      )}
    </>
  );
}
