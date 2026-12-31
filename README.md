# Landing page.

## Current landing and access requests

`components/landing-page.js` implements the November 2026 landing handoff in React,
with static illustrative examples, responsive navigation and reduced-motion-aware
animations. `components/contact-form.js` renders both the invite-only request form
(`/request-access/`) and the short demo form (`/book-a-demo/`). Shared
marketing styles live in `theme/marketing.css`; logo assets live in `public/`.
The site is statically exported to S3 behind CloudFront and to legacy GitHub Pages, including the
`/request-access/` directory route. Do not add a Next.js API handler for this form.

English is served at the root and Spanish under `/es/`; files in `pages/` only choose
the language and form. Write visitor-facing copy as `t(english, spanish)`
([data/i18n.js](data/i18n.js)) so both languages change together. Form options submit
their English value in both languages.

Both forms post `request_type` (`access` or `demo`). Demo requests need the Infra
contact Lambda to accept `request_type: "demo"`, so deploy that support first.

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
`out/` directory using a static HTTP server and check `/`, `/request-access/`,
`/book-a-demo/` and their `/es/` versions at
both mobile and desktop widths. The push to `main` deploys through GitHub Pages.

### CI dependency reuse

Installed dependencies are cached by exact OS, architecture, Node version and
package/lockfile hashes. Cache misses still use `npm ci`; every deployment builds
and statically exports the site. Root documentation-only pushes skip deployment.
