import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Dialog from '../../components/Dialog.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useShop } from '../../context/ShopContext.jsx';
import { del, get, isSignedIn, post, setToken } from '../../utils/api.js';
import Dashboard from './Dashboard.jsx';
import Inbox from './Inbox.jsx';
import Photos from './Photos.jsx';
import SareeForm from './SareeForm.jsx';
import SareeRow from './SareeRow.jsx';
import ShopDetails from './ShopDetails.jsx';

function Login({ onDone }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [status, setStatus] = useState({});
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setStatus({ busy: true });
    try {
      setToken((await post('/admin/login', form)).token);
      onDone();
    } catch (error) {
      setStatus({ error: error.message });
    }
  }

  return (
    <form className="form login" onSubmit={submit}>
      <h1>Shop admin</h1>
      <label htmlFor="a-email">Email address</label>
      <input
        id="a-email"
        name="email"
        type="email"
        required
        autoComplete="username"
        value={form.email}
        onChange={change}
      />
      <label htmlFor="a-password">Password</label>
      <input
        id="a-password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        value={form.password}
        onChange={change}
      />
      {status.error && (
        <p className="error" role="alert">
          {status.error}
        </p>
      )}
      <button className="btn" disabled={status.busy}>
        Sign in
      </button>
      <Link className="text-link" to="/">
        Back to the shop
      </Link>
    </form>
  );
}

const TABS = { home: 'Dashboard', sarees: 'Sarees', inbox: 'Orders', photos: 'Photos', shop: 'Shop details' };

export default function Admin() {
  const shop = useShop();
  const { say } = useCart();
  const editId = useLocation().state?.edit;
  const [signedIn, setSignedIn] = useState(isSignedIn);
  const [products, setProducts] = useState(null);
  const [tab, setTab] = useState('home');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const signOut = useCallback(() => {
    setToken(null);
    setSignedIn(false);
  }, []);

  const onError = useCallback(
    (error) => {
      if (error.status === 401) signOut();
      say(error.message);
    },
    [say, signOut],
  );

  useEffect(() => {
    if (!signedIn) return;
    get('/admin/session')
      .then(() => get('/products'))
      .then((list) => {
        setProducts(list);
        setEditing(list.find((product) => product.id === editId) ?? null);
      }, onError);
  }, [signedIn, editId, onError]);

  if (!signedIn) return <Login onDone={() => setSignedIn(true)} />;

  function onSaved(saved) {
    setProducts((list) =>
      list.some((product) => product.id === saved.id)
        ? list.map((product) => (product.id === saved.id ? saved : product))
        : [saved, ...list],
    );
    setEditing(null);
    say(`Saved ${saved.name}.`);
  }

  async function confirmDelete() {
    try {
      await del(`/admin/products/${deleting.id}`);
      setProducts((list) => list.filter((product) => product.id !== deleting.id));
      say(`Deleted ${deleting.name}.`);
    } catch (error) {
      onError(error);
    }
    setDeleting(null);
  }

  const soldOut = products?.filter((product) => !product.inStock).length ?? 0;

  return (
    <div className="admin">
      <header className="admin-bar">
        <div className="wrap">
          <span className="logo">{shop.name} admin</span>
          <nav aria-label="Admin">
            {Object.entries(TABS).map(([key, label]) => (
              <button key={key} aria-current={tab === key ? 'true' : undefined} onClick={() => setTab(key)}>
                {label}
              </button>
            ))}
          </nav>
          <div>
            <Link to="/">View shop</Link>
            <button onClick={signOut}>Sign out</button>
          </div>
        </div>
      </header>

      <div className="wrap page-pad">
        {tab === 'home' && (
          <Dashboard
            products={products}
            onError={onError}
            onOpen={setTab}
            onEdit={setEditing}
            onAdd={() => setEditing({})}
          />
        )}
        {tab === 'photos' && (
          <Photos
            products={products}
            onAdded={onSaved}
            onChanged={(saved) =>
              setProducts((list) => list.map((product) => (product.id === saved.id ? saved : product)))
            }
            onError={onError}
          />
        )}
        {tab === 'inbox' && <Inbox onError={onError} />}
        {tab === 'shop' && <ShopDetails onError={onError} />}
        {tab === 'sarees' && (
          <>
            <div className="admin-head">
              <div>
                <h1>Sarees</h1>
                <p className="muted">
                  {products ? `${products.length} in the shop, ${soldOut} out of stock` : 'Loading.'}
                </p>
              </div>
              <button className="btn" onClick={() => setEditing({})}>
                Add saree
              </button>
            </div>
            <ul className="rows">
              {products?.map((product) => (
                <SareeRow
                  key={`${product.id}-${product.price}-${product.salePrice}-${product.stock}`}
                  product={product}
                  onSaved={onSaved}
                  onError={onError}
                  onEdit={() => setEditing(product)}
                  onDelete={() => setDeleting(product)}
                />
              ))}
            </ul>
          </>
        )}
      </div>

      {editing && (
        <SareeForm saree={editing} onClose={() => setEditing(null)} onSaved={onSaved} onError={onError} />
      )}
      {deleting && (
        <Dialog label="Delete saree" className="small-dialog" onClose={() => setDeleting(null)}>
          <h2>Delete {deleting.name}?</h2>
          <p>It leaves the shop and its uploaded photos are removed. This cannot be undone.</p>
          <div className="buy-row">
            <button className="btn" onClick={confirmDelete}>
              Delete saree
            </button>
            <button className="btn line" onClick={() => setDeleting(null)}>
              Keep it
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
