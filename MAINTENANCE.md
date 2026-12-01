# Maintenance mode

Show a branded "We'll Be Back Soon." page instead of the website, then switch back, without touching DNS, the Vercel project or the domain.

## How it works

`src/server.ts` is the first code that runs for every request. When the environment variable `MAINTENANCE_MODE` is `true`, it returns the maintenance page and the rest of the app (routes, database, Supabase) is never touched. When the variable is unset or `false`, the normal website runs exactly as before.

- The page is sent with **HTTP 503**, `Retry-After: 3600` and `Cache-Control: no-store`. Search engines read that as "temporary, keep the existing pages". This is why the page does **not** use `noindex` by default.
- Checkout, cart and every other server-function call also get a 503 while maintenance is on, so no orders can be placed mid-maintenance.
- Static files in `public/` (images, favicons, `robots.txt`) are still served by Vercel's CDN.
- The variable has no `VITE_` prefix, so it is read on the server at request time and never shipped to browsers.

## Files

| File | Change |
| --- | --- |
| `src/server.ts` | **Modified.** Two lines added: an import and a guard at the top of `fetch`. |
| `src/maintenance/config.ts` | **New.** All editable content: wording, reason, contact, theme, retry time. |
| `src/maintenance/render.ts` | **New.** Builds the page as one self-contained HTML string. |
| `src/maintenance/index.ts` | **New.** The `MAINTENANCE_MODE` check and the 503 response. |
| `.env.example` | **Modified.** Documents the new variables. |
| `MAINTENANCE.md` | **New.** This file. |

No other file is touched and no dependency is added.

## Editing the page

Edit `src/maintenance/config.ts`. Contact details are read from `src/data/business.ts`, so they always match the main site. Social links stay hidden because they are still `#` placeholders there.

Quick changes without editing code (set in Vercel, then redeploy):

| Variable | Effect |
| --- | --- |
| `MAINTENANCE_MODE` | `true` shows the page. Anything else shows the site. |
| `MAINTENANCE_STATE` | `scheduled`, `unavailable` (default) or `restoring`. |
| `MAINTENANCE_REASON` | Text for the "Reason" line. |
| `MAINTENANCE_ETA` | ISO date, for example `2026-12-02T09:00:00+03:00`. Hidden if unset or already past. |
| `MAINTENANCE_UPDATED` | ISO date for the "Last updated" line. Hidden if unset. |

The `restoring` state says services are being restored and never claims the site is working.

## Run locally

```powershell
npm install
$env:MAINTENANCE_MODE = "true"
npm run dev
# open http://localhost:8080  (the maintenance page, status 503)

Remove-Item Env:MAINTENANCE_MODE
npm run dev
# open http://localhost:8080  (the normal website)
```

Build check (the same build Vercel runs): `npm run build`

## Test on Vercel first (recommended, production untouched)

1. Vercel dashboard → your project → **Settings → Environment Variables**.
2. Add `MAINTENANCE_MODE` = `true` and tick **Preview** only (untick Production and Development).
3. Push a branch (for example `maintenance-mode`) and open the Preview URL Vercel gives you. You should see the maintenance page.
4. When satisfied, merge the branch. Production keeps running the normal site because `MAINTENANCE_MODE` is not set there yet.
5. Delete the Preview-only variable, or keep it for future preview tests.

## Switch maintenance ON in production

1. **Settings → Environment Variables** → add `MAINTENANCE_MODE` = `true` for **Production**. Optionally add the overrides above.
2. **Deployments** → open the latest Production deployment → **⋯ → Redeploy**. Environment variable changes apply only to new deployments, so this step is required.
3. Open `https://www.jnbpowertools.co.ke` in a private window. You should see the maintenance page.

## Switch maintenance OFF (restore the original website)

**Fastest: Instant Rollback.** In **Deployments**, find the last deployment from before you switched maintenance on, and use **⋯ → Promote to Production** (or "Instant Rollback", depending on your dashboard). The previous deployment carries its own variable values, so the normal site returns in seconds with no rebuild.

**Or via the variable:** set `MAINTENANCE_MODE` to `false` (or delete it) for Production, then **Redeploy** as above.

Nothing needs rebuilding from scratch: the original code and deployment are untouched either way.

## What is never changed

The Vercel project, the GitHub repository, the production deployment, the custom domain and the Hostinger DNS records.

## Testing checklist

Verified while building (isolated modules, headless browser):

- [x] New code passes strict TypeScript checking.
- [x] Switch accepts `true`, `1`, `on`; ignores `false`, empty, unset.
- [x] Page returns 503 with `Retry-After` and `no-store`; HEAD has no body; POST gets plain-text 503.
- [x] All three states render; "restoring" makes no operational claim.
- [x] ETA and "last updated" are hidden when not set (and ETA when in the past).
- [x] Reason text is HTML-escaped; contact links are validated (WhatsApp/phone digits only, email format, social links must be https).
- [x] No horizontal overflow at 1280, 820 and 390 px wide; no console errors.

**To confirm yourself** (not testable outside your environment):

- [ ] `npm install` and `npm run build` complete on your machine.
- [ ] With `MAINTENANCE_MODE` unset, every normal route (`/`, `/products`, `/contact`, `/cart`, `/admin/login`) behaves as before.
- [ ] Preview deployment shows the maintenance page (steps above).
- [ ] After production switch-on and switch-off, the domain resolves and the site loads normally.
- [ ] Logo mark, favicon and WhatsApp/phone/email links work on a real phone.

## SEO notes

A short 503 is the safest signal and needs no `noindex`. If maintenance may last **several days**, search engines can start dropping pages; consider shortening the window rather than adding `noindex`, which can slow recovery. If you do want `noindex`, set `noindex: true` in `config.ts` and remove it again afterwards.
