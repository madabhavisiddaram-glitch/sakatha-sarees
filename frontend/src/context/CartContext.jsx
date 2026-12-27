import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const STORAGE_KEY = 'saktha-cart';
const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved)
      ? saved.filter((item) => typeof item?.id === 'string' && Number.isInteger(item.qty) && item.qty > 0)
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);
  const [toast, setToast] = useState(null);
  const timer = useRef();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // The cart still works, but is not kept after a reload.
    }
  }, [items]);

  const say = useCallback((text, link = false) => {
    clearTimeout(timer.current);
    setToast({ text, link });
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  const setQty = useCallback((id, qty) => {
    setItems((current) =>
      qty > 0
        ? current.map((item) => (item.id === id ? { ...item, qty } : item))
        : current.filter((item) => item.id !== id),
    );
  }, []);

  const add = useCallback(
    (product, qty = 1) => {
      const have = items.find((item) => item.id === product.id)?.qty ?? 0;
      const next = Math.min(have + qty, product.stock);
      if (next <= have) {
        say(`You already have all ${product.stock} of ${product.name} in your cart.`, true);
        return;
      }
      setItems(
        have
          ? items.map((item) => (item.id === product.id ? { ...item, qty: next } : item))
          : [...items, { id: product.id, qty: next }],
      );
      say(`Added ${product.name} to your cart.`, true);
    },
    [items, say],
  );

  const clear = useCallback(() => setItems([]), []);
  const closeToast = useCallback(() => setToast(null), []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, item) => sum + item.qty, 0),
      add,
      setQty,
      clear,
      toast,
      say,
      closeToast,
    }),
    [items, add, setQty, clear, toast, say, closeToast],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
