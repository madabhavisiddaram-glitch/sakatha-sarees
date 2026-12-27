// Sends the order emails. Does nothing until SMTP_USER and SMTP_PASS are set in backend/.env.
import nodemailer from 'nodemailer';
import { config } from './config.js';
import { orderEmails } from './order-emails.js';

const { host, port, user, pass } = config.smtp;
const local = host === 'localhost' || host === '127.0.0.1';

const transport =
  user && pass
    ? nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        requireTLS: port !== 465 && !local,
        auth: { user, pass },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      })
    : null;

export const mailReady = Boolean(transport);

export async function sendOrderEmails({ order, settings }) {
  const from = { name: settings.name, address: user };
  const [customer, owner] = await Promise.allSettled(
    orderEmails({ order, settings, shopAddress: user }).map((mail) => transport.sendMail({ from, ...mail })),
  );

  for (const result of [customer, owner]) {
    if (result.status === 'rejected') console.error(`Order email was not sent: ${result.reason.message}`);
  }
  return customer.status === 'fulfilled';
}
