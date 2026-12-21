#!/usr/bin/env node
// Serves this static site as GitHub Pages does (the files as they are) and drives it in a headless Chromium.
// One command per line on stdin; `help` lists them. Run it from the repository root.
//
//   node .claude/skills/run-inzicht-analytics-site/driver.cjs <<'EOF'
//   nav /
//   ss home
//   errors
//   EOF
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

// Lines are queued from the first moment, so a piped script is not lost while the browser starts
const queue = [];
let wake = () => {};
let ended = false;
const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (l) => { queue.push(l); wake(); });
rl.on('close', () => { ended = true; wake(); });
async function nextLine() {
  while (!queue.length && !ended) await new Promise((r) => { wake = r; });
  return queue.length ? queue.shift() : null;
}

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const ROOT = process.cwd();
const PORT = Number(arg('port', 4180));
const SHOTS = path.resolve(arg('shots', 'screenshots'));   // in .gitignore

if (!fs.existsSync(path.join(ROOT, 'index.html'))) { console.error('Run from the repository root (index.html not found here).'); process.exit(2); }

// The project has no Playwright of its own: use the machine's (Claude's cloud containers put one on NODE_PATH)
let chromium, devices;
try { ({ chromium, devices } = require('playwright')); }
catch { console.error('Playwright is not installed on this machine. Install it outside the repository: npm install -g playwright && npx playwright install chromium, then set NODE_PATH to $(npm root -g).'); process.exit(2); }

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(ROOT, rel);
  // Only the site's own files: nothing outside the repository, and not node_modules or dot-folders
  if (!file.startsWith(ROOT + path.sep) || /(^|\/)(node_modules|\.[^/]+)(\/|$)/.test(rel) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found'); return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});

const SIZES = {
  laptop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { ...devices['Pixel 7'] }
};

const HELP = `
nav <path>                 open a path, e.g. /  or  /#proof  (waits for the network to settle)
wait-for <selector>        wait until visible (Playwright selector: text=…, role=button[name="…"], css such as #booking-modal)
click <selector>           click it
fill <selector> | <text>   type into a field
select <selector> | <value>  choose an option of a <select> by its value
press <key>                Enter, Tab, Escape …
ss [name] [view]           screenshot → ${SHOTS}/<name>.png: the full page, or with "view" only what the screen shows
text [selector]            print the visible text of the page, or of one element
eval <js>                  run an expression in the page and print the result
errors                     script errors, console errors and files that failed to load (expect none)
size laptop|phone          a fresh 1440×900 window, or a Pixel 7
help                       this list
quit                       close the browser and the server
`;

(async () => {
  await new Promise((ok, bad) => server.once('error', bad).listen(PORT, 'localhost', ok));
  const BASE = `http://localhost:${PORT}`;
  let browser;
  try { browser = await chromium.launch(); }
  catch (e) {
    const exe = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
    if (!fs.existsSync(exe)) throw e;
    browser = await chromium.launch({ executablePath: exe, args: ['--headless', '--no-sandbox'] });
  }

  let context, page, size = 'laptop';
  const problems = [];
  async function fresh() {
    await context?.close();
    context = await browser.newContext({ ...SIZES[size], baseURL: BASE, locale: 'en-ZA' });
    page = await context.newPage();
    problems.length = 0;
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
    page.on('requestfailed', (r) => problems.push(`failed: ${r.url()} (${r.failure()?.errorText})`));
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()}: ${r.url()}`); });
  }
  const loc = (sel) => page.locator(sel).first();
  const two = (rest, what) => {
    const cut = rest.indexOf(' | ');
    if (cut < 0) throw new Error(`${what} <selector> | <value>`);
    return [rest.slice(0, cut), rest.slice(cut + 3)];
  };

  async function run(line) {
    const [cmd, ...words] = line.trim().split(/\s+/);
    const rest = line.trim().slice(cmd.length).trim();
    switch (cmd) {
      case 'nav': await page.goto(rest || '/'); await page.waitForLoadState('networkidle').catch(() => undefined); return page.url();
      case 'wait-for': await loc(rest).waitFor({ state: 'visible', timeout: 10_000 }); return 'visible';
      case 'click': await loc(rest).click({ timeout: 10_000 }); return 'clicked';
      case 'fill': { const [sel, text] = two(rest, 'fill'); await loc(sel).fill(text, { timeout: 10_000 }); return 'filled'; }
      case 'select': { const [sel, value] = two(rest, 'select'); await loc(sel).selectOption(value, { timeout: 10_000 }); return 'selected'; }
      case 'press': await page.keyboard.press(rest); return 'pressed';
      case 'ss': {
        fs.mkdirSync(SHOTS, { recursive: true });
        const file = path.join(SHOTS, `${words[0] ?? `shot-${Date.now()}`}.png`);
        await page.waitForTimeout(300);
        await page.screenshot({ path: file, fullPage: words[1] !== 'view' });
        return file;
      }
      case 'text': return (await (rest ? loc(rest) : page.locator('body')).innerText()).replace(/\n{2,}/g, '\n');
      case 'eval': return JSON.stringify(await page.evaluate(rest), null, 2);
      case 'errors': return problems.length ? problems.join('\n') : 'no errors';
      case 'size': if (!SIZES[rest]) throw new Error('size laptop|phone'); size = rest; await fresh(); return `fresh ${size}`;
      case 'help': return HELP;
      default: throw new Error(`unknown command "${cmd}" (try: help)`);
    }
  }

  await fresh();
  console.log(`ready ${BASE} (screenshots → ${SHOTS})`);
  let failed = 0;
  for (let line = await nextLine(); line !== null; line = await nextLine()) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (line.trim() === 'quit') break;
    try { console.log(`> ${line.trim()}\n${await run(line)}`); }
    catch (e) { failed++; console.log(`> ${line.trim()}\nFAILED: ${String(e.message ?? e).split('\n')[0]}`); }
  }
  await browser.close();
  server.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
