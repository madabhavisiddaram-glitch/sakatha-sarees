import { useEffect, useState } from 'react';
import { useShop } from '../context/ShopContext.jsx';
import { scrollBehavior, whatsappHref } from '../utils/format.js';
import Icon from './Icon.jsx';

export default function FloatingButtons() {
  const { name, whatsapp } = useShop();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const update = () => setShowTop(window.scrollY > 400);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  function goToTop() {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
    document.getElementById('main')?.focus({ preventScroll: true });
  }

  // Set just before the link opens, so the message names the saree on screen.
  function setMessage(event) {
    const saree = document.querySelector('.product-info h1')?.textContent;
    event.currentTarget.href = whatsappHref(
      whatsapp,
      saree
        ? `Hello ${name}, I am interested in the ${saree}. Is it available?`
        : `Hello ${name}, I would like to know more about your sarees.`,
    );
  }

  return (
    <div className="fabs">
      <button type="button" className={`fab-top ${showTop ? 'show' : ''}`} aria-label="Scroll to top" onClick={goToTop}>
        <Icon name="up" />
      </button>
      {whatsapp && (
        <a
          className="fab-wa"
          href={`https://wa.me/${whatsapp}`}
          target="_blank"
          rel="noopener"
          aria-label="Chat on WhatsApp"
          onPointerDown={setMessage}
          onFocus={setMessage}
          onClick={setMessage}
        >
          <Icon name="chat" />
          <span className="fab-tip" aria-hidden="true">
            Chat on WhatsApp
          </span>
        </a>
      )}
    </div>
  );
}
