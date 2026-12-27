# Repository Guidelines

## Project Structure

- `server.js` starts Express, serves the browser UI, mounts the `/api` routers, and serves printable invoices.
- `routes/` contains the products, orders, customers, and reports HTTP handlers. Keep request parsing and HTTP responses here. Put business rules in the matching `lib/` module.
- `public/` contains the HTML, CSS, and plain browser JavaScript.
- `config.js` holds shop settings, GST slabs, and coupons. `data/db.json` is the live JSON store for local runs. Use `lib/store.js` for database reads, writes, and audit entries.

## Local Development

Run these commands from the repository root:

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs `server.js`. Open `http://localhost:3000` unless you set `PORT`.
- `node --test` runs the checked-in test suite from the repository root.
- `npm test` is still a placeholder that exits with an error. There is no build step or configured linter.

## Coding Style

Use two-space indentation, single quotes, semicolons, and camelCase names such as `recordSettlement`. Follow the existing CommonJS `require` and `exports` patterns on the server. Keep browser changes compatible with the plain scripts in `public/js/`. Reuse existing pricing, tax, inventory, and ledger functions when their behavior matches the change.

## Verification

`test/orders-ledger.test.js` uses Node’s built-in `node:test` and `node:assert/strict`. It covers order history sorting across months and years, inclusive date filters, date normalization, and Khata settlements with numeric, string, and invalid amounts. Keep unit test fixtures in memory and avoid reading or writing `data/db.json` from tests. There is no coverage threshold.

For UI or API verification, use a disposable copy of `data/db.json` and check the affected responses and persisted values. Keep local transaction data and database backups out of commits.

## Commits and Pull Requests

Git history was unavailable in this checkout. Use a short, imperative commit subject, such as `Fix order date filtering`. Describe the behavior change and verification steps in the pull request, link the issue when available, and include screenshots for visible UI changes. Call out changes to persisted data or accounting calculations.
