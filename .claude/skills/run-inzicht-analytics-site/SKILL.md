---
name: run-inzicht-analytics-site
description: Build, run and drive the Inzicht Analytics portfolio site. Use when asked to start or serve the site, take a screenshot of the page, click through the booking form or the "Ask about my background" chat, check a text or style change in the browser, or rebuild the Tailwind CSS.
---

A static site served by GitHub Pages: `index.html`, the compiled `assets/site.css` and images. There is no dev
server and no test suite. Drive it with `.claude/skills/run-inzicht-analytics-site/driver.cjs`, which serves the
files as Pages does and opens them in a headless Chromium; commands go in on stdin, one per line.

All paths are relative to the repository root. Run every command from there.

## Setup and build

Only needed after adding or changing Tailwind classes in `index.html`, or tokens in `tailwind.config.js`.
A text-only change needs neither.

```bash
npm install --no-audit --no-fund
npm run build
git status --short assets/site.css
```

`assets/site.css` is committed and Pages does not build, so a class that is not in it has no effect on the live
site. On an unchanged checkout the build leaves `assets/site.css` identical (no output from `git status`).

## Run (agent path)

```bash
node .claude/skills/run-inzicht-analytics-site/driver.cjs <<'EOF'
nav /
ss home
size phone
nav /#proof
ss proof-phone view
errors
EOF
```

The booking form (an empty submit shows the error, a full one the confirmation) and the scripted chat.

**The form is live, also from localhost.** A full submit posts to the real enquiry workflow, which stores the enquiry,
emails Belinda and drafts a reply. Always replace `fetch` first, as the `eval` on the second line does. A `nav` or
`size` loads the page afresh and drops the stub, so repeat that line after either one.

```bash
node .claude/skills/run-inzicht-analytics-site/driver.cjs <<'EOF'
nav /
eval window.fetch = () => Promise.resolve(new Response('', { status: 200 })); 'fetch stubbed'
click [data-open-booking="pilot-build"]
wait-for #booking-modal
click #booking-form button[type="submit"]
text #booking-error
fill #booking-name | Alex Rivera
fill #booking-email | alex@company.com
fill #booking-details | Weekly grower logs currently tracked in sheets
ss booking-filled view
click #booking-form button[type="submit"]
wait-for #booking-sent
text #booking-sent
press Escape
fill #chat-input | What is your IAM experience?
press Enter
eval new Promise(r => setTimeout(() => r(document.querySelector('#chat-log > div:last-child').textContent.slice(0, 80)), 600))
ss chat view
errors
EOF
```

Screenshots land in `screenshots/<name>.png` (in `.gitignore`). **Open each one with the Read tool and look at it.**
The driver exits 1 if any command printed `FAILED`.

| command | what it does |
|---|---|
| `nav <path>` | open `/` or `/#proof`, wait for the network to settle |
| `wait-for` / `click <selector>` | Playwright selectors: `text=…`, `role=button[name="…"]`, css |
| `fill <selector> \| <text>`, `select <selector> \| <value>` | fields; space, bar, space between the two |
| `press <key>` | `Enter`, `Escape`, `Tab` |
| `ss [name] [view]` | screenshot: the full page, or with `view` only the window |
| `text [selector]`, `eval <js>` | read the page |
| `errors` | script errors, console errors, files that failed to load; expect `no errors` |
| `size laptop\|phone` | a fresh 1440×900 window (default) or a Pixel 7 |
| `help`, `quit` | the list; close |

Flags: `--port 4180` (default), `--shots <dir>`.

## Run (human path)

Open `index.html` in a browser, or `npm run watch` while editing classes.

## Gotchas

- **The booking form sends real enquiries** to `ENQUIRY_URL` in `index.html` (an n8n webhook). Stub `fetch` before any
  full submit (see above). With the stub, the proof is the text in `#booking-sent`.
- **To see the failed-send path**, stub with `{ status: 500 }`: the page shows `#booking-fallback` and opens a
  `mailto:` link to `CONTACT_EMAIL`, which headless Chromium ignores. The page gives up on a send after 10 seconds.
- **The booking error stays on screen after the fields are filled**, until the next submit (see
  `booking-filled.png`). That is the page's behaviour, not a driver fault.
- **The chat is scripted** (`FACTS` and `PATTERNS` in `index.html`) and answers after a 220 ms timer: read the log
  with a short wait, as the `eval` above does, or the answer is not there yet.
- **Sticky header in screenshots**: `ss <name> view` shows the window as a visitor sees it; the full page is one tall image.
- **Section ids for `nav /#…`**: `how-it-works`, `proof`, `sprint`, `engagements`, `about`.
- **The project has no Playwright of its own.** The driver uses the machine's (`NODE_PATH`) and falls back to
  `/opt/pw-browsers/chromium` (`CHROMIUM_PATH` overrides it). Do not add Playwright to `package.json` for this.
- **Do not write a heredoc inside a heredoc** when scripting the driver from a larger shell command: both end at the
  first `EOF`, and the driver then waits on the terminal for input.
