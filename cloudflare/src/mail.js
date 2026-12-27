import { WorkerMailer } from 'worker-mailer';
import { orderEmails } from '../../backend/src/order-emails.js';

export const mailReady = (env) => Boolean(env.SMTP_USER && env.SMTP_PASS);

export async function sendOrderEmails(env, { order, settings }) {
  const user = env.SMTP_USER.trim();
  const port = Number(env.SMTP_PORT) || 465;
  let mailer;
  try {
    mailer = await WorkerMailer.connect({
      host: env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      startTls: port === 587,
      authType: 'plain',
      // Google shows app passwords in groups of four with spaces.
      credentials: { username: user, password: env.SMTP_PASS.replace(/\s/g, '') },
      socketTimeoutMs: 10_000,
      responseTimeoutMs: 15_000,
    });
  } catch (error) {
    console.error(`Order email was not sent: ${error.message}`);
    return false;
  }

  const sent = [];
  for (const { to, replyTo, subject, text } of orderEmails({ order, settings, shopAddress: user })) {
    try {
      await mailer.send({ from: { name: settings.name, email: user }, to, reply: replyTo, subject, text });
      sent.push(true);
    } catch (error) {
      console.error(`Order email was not sent: ${error.message}`);
      sent.push(false);
    }
  }
  await mailer.close();
  return sent[0]; // The first one is the customer's.
}
