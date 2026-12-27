import { useEffect, useState } from 'react';
import { del, get, patch } from '../../utils/api.js';

const when = (date) => new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function Inbox({ onError }) {
  const [inbox, setInbox] = useState(null);

  useEffect(() => {
    get('/admin/inbox').then(setInbox, onError);
  }, [onError]);

  const setMessages = (change) => setInbox((current) => ({ ...current, messages: change(current.messages) }));

  async function toggleDone(item) {
    try {
      const saved = await patch(`/admin/messages/${item.id}`, { done: !item.done });
      setMessages((list) => list.map((other) => (other.id === saved.id ? saved : other)));
    } catch (error) {
      onError(error);
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete the message from ${item.name}? This cannot be undone.`)) return;
    try {
      await del(`/admin/messages/${item.id}`);
      setMessages((list) => list.filter((other) => other.id !== item.id));
    } catch (error) {
      onError(error);
    }
  }

  if (!inbox) return <p>Loading messages.</p>;

  return (
    <div className="inbox">
      <section>
        <h2>Messages and order requests</h2>
        {!inbox.messages.length && <p>No messages yet. Contact form messages and order requests appear here.</p>}
        <ul>
          {inbox.messages.map((item) => (
            <li key={item.id}>
              <p>
                <strong>{item.name}</strong> <span className="muted">{when(item.createdAt)}</span>
              </p>
              <p>
                <a href={`mailto:${item.email}`}>{item.email}</a> {item.phone}
              </p>
              <p className="msg">{item.message}</p>
              {item.isOrder && (
                <p className="muted">
                  {
                    {
                      sent: 'Confirmation email sent to the customer.',
                      sending: 'Sending the confirmation email.',
                      failed: 'Confirmation email failed. Please contact the customer yourself.',
                      off: 'Email is not set up, so no confirmation was sent.',
                    }[item.emailStatus]
                  }
                </p>
              )}
              <p className="msg-actions">
                <span className={`stock ${item.done ? '' : 'none'}`}>{item.done ? 'Done' : 'New'}</span>
                <button className="text-link" onClick={() => toggleDone(item)}>
                  {item.done ? 'Mark as new' : 'Mark as done'}
                </button>
                <button className="text-link" onClick={() => remove(item)}>
                  Delete
                </button>
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Newsletter subscribers ({inbox.subscribers.length})</h2>
        {!inbox.subscribers.length && <p>No subscribers yet.</p>}
        <ul className="plain">
          {inbox.subscribers.map((item) => (
            <li key={item.id}>{item.email}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
