import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import FloatingButtons from './components/FloatingButtons.jsx';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import { useCart } from './context/CartContext.jsx';
import { useShop } from './context/ShopContext.jsx';
import Cart from './pages/Cart.jsx';
import Contact from './pages/Contact.jsx';
import Home from './pages/Home.jsx';
import { About, NotFound, Privacy, ShippingReturns } from './pages/Info.jsx';
import Saree from './pages/Saree.jsx';

// Shoppers do not download the admin panel's code.
const Admin = lazy(() => import('./pages/admin/Admin.jsx'));

const TITLES = {
  '/cart': 'Your cart',
  '/about': 'About us',
  '/contact': 'Contact us',
  '/shipping-returns': 'Shipping and returns',
  '/privacy': 'Privacy policy',
  '/admin': 'Admin',
};

function Toast() {
  const { toast, closeToast } = useCart();
  return (
    <div className="toast-area" role="status">
      {toast && (
        <div className="toast">
          <span>{toast.text}</span>
          {toast.link && (
            <Link to="/cart" onClick={closeToast}>
              View cart
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const { name } = useShop();
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!pathname.startsWith('/saree/')) {
      document.title = TITLES[pathname] ? `${TITLES[pathname]} | ${name}` : name;
    }
  }, [pathname, name]);

  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main').focus();
        }}
      >
        Skip to content
      </a>
      {!isAdmin && <Header />}
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p className="wrap state">Loading.</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/saree/:slug" element={<Saree />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/shipping-returns" element={<ShippingReturns />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <FloatingButtons />}
      <Toast />
    </>
  );
}
