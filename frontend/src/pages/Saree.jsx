import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BuyBox } from '../components/Product.jsx';
import Social from '../components/Social.jsx';
import { useShop } from '../context/ShopContext.jsx';
import { get, isSignedIn, photoUrl } from '../utils/api.js';
import { rupees } from '../utils/format.js';

const DETAILS = { fabric: 'Fabric', length: 'Length', blouse: 'Blouse', care: 'Care' };

export default function Saree() {
  const { slug } = useParams();
  const shop = useShop();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(0);

  useEffect(() => {
    let current = true;
    setProduct(null);
    setError('');
    setPhoto(0);
    get(`/products/${encodeURIComponent(slug)}`).then(
      (data) => {
        if (!current) return;
        setProduct(data);
        document.title = `${data.name} | ${shop.name}`;
      },
      (e) => current && setError(e.message),
    );
    return () => {
      current = false;
    };
  }, [slug, shop.name]);

  if (error) {
    return (
      <div className="wrap state">
        <h1>{error}</h1>
        <Link className="btn" to="/">
          See all sarees
        </Link>
      </div>
    );
  }
  if (!product) {
    return (
      <div className="wrap product">
        <div className="ghost" />
        <div />
      </div>
    );
  }

  const weave = shop.categories.find((item) => item.name === product.category);
  const { images } = product;

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Shop</Link>
        <span aria-hidden="true">/</span>
        <Link to={weave ? `/?weave=${weave.slug}` : '/'}>{product.category}</Link>
      </nav>
      <article className="product">
        <div className="gallery">
          {images[photo] ? (
            <div className="img-frame">
              <img
                className="big"
                src={photoUrl(images[photo])}
                alt={`${product.name}, photo ${photo + 1}`}
                width="750"
                height="1000"
              />
            </div>
          ) : (
            <div className="no-pic big">Photo coming soon</div>
          )}
          {images.length > 1 && (
            <div className="thumbs">
              {images.map((url, index) => (
                <button
                  key={url}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={index === photo}
                  onClick={() => setPhoto(index)}
                >
                  <img src={photoUrl(url)} alt="" />
                </button>
              ))}
            </div>
          )}
          {isSignedIn() && (
            <Link className="btn line" to="/admin" state={{ edit: product.id }}>
              Upload or change photos
            </Link>
          )}
        </div>
        <div className="product-info">
          <h1>{product.name}</h1>
          <BuyBox product={product} />
          <Social product={product} />
          <p>{product.description}</p>
          <dl>
            {Object.entries(DETAILS)
              .filter(([key]) => product.details?.[key])
              .map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{product.details[key]}</dd>
                </div>
              ))}
          </dl>
          <p className="note">
            Free shipping on orders over {rupees(shop.freeOver)}. Returns accepted within {shop.returnDays} days.{' '}
            <Link to="/shipping-returns">Read the policy</Link>
          </p>
          {weave?.note && (
            <p className="note">
              <strong>About {product.category}.</strong> {weave.note}
            </p>
          )}
        </div>
      </article>
    </div>
  );
}
