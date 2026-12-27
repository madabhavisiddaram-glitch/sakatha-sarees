# Put the shop online with Cloudflare (free plan)

You need Node.js 22 or newer (check with `node -v`) and a free account at https://dash.cloudflare.com/sign-up.

Run these in PowerShell, one at a time, from the project folder:

```
cd cloudflare
npm install
npx wrangler login
npm run deploy
```

`wrangler login` opens your browser; click Allow. The first deploy creates the database and prints your website address.
If it asks you to choose a `workers.dev` name, pick any free one.

Then set your passwords. Each command asks for the value:

```
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put JWT_SECRET
npx wrangler secret put SMTP_USER
npx wrangler secret put SMTP_PASS
```

- ADMIN_PASSWORD: at least 10 characters.
- JWT_SECRET: any random text of 32 characters or more.
- SMTP_USER and SMTP_PASS: your Gmail address and Gmail app password. Skip both for no order emails.

Admin page: your website address followed by `/admin`.

To publish changes later, run `npm run deploy` again. Your sarees and orders stay.

Sarees and photos saved on your laptop are not copied. Add them in the live admin page.
