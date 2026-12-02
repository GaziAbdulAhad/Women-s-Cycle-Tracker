# চক্র — Women's Period, Ovulation & Cycle Tracker

HTML/CSS/vanilla-JS frontend on GitHub Pages → Cloudflare Worker (gateway) → Google Apps Script (business logic) → private Google Sheet.
Sign-in is Google Identity Services. All predictions are **estimates**, computed in the browser by `js/cycle-engine.js`.

```
Browser (GitHub Pages) ──Bearer session──▶ Cloudflare Worker ──HMAC-signed envelope──▶ Apps Script ──▶ private Google Sheet
   Google Sign-In ID token ─────────────────▶ (verifies token, issues 2h session in KV)   (authorises every action)
```

## What runs where
| Where | Files |
|---|---|
| GitHub Pages | `*.html`, `css/`, `js/`, `admin/` |
| Cloudflare Worker | `worker/` (`wrangler.toml`, `src/`) |
| Google Apps Script | `apps-script/*.gs` |
| Dev only | `tests/`, `docs/`, `package.json` |

## Features
Period log (create/edit/delete), estimated next period / ovulation / fertile window, calendar (month/week), daily journal, history, reports (chart, CSV, print/PDF), reminders (in-app + optional neutral e-mail), data export (JSON), account deletion, consent records, health-education pages + CMS, admin dashboard (roles: super_admin, support_admin, content_editor).

## Security model in one paragraph
Identity comes only from a Google ID token verified by the Worker (signature, issuer, audience, expiry, freshness, one-time nonce). The browser holds an opaque, revocable session; the Worker signs each request to Apps Script (HMAC, timestamp, nonce); Apps Script re-checks the signature, takes the user id only from it, scopes every read/write to that user, and reads admin roles only from the `AdminRoles` sheet. Admin APIs never return cycles, logs, symptoms or notes. Strict CSP on every page; no HTML-string injection; CSV export neutralises formulas.

## Design notes
Self-hosted Hind Siliguri font (`fonts/`, SIL OFL) so no visitor data goes to Google Fonts. Mobile uses a bottom tab bar; desktop a top bar with an "আরও" menu. Light/dark follows the device. `login.html`/`register.html` allow inline *styles* (not scripts) because Google's sign-in button injects them.

<<<<<<< HEAD
=======
## Legal / consent (draft: needs a lawyer)
Sign-in creates an account; **no health data is taken before** the user declares their age (18+) and ticks a SEPARATE explicit health-data consent. The server enforces it on every data request (`CONSENT_REQUIRED`), keeps an evidence log in the `Consents` sheet, lets users withdraw, export and delete, and refuses under-18 users by default (`MINORS_POLICY: 'block'`). Every legal choice that belongs to the owner or a lawyer is listed in `docs/legal-decisions.md`.

>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
## Limits you must understand
- **The spreadsheet owner can read all data** (it is not end-to-end encrypted). This is disclosed on the privacy page.
- Google Sheets/Apps Script are not designed for regulated health-data workloads, have quotas, and are slow for large data (plan a real database beyond tens of thousands of rows).
- Deleted rows can survive in the Sheet's version history and in any backups you keep until you remove them.
- Worker rate limiting uses Cloudflare's Rate Limiting binding when configured (per key, per location, a loose filter), otherwise a per-isolate counter. See `docs/quotas-and-limits.md` for every quota and the capacity estimate.
- Legal pages and health-education text are **drafts** that need professional review.

## Tests
`npm i && npm test` (Node 20+). Covers the cycle engine, calendar/report models, the real Apps Script code (in a vm with mocks), the real Worker + Apps Script together (mock Google keys/network), static CSP/XSS rules, and page smoke tests in jsdom. **Not covered:** real Google Sign-In, a real Sheet/Apps Script deployment, real cross-origin browsers, layout. See `docs/security-test-plan.md`.

## Docs
<<<<<<< HEAD
`docs/quotas-and-limits.md` · `docs/deploy-guide.md` · `docs/launch-checklist.md` · `docs/security-test-plan.md` · `docs/troubleshooting.md` · `docs/apps-script-setup.md` · `docs/gateway-deploy.md` · `docs/frontend-setup.md`
=======
`docs/legal-decisions.md` · `docs/quotas-and-limits.md` · `docs/deploy-guide.md` · `docs/launch-checklist.md` · `docs/security-test-plan.md` · `docs/troubleshooting.md` · `docs/apps-script-setup.md` · `docs/gateway-deploy.md` · `docs/frontend-setup.md`
>>>>>>> cab7e92 (Initialize project with Step 3 compliance and UI improvements)
