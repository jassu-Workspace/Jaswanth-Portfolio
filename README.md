# Jaswanth Dangeti — Folio

Use Node 24.2 or newer. Run `npm start` and open http://127.0.0.1:3000.
The server loads the site files at startup. Restart it after edits.

## Messages

Run `npm run inbox` locally to read enquiries, newest first.
The form saves names, email addresses and messages in `data/inbox.sqlite`.
It sends no email notifications. The email link opens the visitor’s email client.
Vercel serves static files. The contact links open an email draft. Only the Node server enables the SQLite form.

Keep the data directory private and persistent. Do not serve the repository with a generic file server.
Use the included Node server. It serves only the public assets listed in server.mjs.
Set HOST and PORT for your hosting environment. Use HTTPS on public deployments.
The server accepts five messages per socket IP per ten-minute window.
A reverse proxy shares its quota across visitors. Configure client rate limits at the proxy before public use.

## Checks

Run `npm test` for the SQLite and HTTP tests.
Browser checks require Playwright and Chrome. Set CHROME_PATH to the Chrome executable, then run `npm run test:browser`.
Tests use separate databases.
