import { useEffect, useRef, useState } from 'react';
import { useShop } from '../context/ShopContext.jsx';
import { instagramHref, rupees } from '../utils/format.js';
import Icon from './Icon.jsx';
import InstagramIcon from './InstagramIcon.jsx';

function ShareDialog({ product, onClose }) {
  const shop = useShop();
  const ref = useRef(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  const url = product ? `${window.location.origin}/saree/${product.slug}` : `${window.location.origin}/`;
  const text = product
    ? `${product.name}, ${rupees(product.finalPrice)} from ${shop.name}.`
    : `${shop.name}: silk and cotton sarees in Indian weaves.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNote('Link copied.');
    } catch {
      setNote(`Copy this link: ${url}`);
    }
  }

  return (
    <dialog
      ref={ref}
      className="share-box"
      aria-labelledby="share-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
    >
      <div className="share-head">
        <h2 id="share-title">{product ? 'Share this saree' : 'Share our shop'}</h2>
        <button type="button" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <p className="share-what">{text}</p>
      <div className="share-list">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener">
          <Icon name="chat" />
          WhatsApp
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener"
        >
          <Icon name="people" />
          Facebook
        </a>
        <button type="button" onClick={copy}>
          <Icon name="copy" />
          Copy link
        </button>
        {navigator.share && (
          <button type="button" onClick={() => navigator.share({ title: shop.name, text, url }).catch(() => {})}>
            <Icon name="share" />
            More apps
          </button>
        )}
      </div>
      <p className="share-note" role="status">
        {note}
      </p>
    </dialog>
  );
}

export function InstagramLink({ className, children, ...rest }) {
  const { instagram } = useShop();
  return (
    <a className={className} href={instagramHref(instagram)} target="_blank" rel="noopener" {...rest}>
      <InstagramIcon />
      {children}
    </a>
  );
}

export default function Social({ product }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="soc">
        <button type="button" onClick={() => setOpen(true)}>
          <Icon name="share" />
          {product ? 'Share this saree' : 'Share'}
        </button>
        <InstagramLink>Instagram</InstagramLink>
      </div>
      {open && <ShareDialog product={product} onClose={() => setOpen(false)} />}
    </>
  );
}
