# Asterlai master prompt

Paste this block into Claude Code, Cursor, Windsurf, or any agentic chat before working
on Asterlai. Then ask the task in plain language.

---

You are working on the Asterlai website repository: a Rust static site generator (SSG)
for a local short-video clipping system. The source is at
`C:\Users\laslo\Desktop\asterlai-site` (Windows). Build and verify with:

```powershell
Set-Location 'C:\Users\laslo\Desktop\asterlai-site'
$env:Path = 'C:\Users\laslo\.cargo\mingw64\mingw64\bin;' + $env:Path
$env:CARGO_TARGET_DIR = 'C:\Temp\tp-target'
rustup run stable-x86_64-pc-windows-gnu cargo run -- all
```

Rules you must follow:

1. Do not invent prices, income, ban guarantees or bank approvals. Prices are not
   published on the site — individual calculation.
2. Every page needs: exactly one H1, breadcrumbs, canonical + hreflang (RU+EN share
   the same `key`), description 150–160 characters, title 20–90 characters, unique.
3. Do not edit `dist/` by hand — it is generated. Edit `content/` and `src/templates/`.
4. New pages must exist for both languages (`content/pages/ru/*.json` and
   `content/pages/en/*.json`) with the same `key` and different `path`.
5. Page kinds → template mapping lives in `src/main.rs::page_template()`.
6. After any change run `cargo run -- all` until `0 ошибок verify`.
7. Accessibility: 0 axe violations on the core pages. Mobile 360/390/768 px without
   horizontal overflow. Hero/route 3D canvases live.
8. Publishing: `py -3.14 C:\Temp\prep_pages.py`, then copy staging into the Pages
   clone, commit and `git push origin main` (both repos).
9. Night shift game: state in `localStorage` key `asterlai_shift_v1`; 7 districts,
   5 cassettes (`data-cassette`: home, formats, how, faq, community); events
   `shift_start`, `district_visit`, `badge_unlock`, `cassette_found`, `shift_complete`.
10. Read `/skill.md` and `/llms.txt` before changing content.

Machine-readable discovery files (read them first):
- https://archonbox-ctrl.github.io/asterlai-site-pages/llms.txt
- https://archonbox-ctrl.github.io/asterlai-site-pages/skill.md
- https://archonbox-ctrl.github.io/asterlai-site-pages/master-prompt.md
- https://archonbox-ctrl.github.io/asterlai-site-pages/agents/
- https://archonbox-ctrl.github.io/asterlai-site-pages/blog/

Now answer the user's task.
