import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { get } from '../utils/api.js';

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

// Loads the shop details and weaves from the backend before showing the site.
export function ShopProvider({ children }) {
  const [shop, setShop] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    get('/shop').then(setShop, (e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const updateShop = useCallback((changes) => setShop((current) => ({ ...current, ...changes })), []);

  if (error) {
    return (
      <div className="wrap state">
        <h1>The shop did not load</h1>
        <p>{error}</p>
        <button className="btn" onClick={load}>
          Try again
        </button>
      </div>
    );
  }
  if (!shop) return <p className="wrap state">Loading.</p>;

  return <ShopContext.Provider value={{ ...shop, updateShop }}>{children}</ShopContext.Provider>;
}
