# EcoCycle handoff

- Goal: maintain a clear, responsive e-waste educational demo, with no real-world collection, financial-value rewards, fake verification or simulated OAuth claims.
- Active frontend: src/App.jsx. Backend server.js needs Node 22.13+, preferably Node 24. Use a brand-new database; don't use the historical plaintext database or put credentials in files.
- Do not weaken password hashing, opaque server-side sessions, per-account checks, cookie flags, transaction semantics, input validation or private database storage.
- Tests: npm ci; npm run build; npm test. Integration tests are isolated to a synthetic database and never touch customer data.
- Preserve existing layout/flows where possible; label illustrative centers, pickup requests, demo rewards and sample leaderboard honestly. No real merchant approval, pickup or live auth beyond local demo accounts.
- Publishing is not authorized automatically. Do not deploy to public static hosting as if the backend exists.
- Historical responsive guide files describe prior UI changes, not verified current production readiness.

This is the compatibility/backport version of the older Eco-Cycle repo. Keep the newer repo as the primary workstream; avoid claiming two distinct flagship apps.
