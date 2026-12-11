# Synteric Robotics — Marketing Site

Static marketing site for Synteric Robotics. No build step, no bundler, no CI.

**Live:** https://syntericrobotics.com/ (the old `robleuscaesar.github.io/syntericrobotics-site/` URL now 301s here)

## Deploy

GitHub Pages serves this repo's `main` branch from the root directory.

```bash
git add -A
git commit -m "Describe the change"
git push origin main
```

Pages rebuilds automatically on push — live in roughly one minute. Hard-refresh
(`Ctrl+Shift+R`) if you still see the old page; the CDN caches aggressively.

Check deploy status:

```bash
gh api repos/RobleusCaesar/syntericrobotics-site/pages/builds/latest --jq '.status, .error.message'
```

## Layout

```
index.html                     Landing page          -> /
request-access/index.html      Pilot request form    -> /request-access/
pilot-program/                 Pilot explainer       -> /pilot-program/
crawl-space-inspection-robot/  Crawl-space landing   -> /crawl-space-inspection-robot/
attic-inspection-robot/        Attic landing         -> /attic-inspection-robot/
termite-inspection-robot/      Termite landing       -> /termite-inspection-robot/
home-inspector-robot/          Home-inspector landing-> /home-inspector-robot/
water-damage-mold-crawl-space-inspection/
                               Water/mold landing    -> /water-damage-mold-crawl-space-inspection/
robots.txt                     Crawler rules         -> /robots.txt
sitemap.xml                    Public page list      -> /sitemap.xml
llms.txt                       Agent discovery brief -> /llms.txt
.well-known/mcp.json           MCP manifest          -> /.well-known/mcp.json
agents/index.html              Agent contact         -> /agents/
careers/index.html             Open roles            -> /careers/
careers/<slug>/index.html      One page per posting  -> /careers/<slug>/
attribution.js                 First-touch lead source (every page)
pilot-form.js                  Pilot forms -> FormSubmit AJAX
apply-form.js                  Career form checks (multipart POST)
site.css                       Static-page styles
support.js                     Claude Design runtime (generated — do not edit)
_ds/
  react.production.min.js      Self-hosted React 18.3.1 UMD
  react-dom.production.min.js  Self-hosted ReactDOM 18.3.1 UMD
  industry-411e43cb.../        Exported design system (styles.css, bundle, manifest)
img/                           7 WebP page images + og-card.jpg (social preview)
favicon.svg, favicon-32.png    Site mark
.nojekyll                      Serve files verbatim (see below)
```

Agent discovery paths: `/llms.txt`, `/.well-known/mcp.json`, and `/agents/`.

## How the pages work

The homepage, careers pages, and `/agents/` still use the Claude Design runtime: `support.js`
reads the `<x-dc>` template and renders it with React. The vertical landing pages and
`/request-access/` are ordinary static HTML plus `site.css`. They do not load the runtime.

Consequences worth knowing:

- **Visible copy is real HTML.** There are no `{{ }}` placeholders in the files. A crawler
  that does not run JavaScript still gets the headings, body, specs, FAQs, and forms.
  Page CSS lives in `<head>` (not only inside the old `<helmet>` block), and `x-dc` is
  `display: block` until `support.js` hides and replaces it. `<title>`, the meta description,
  canonical, Open Graph, Twitter, and JSON-LD all live in the real `<head>`.
- **Homepage motion is progressive.** Scroll state and the telemetry line are updated from
  `componentDidMount` against elements that already have real text. Reduced motion leaves
  the static readout in place.
- **`loading="lazy"` does not work here.** The runtime applies `loading` after `src`,
  which leaves images permanently deferred — they never load, even scrolled into view.
  Verified in-browser. Don't re-add it. WebP conversion already cut images ~92%, so
  eager loading is cheap.
- **React is self-hosted** from `_ds/`, not a CDN, so the site has no third-party runtime
  dependency. `support.js`'s `loadReactUmd()` short-circuits when `window.React` and
  `window.ReactDOM` already exist, so the two `<script>` tags in `<head>` are all that's
  needed — the generated runtime is untouched. The `integrity=` hashes on those tags are
  the ones `support.js` itself ships for these exact builds.
- Google Fonts (Archivo, IBM Plex Mono) is the one remaining third-party request.

## Conventions

- **Relative asset paths only.** `./img/x.webp` from the root page, `../img/x.webp` from
  `/request-access/`. Never root-absolute `/img/x.webp`. The site lives at the subpath
  `/syntericrobotics-site/` and now lives at the domain root — root-absolute
  paths work at exactly one of those and silently 404 at the other.
  - The **only** intentional absolute URLs are `og:url` and `og:image`, because OG
    crawlers do not reliably resolve relative URLs. Both are flagged in-file and must be
    updated whenever the canonical domain changes.
- **The homepage header is tight.** Section anchors (`href="#…"`) hide below 680px. Below
  600px spacing tightens so PILOTS, CAREERS, and REQUEST ACCESS share one line with the
  wordmark; narrower screens wrap the nav instead of clipping it. Re-measure if you add
  a nav item or lengthen a label. The vertical pages are linked from PILOTS, the
  homepage inspection grid, and the footer on every page.
- **No build step.** Files are committed exactly as served.
- **`.nojekyll` stays at root.** Without it Jekyll ignores any path starting with an
  underscore — which would silently delete the entire `_ds/` directory, including React.

## Form backend

`/request-access/` and every vertical landing page post to **FormSubmit.co** (no account required):

- `POST https://formsubmit.co/ajax/<recipient>` with `Content-Type: application/json`
  and `Accept: application/json`. The recipient is `rob@syntericrobotics.com`, set as the
  form `action` and again in `pilot-form.js`. Without JavaScript the form still POSTs
  natively to that action.
- Required fields are name, email, and company. Role, locations, spaces, markets, and
  "How did you hear about us?" stay on the form and are optional.
- **Markets are checkboxes** named `markets`. `pilot-form.js` joins the checked values
  into one `markets` string on the JSON payload. If you touch the form, keep that or
  market data is lost on the AJAX path.
- Hidden attribution fields (`initial_referrer`, `landing_page`, `submission_page`,
  `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `first_visit_at`)
  are filled on submit from `attribution.js`. First touch is stored in `localStorage`
  (`synteric_attr_v1`) and copied into `sessionStorage` on the first pageview of a
  session. It is not overwritten later. `submission_page` is the URL at submit time.
- Also sent: `_subject: "Synteric pilot request"`, a `page` label, and an empty `_honey`
  honeypot. No `_captcha` and no `_next`.
- Success is FormSubmit's JSON `success: "true"` (a *string*, not a boolean). Anything
  else shows the error state and leaves the form up for retry.
- Double-submit is guarded by a `data-sending` flag.

### Careers

`/careers/` lists roles as ordinary links in `careers/index.html`. To add a role: add
the link there and create `careers/<slug>/index.html` by copying an existing posting.
Each posting's apply form goes to the same recipient (`rob@syntericrobotics.com`) with
its own `_subject`, a `role` field, and an empty `_honey` honeypot (FormSubmit discards
submissions where it's filled). There is no `_captcha` or `_next` field. CAREERS is in
the homepage header (after PILOTS) and in every footer. Job pages link back to the list.

Career applications attach a resume, so they do **not** use the JSON AJAX call
above. FormSubmit's documented file upload is a normal form POST:
`method="POST"`, `action="https://formsubmit.co/<recipient>"`,
`enctype="multipart/form-data"`, file input `name="attachment"`. The documented
limit is 10 MB combined per submission; files are emailed and not stored. The
AJAX endpoint only documents a JSON body, which cannot carry the file — don't
switch these forms back to `fetch` + `JSON.stringify`. A valid form is allowed
to submit natively. Client checks: `required` on name, email, resume, and the
`notes` textarea (the CTO and Head of Robotics postings also require the robot link), plus `setCustomValidity` for a blank note, a non-PDF/Word
file, and files over 10 MB. `/request-access/` stays on the AJAX endpoint; it
does not take a file.

### Activation status

FormSubmit consumes the **first** submission to a new address to send a confirmation
email; that first one is never delivered. Sequence:

1. Submit once live → confirmation email arrives.
2. Click the activation link in that email.
3. Submit again → this one actually lands.

**Recipient alias — outstanding.** After activation FormSubmit issues a random alias for
the address. Swap the raw email in `pilot-form.js`, `apply-form.js`, and every form
`action` for that alias and push, so the address isn't sitting in public page source
for scrapers. Until that swap the plain address is visible in the deployed HTML.

## Roadmap

### Phase 1 — Pipeline (done)

Repo → GitHub → Pages, verified live.

### Phase 2 — Real site (done)

Claude Design export integrated. Images converted PNG → WebP at native resolution
(26.42 MB → 1.18 MB, 37–39.5 dB PSNR, visually lossless). `uploads/` dropped — all six
files were byte-identical duplicates of `img/` and unreferenced. `image-slot.js` dropped —
64 KB of canvas-editor scaffolding with no `<image-slot>` element on either page. Header
nav gained a `max-width: 599px` rule because the four-item nav overflowed a 375px viewport
and clipped the REQUEST ACCESS CTA to zero visible pixels.

### Phase 3 — Custom domain (done)

Cut over to `syntericrobotics.com` — `CNAME` added in `74da45f`, DNS configured, HTTPS
enforced, domain state verified. `www` and the old `robleuscaesar.github.io/...` URL both
redirect to the apex. The absolute `og:url` / `og:image` tags were repointed to the new
domain afterwards.

The relative-path convention did its job: the move from the `/syntericrobotics-site/`
subpath to the domain root needed **zero** path edits.

## Maintenance

**The files in this repo are the source of truth.** They began as a Claude Design export
(`Synteric Landing.dc.html` / `Synteric Request Access.dc.html` in Rob's Downloads) that was
transformed once on import — paths rewritten, pages split, form wired, nav breakpoint added.
That transform was a one-shot. Edit the files here directly; do not regenerate from the
export, or every change since import is lost.

### Outstanding

- **FormSubmit activation for `rob@syntericrobotics.com`.** Pilot forms and career
  applications post to this address. FormSubmit treats a new address as unconfirmed: the
  first submission only triggers a confirmation email. Click the link, then resubmit.
- **FormSubmit recipient alias.** The forms still post to the plain address rather than the
  random alias FormSubmit issues after activation, so the address is readable in deployed
  page source. Swap it in `pilot-form.js`, `apply-form.js`, and the form `action`s, then push.
