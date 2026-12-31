# Landing page.

## Current landing and demo requests

`components/landing-page.js` implements the November 2026 landing handoff in React,
with static illustrative examples, responsive navigation and reduced-motion-aware
animations. `components/demo-form.js` renders the only contact form at
`/request-a-demo/`. `/request-access/` and `/book-a-demo/` show the same form so
existing links, such as the dashboard login, keep working. Shared
marketing styles live in `theme/marketing.css`; logo assets live in `public/`.
The site is statically exported to S3 behind CloudFront and to legacy GitHub Pages, including the
form directory routes. Do not add a Next.js API handler for this form.

English is served at the root and Spanish under `/es/`; files in `pages/` only choose
the language and component. Write visitor-facing copy as `t(english, spanish)`
([data/i18n.js](data/i18n.js)) so both languages change together. Form options submit
their English value in both languages.

The form posts to `https://contact.xcalon.ai/access-requests`, deployed by
`Axcalon/Infra` (`landing_contact.tf`). The existing Turnstile widget sitekey is
`0x4AAAAAAF03PSpnBuhgq60_`, with action `access_request`. Its secret belongs only
in AWS Secrets Manager `naxus/landing/turnstile`, never in this repository or a
`NEXT_PUBLIC_*` variable. The server validates success, action and production
hostname before emailing all fields to `info@xcalon.ai`, with the requester's
email as Reply-To. Failed submissions retain the form and reset the CAPTCHA.
Turnstile runs only after the visitor clicks "Verify I’m human"; each submission
still requires a fresh token. Managed Turnstile may complete without a second
checkbox interaction, since Cloudflare decides whether one is needed.

With Node.js 24, run `npm ci` and `npm run build`. Preview the exported
`out/` directory using a static HTTP server and check `/`, `/request-a-demo/`
and their `/es/` versions at
both mobile and desktop widths. The push to `main` deploys through GitHub Pages.

### CI dependency reuse

Installed dependencies are cached by exact OS, architecture, Node version and
package/lockfile hashes. Cache misses still use `npm ci`; every deployment builds
and statically exports the site. Root documentation-only pushes skip deployment.
