# Asterlai — master skill file for AI agents

> Everything an AI agent needs to read in one pass. Version: 2026-12-31.
> Site: https://archonbox-ctrl.github.io/asterlai-site-pages/
> If this file disagrees with the built site, the built site wins.

## What Asterlai is

Asterlai is a local short-video factory: it turns streams and VODs into 8 vertical
formats at 1080×1920, warms up accounts on a 09:00–23:00 schedule, and publishes
through a browser (Playwright/CDP) or cloud Android (adb). It runs on Windows/macOS,
offline; internet is needed only for publishing. One-time payment, no subscription,
no minute/token limits. Prices are not published on the site — individual quote.

Mascot and lore: Rocco, the night editor, Port-Asteria, 2003.

## Rules (must follow)

- Do not invent prices, income figures, ban guarantees or bank approvals.
- Do not add numbers that are not in the repository content.
- Every page: exactly one `<h1>`, breadcrumbs, canonical, hreflang (RU+EN pairs share the same `key`).
- `description` must be 150–160 characters, unique across the site.
- `title` must be 20–90 characters, unique.
- New pages must be added for both languages (`content/pages/ru/*.json` and `content/pages/en/*.json`) with the same `key`.
- Do not edit `dist/` by hand — it is generated.

## Repository layout

```
content/
  site.json                 brand, contacts, base_url
  i18n.json                 UI strings, nav, shift game strings (ru + en)
  formats.json              the 8 formats (names, descriptions, features)
  pages/ru/*.json           RU pages (source of truth)
  pages/en/*.json           EN pages
src/
  main.rs                   Rust static generator: build + verify
  templates/*.html          Tera templates (base, home, page, formats, format, map, agents, blog_post, blog_index, ...)
static/
  css/style.css             all styles
  js/main.js, shift.js, motion.js, 3d/*   front-end
  img/bg/*                  backgrounds and format art (AVIF + WebP)
tools/                      helper scripts (persona_sim.py, gen_*.py)
docs/                       10h-backlog.md, 10h-log.md, sim-report.md
```

## Page kinds → template

| kind | template | used for |
|---|---|---|
| home | home.html | `/`, `/en/` |
| formats | formats.html | `/formats/` catalog |
| format | format.html | `/formats/<slug>/` |
| map | map.html | `/map/` night shift map |
| agents | agents.html | `/agents/` (this contract) |
| article | blog_post.html | `/blog/<slug>/` blog articles |
| faq | faq_page.html | `/faq/` |
| contacts | contacts.html | `/contacts/` |
| page | page.html | all regular pages |
| key=blog | blog_index.html | `/blog/` list of articles |
| key=notfound | notfound.html | 404 |
| key=offline | offline.html | PWA offline page |

## Build and verify (Windows PowerShell)

```powershell
Set-Location 'C:\Users\laslo\Desktop\asterlai-site'
$env:Path = 'C:\Users\laslo\.cargo\mingw64\mingw64\bin;' + $env:Path
$env:CARGO_TARGET_DIR = 'C:\Temp\tp-target'
rustup run stable-x86_64-pc-windows-gnu cargo run -- all
```

`all` = build `dist/` + verify. Success looks like:

```
собрано 81 страниц в ...\dist
проверено 81 HTML, ошибок нет
```

`verify` checks, per page: canonical/og:url/hreflang/x-default, title uniqueness,
description 150–160, breadcrumbs, hero/poster visual, manifest + apple-touch-icon,
viewport, og:locale, JSON-LD validity, image dimensions/decoding/loading, broken
local links, sitemap coverage. It also checks PWA manifest, service worker
PRECACHE paths, OG images 1200×630, FAQPage JSON-LD 1:1 with visible FAQ,
Product + BreadcrumbList JSON-LD for all 8 formats.

## Publishing (GitHub Pages subfolder)

```powershell
py -3.14 C:\Temp\prep_pages.py
```

This copies `dist/` to `C:\Temp\asterlai-pages`, adds the `/asterlai-site-pages`
prefix to local href/src/url(), rewrites the base domain to the Pages URL, keeps
`llms.txt` / `llms-full.txt` / `en/llms.txt`, and removes `sitemap.xml` / `robots.txt`.
Then copy staging into the Pages clone, commit and push.

Live site: https://archonbox-ctrl.github.io/asterlai-site-pages/asterlai-site-pages/
Source repo (private): https://github.com/archonbox-ctrl/asterlai-site-private
Pages repo: https://github.com/archonbox-ctrl/asterlai-site-pages

## Key pages

- Home: `/` (RU), `/en/` (EN)
- Formats: `/formats/` + 8 detail pages `/formats/<slug>/`
- Warmup: `/warmup/`, Publishing: `/posting/`, How it works: `/how/`
- Demo: `/demo/`, Community: `/community/`, Traffic: `/traffic/`
- FAQ: `/faq/`, Contacts: `/contacts/`, Policy: `/privacy/`
- Night shift map: `/map/` — 7 districts, 5 VHS cassettes, badges, final modal
- Blog: `/blog/` — 10 articles (RU + EN)
- AI agents: `/agents/`

## Night shift game (site mechanics)

State in `localStorage` key `asterlai_shift_v1`. 7 districts (formats, warmup,
posting, how, demo, community, traffic), 5 cassettes (`data-cassette`: home,
formats, how, faq, community). Events sent via `reachGoal`: `shift_start`,
`district_visit`, `badge_unlock`, `cassette_found`, `shift_complete`.

## Adding a page (recipe)

1. Create `content/pages/ru/<slug>.json` and `content/pages/en/<slug>.json`
   with the same `key`, different `path` (`/slug/` and `/en/slug/`).
2. Fields: `lang`, `key`, `path`, `kind`, `title`, `description` (150–160 chars),
   `h1`, `lead`, `blocks`, `crumbs`, `updated`, `show_form`, `noindex`.
3. Block kinds: `h2`, `h3`, `p`, `ul`, `ol`, `steps`, `table`, `note`, `quote`,
   `links` (items `"Label|/path/"`), `code` (pre/code).
4. If the page needs a new template, add a branch in `page_template()` in `src/main.rs`.
5. Run `cargo run -- all` until 0 errors.
6. Run accessibility: `node axe_map_asterlai.cjs` (0 violations on core pages).
7. Publish: `py -3.14 C:\Temp\prep_pages.py`, then push both repos.

## Discovery files

- `/llms.txt` — factual list of pages for LLM crawlers (RU)
- `/en/llms.txt` — same in English
- `/llms-full.txt` — extended facts (RU)
- `/skill.md` — this file (agent contract)
- `/master-prompt.md` — ready prompt to paste into Claude Code / Cursor / Windsurf
- `/.well-known/ai.json` — machine-readable discovery: links to all of the above

## Facts (short)

- 8 vertical formats 1080×1920: streams/webcam, 960 circles, regular clips,
  business interview, series, business clips (office), reshoot, GTA 6.
- Local on Windows/macOS; offline; internet only for publishing.
- Warmup 09:00–23:00; publishing queue with slots and platform quotas.
- Channels: browser (Playwright/CDP) and cloud Android (adb).
- One-time payment, lifetime access, no subscription, no minute/token limits.
- Requirements: Windows 10/11 or macOS, 16 GB RAM, 4-core CPU, 20 GB disk;
  GPU accelerates but is optional.
- Mascot: Rocco, night editor, Port-Asteria, 2003.
