import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');
dotenv.config({ path: envFile, quiet: true });

// Fills in anything missing on the first start, so there is nothing to set up by hand.
function fillMissing(defaults) {
  const missing = Object.entries(defaults).filter(([key]) => !process.env[key]?.trim());
  if (!missing.length) return [];
  const source = fs.existsSync(envFile) ? envFile : path.join(root, '.env.example');
  let text = fs.existsSync(source) ? fs.readFileSync(source, 'utf8') : '';
  for (const [key, value] of missing) {
    process.env[key] = value;
    const line = new RegExp(`^${key}=.*`, 'm');
    text = line.test(text) ? text.replace(line, `${key}=${value}`) : `${text.trimEnd()}\n${key}=${value}\n`;
  }
  fs.writeFileSync(envFile, text, { mode: 0o600 });
  return missing.map(([key]) => key);
}

const filled = fillMissing({
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: randomBytes(6).toString('hex'),
  JWT_SECRET: randomBytes(48).toString('hex'),
});

const env = process.env;

export const config = {
  jwtSecret: env.JWT_SECRET.trim(),
  adminEmail: env.ADMIN_EMAIL.trim().toLowerCase(),
  adminPassword: env.ADMIN_PASSWORD.trim(),
  port: Number(env.PORT) || 5000,
  dataDir: env.DATA_DIR?.trim() ? path.resolve(env.DATA_DIR.trim()) : path.join(root, 'data'),
  sampleData: path.join(root, 'sample-data.json'),
  clientOrigin: env.CLIENT_ORIGIN ?? '',
  trustProxy: Number(env.TRUST_PROXY) || 0,
  frontendDist: path.join(root, '../frontend/dist'),
  smtp: {
    host: env.SMTP_HOST?.trim() || 'smtp.gmail.com',
    port: Number(env.SMTP_PORT) || 465,
    user: env.SMTP_USER?.trim() ?? '',
    // Google shows app passwords in groups of four with spaces.
    pass: env.SMTP_PASS?.replace(/\s/g, '') ?? '',
  },
};

const problems = [];
if (!config.adminEmail.includes('@')) problems.push('ADMIN_EMAIL must be an email address.');
if (config.adminPassword.length < 10) problems.push('ADMIN_PASSWORD must have at least 10 characters.');
if (config.jwtSecret.length < 32) problems.push('JWT_SECRET must have at least 32 characters, or be left empty.');
if (problems.length) {
  console.error(`Fix backend/.env, then start again:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

if (filled.includes('ADMIN_PASSWORD')) {
  console.log('Created your admin login. You can change it in backend/.env.');
  console.log(`  Email:    ${config.adminEmail}`);
  console.log(`  Password: ${config.adminPassword}`);
}
