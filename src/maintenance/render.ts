/**
 * Renders the maintenance page as one self-contained HTML string.
 *
 * Deliberately independent of React, the database and every third-party
 * service, so it keeps working even if the rest of the app is down. All
 * visible content comes from ./config.ts, and every value is escaped or
 * validated before it reaches the page.
 */
import {
  maintenanceConfig,
  STATE_CONTENT,
  type MaintenanceConfig,
  type MaintenanceState,
} from "./config";

/* ───────────── helpers ───────────── */

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const isDigits = (s: string) => /^\d{8,15}$/.test(s);
const isEmail = (s: string) => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(s);
const isHttps = (s: string) => {
  try {
    return new URL(s).protocol === "https:";
  } catch {
    return false;
  }
};

function formatPhone(digits: string) {
  const m = /^(254)(\d{3})(\d{3})(\d{3})$/.exec(digits);
  return m ? `+${m[1]} ${m[2]} ${m[3]} ${m[4]}` : `+${digits}`;
}

function formatDate(iso: string | null, timeZone: string, hideIfPast = false) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  if (hideIfPast && d.getTime() < Date.now()) return null;
  try {
    const text = new Intl.DateTimeFormat("en-KE", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone,
    }).format(d);
    return { text, iso: d.toISOString() };
  } catch {
    return { text: d.toUTCString(), iso: d.toISOString() };
  }
}

/** Config plus optional environment overrides, validated. */
export function resolveConfig(): MaintenanceConfig {
  const env = process.env;
  const cfg = { ...maintenanceConfig };
  const state = env.MAINTENANCE_STATE?.trim().toLowerCase();
  if (state && state in STATE_CONTENT) cfg.state = state as MaintenanceState;
  if (env.MAINTENANCE_REASON?.trim()) cfg.reason = env.MAINTENANCE_REASON.trim();
  if (env.MAINTENANCE_ETA?.trim()) cfg.estimatedReturn = env.MAINTENANCE_ETA.trim();
  if (env.MAINTENANCE_UPDATED?.trim()) cfg.lastUpdated = env.MAINTENANCE_UPDATED.trim();
  return cfg;
}

/* ───────────── page ───────────── */

export function renderMaintenancePage(cfg: MaintenanceConfig = resolveConfig()): string {
  const base = STATE_CONTENT[cfg.state] ?? STATE_CONTENT.unavailable;
  const title = cfg.title?.trim() || base.title;
  const message = cfg.message?.trim() || base.message;
  const eta = formatDate(cfg.estimatedReturn, cfg.timeZone, true);
  const updated = formatDate(cfg.lastUpdated, cfg.timeZone);
  const siteUrl = isHttps(cfg.siteUrl) ? cfg.siteUrl.replace(/\/$/, "") : "";
  const shareImage = siteUrl && cfg.shareImage.startsWith("/") ? siteUrl + cfg.shareImage : "";
  const pageTitle = `${base.statusLabel} - ${cfg.businessName}`;

  /* status list */
  const facts: string[] = [
    `<div><dt>Website status</dt><dd>${esc(base.statusLabel)}</dd></div>`,
  ];
  if (cfg.reason.trim()) facts.push(`<div><dt>Reason</dt><dd>${esc(cfg.reason)}</dd></div>`);
  if (eta)
    facts.push(
      `<div><dt>Estimated return</dt><dd><time datetime="${esc(eta.iso)}">${esc(eta.text)}</time></dd></div>`,
    );
  if (updated)
    facts.push(
      `<div><dt>Last updated</dt><dd><time datetime="${esc(updated.iso)}">${esc(updated.text)}</time></dd></div>`,
    );

  /* contact links: only valid, configured ones are rendered */
  const links: string[] = [];
  if (cfg.showContact) {
    if (isDigits(cfg.whatsapp))
      links.push(
        `<a class="btn btn-main" href="https://wa.me/${cfg.whatsapp}" target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>`,
      );
    if (isDigits(cfg.phone))
      links.push(`<a class="btn" href="tel:+${cfg.phone}">Call ${esc(formatPhone(cfg.phone))}</a>`);
    if (isEmail(cfg.email))
      links.push(`<a class="btn" href="mailto:${esc(cfg.email)}">Email ${esc(cfg.email)}</a>`);
  }
  const contact = links.length
    ? `<section class="help wrap" aria-labelledby="help-h">
        <h2 id="help-h">Need Assistance?</h2>
        <p>If you need assistance in the meantime, please get in touch with our team.</p>
        <div class="actions">${links.join("")}</div>
      </section>`
    : "";

  /* optional social links */
  const socials = cfg.showSocialLinks
    ? Object.entries(cfg.socials)
        .filter(([, url]) => isHttps(url))
        .map(
          ([name, url]) =>
            `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name[0].toUpperCase() + name.slice(1))}</a>`,
        )
        .join("")
    : "";

  const robots = cfg.noindex ? `<meta name="robots" content="noindex, follow">` : "";
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="en" data-theme="${cfg.theme === "dark" ? "dark" : "light"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(cfg.description)}">
${robots}
<meta name="theme-color" content="#102a43">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(cfg.businessName)}">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(cfg.description)}">
${shareImage ? `<meta property="og:image" content="${esc(shareImage)}">` : ""}
${siteUrl ? `<link rel="canonical" href="${esc(siteUrl)}/">` : ""}
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>
:root{--navy:#102a43;--blue:#0b5ed7;--orange:#f97316;--bg:#f8fafc;--fg:#0f172a;--muted:#475569;--line:#e2e8f0;--surface:#fff}
[data-theme=dark]{--bg:#0b1a2c;--fg:#f8fafc;--muted:#a7b6c8;--line:rgba(255,255,255,.14);--surface:#10233a;--blue:#6ea8fe}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.wrap{width:100%;max-width:72rem;margin-inline:auto;padding-inline:1.25rem}
.band{background:linear-gradient(135deg,#102a43 0%,#1b3b5a 100%);color:#fff;border-bottom:4px solid var(--orange)}
.top{display:flex;align-items:center;gap:.75rem;padding-block:1.25rem}
.mark{display:grid;place-items:center;width:2.5rem;height:2.5rem;border-radius:.75rem;background:var(--orange);color:#102a43;font-weight:800;font-size:.85rem;letter-spacing:-.02em}
.brand{line-height:1.2;font-weight:700;font-size:.95rem}
.brand span{display:block;font-weight:400;font-size:.8rem;color:rgba(255,255,255,.75)}
.hero{display:grid;gap:2.5rem;padding-block:3rem 3.5rem}
.status{display:inline-flex;align-items:center;gap:.6rem;margin:0 0 1.25rem;font-weight:600;font-size:.95rem;color:#fff}
.dot{position:relative;width:.6rem;height:.6rem;border-radius:50%;background:var(--orange)}
.dot::after{content:"";position:absolute;inset:-.4rem;border-radius:50%;border:2px solid var(--orange);opacity:0;animation:ring 2.4s ease-out infinite}
@keyframes ring{0%{transform:scale(.4);opacity:.9}100%{transform:scale(1.3);opacity:0}}
h1{margin:0;font-size:clamp(2.25rem,7vw,4.25rem);line-height:1.04;letter-spacing:-.035em;font-weight:800;text-wrap:balance}
.lead{margin:1.25rem 0 0;max-width:34rem;font-size:1.125rem;color:rgba(255,255,255,.82)}
.facts{margin:0;align-self:end;border:1px solid rgba(255,255,255,.2);border-radius:1rem;background:rgba(255,255,255,.06)}
.facts div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.25rem 1.5rem;padding:.9rem 1.25rem}
.facts div+div{border-top:1px solid rgba(255,255,255,.14)}
.facts dt{color:rgba(255,255,255,.72);font-size:.9rem}
.facts dd{margin:0;font-weight:600}
.help{padding-block:3rem}
.help h2{margin:0;font-size:1.5rem;letter-spacing:-.02em}
.help p{margin:.5rem 0 0;max-width:34rem;color:var(--muted)}
.actions{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.5rem}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:2.75rem;padding:.6rem 1.25rem;border:2px solid var(--blue);border-radius:999px;color:var(--blue);font-weight:600;text-decoration:none;transition:background .2s,color .2s}
.btn:hover{background:var(--blue);color:#fff}
[data-theme=dark] .btn:hover{color:#0b1a2c}
.btn-main{background:var(--orange);border-color:var(--orange);color:#102a43}
.btn-main:hover{background:#ea6a10;border-color:#ea6a10;color:#102a43}
.btn:focus-visible,.foot a:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
.foot{border-top:1px solid var(--line);color:var(--muted);font-size:.875rem}
.foot .wrap{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.5rem 2rem;padding-block:1.5rem}
.foot nav{display:flex;gap:1rem}
.foot a{color:inherit}
@media(min-width:56rem){.hero{grid-template-columns:1.25fr .75fr;align-items:end;padding-block:4.5rem 5rem}}
@media(prefers-reduced-motion:reduce){.dot::after{animation:none}}
</style>
</head>
<body>
<div class="band">
  <header class="wrap top">
    <span class="mark" aria-hidden="true">${esc(cfg.logoMark)}</span>
    <div class="brand">${esc(cfg.businessName)}<span>${esc(cfg.businessSubtitle)}</span></div>
  </header>
  <main class="wrap hero">
    <div>
      <p class="status" role="status"><span class="dot" aria-hidden="true"></span>${esc(base.statusLabel)}</p>
      <h1>${esc(title)}</h1>
      <p class="lead">${esc(message)}</p>
    </div>
    <dl class="facts">${facts.join("")}</dl>
  </main>
</div>
${contact}
<footer class="foot">
  <div class="wrap">
    <span>&copy; ${year} ${esc(cfg.businessName)}. ${esc(cfg.footerNote)}</span>
    ${socials ? `<nav aria-label="Social media">${socials}</nav>` : ""}
  </div>
</footer>
</body>
</html>`;
}
