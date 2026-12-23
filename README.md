# Eco-Cycle — maintained compatibility edition

A responsive e-waste recycling **educational demo**: users can learn about electronics recycling, log simulated activities, request sample pickups and view illustrative rewards from a React interface. This project is built with React, Vite, Express, Node.js and SQLite.

> **Not a live collection or reward platform.** Sample recycling centers, pickup slots, leaderboard entries and reward offers are fictional/illustrative. No actual device/photo verification, pickup arrangements, merchant coupon redemption, or Google sign-in is connected. Do not enter real personal data into the demo.

## Features
- Responsive mobile/tablet/desktop dashboard.
- Authenticated local accounts, recycling activity and demo-points history.
- Sample recycling locations and simulated pickup records.
- Demo rewards with point balance, controlled deductions and one redemption per reward.

## Start locally
Requires Node.js 22.13+ (Node.js 24 recommended).
```sh
npm ci
npm run dev
```
Open **http://127.0.0.1:5173**, create a demo account with fictional email and a unique password (at least 12 characters). The server creates a fresh, ignored SQLite database; the original database is not supplied. Do not reuse passwords from other accounts.

```sh
npm run build
npm test
```
The integration test uses a fresh temporary synthetic database and tests the production-mode web entry, authentication, account isolation, logout, points calculation, validation and transactional rewards. It does not call merchant services or access the original database.

## Structure

```
src/App.jsx            active React application
src/main.jsx           app entrypoint
src/responsive.css     responsive layout
src/useResponsive.js   responsive helpers
server.js              Express routes, hashing, sessions, node:sqlite
tests/server.test.cjs  local synthetic end-to-end HTTP checks
.github/workflows/     read-only PR/manual build checks (no auto-publish)
```

## Security and limits
- Salting and scrypt password hashing, with opaque random session tokens stored as hashes; browser sessions use HttpOnly + SameSite=Strict cookies; production cookies require HTTPS.
- Account identities come from server-authenticated sessions, not localStorage or a caller-selected record ID.
- No public data files: DB, caches and environment secrets are ignored; no original database, credentials or Git history in this handoff.
- Cookie-backed same-origin API, request size bounds, login throttling and SQLite parameterized queries. Points are calculated on the server; deductions are atomic; duplicate coupon redemption is rejected. Activity is still **self-reported demo only**, not anti-fraud verification.
- Removed the misleading simulated Google login and real-world claims from the demo flows. The old unused root EcoCycle.jsx is superseded by src/App.jsx.
- Before real deployment: rotate any historical/reused passwords; recover privately if needed and review prior public Git history for tracked database files; do not import the legacy plaintext-password DB. Add real account recovery, email verification, persistent rate limiting, reviewed hosting/backups and a proper security assessment. A historical database was tracked in the original repository; its contents were **not inspected** and it must not be made public again.
- This is a Node server plus frontend. GitHub Pages/static Netlify hosting alone cannot run the API. The local copy does not auto-deploy; production publishing is not part of this handoff. For a future approved deployment, use a Node-capable host with TLS and persistent private disk. Set NODE_ENV=production; set HOST=0.0.0.0 only behind the intended TLS proxy. Never set ECO_ALLOW_INSECURE_LOCAL=1 in a public deployment.

## Repository polish
Upstream base: https://github.com/T2503BCA0053/Eco-Cycle (commit 21f7e0f). The original checkout lacked the src/main.jsx and responsive source referenced by index.html. Its root HTML, package, server and legacy EcoCycle.jsx were byte-identical to the newer ECO-cycle-2026- repository. This working copy backports the newer responsive src/ files and the tested security fixes so the older repository can build. The prior GitHub Pages workflow that uploaded the entire repository was replaced by non-deploying checks; a static host cannot run this server.
Proposed GitHub description: "Earlier EcoCycle project, maintained as a secure local recycling education demo; see ECO-cycle-2026- for the primary project."
The additional responsive guides are historical engineering references; their old production-readiness statements do not reflect current security or deployment requirements.

## Open-source readiness
Proposed repository topics: `react`, `express`, `nodejs`, `sqlite`, `recycling`, `sustainability`, `responsive-web`. See CONTRIBUTING.md and SECURITY.md before publishing. Package metadata previously declared ISC, but a standalone license was not found. The upstream code citations contain third-party snippets with unknown or Apache-2.0 provenance. Review ownership and obligations, replace any unlicensed code/assets, and confirm the chosen project license before public redistribution. No new license has been applied or represented as cleared.
