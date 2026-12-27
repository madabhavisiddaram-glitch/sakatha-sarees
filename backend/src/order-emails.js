// The wording of the order emails, shared by the Node and Cloudflare servers.
const rupees = (value) => `Rs. ${value.toLocaleString('en-IN')}`;

// A name holding a web address is left out, so the order form cannot be used to send links to strangers.
const greeting = (name) => (/[.:/@]\s*\S|www/i.test(name) ? 'Hello,' : `Hello ${name},`);

// The customer's email lists only what the shop has saved, never text typed into the form.
export function orderEmails({ order, settings, shopAddress }) {
  const lines = order.items.map((item) => `${item.qty} x ${item.name} - ${rupees(item.qty * item.price)}`);
  const summary = `${lines.join('\n')}\n\nShipping: ${rupees(order.shipping)}\nTotal: ${rupees(order.total)}`;

  return [
    {
      to: order.email,
      subject: `Your order is confirmed - ${settings.name}`,
      text: `${greeting(order.name)}

Thank you. Your order is confirmed.
Our team will contact you soon about payment and delivery.

Your order:
${summary}

${settings.name}
${settings.phone}`,
    },
    {
      to: shopAddress,
      replyTo: order.email,
      subject: `New order from ${order.name.replace(/\s+/g, ' ')}`,
      text: `Name: ${order.name}
Email: ${order.email}
Phone: ${order.phone}

${summary}

Customer's message:
${order.message}`,
    },
  ];
}
