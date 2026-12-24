#!/usr/bin/env node
/* Render every page of a preview in a headless browser (Chrome or Edge) and report pages that fail.
 *
 *   node tools/check-preview.js                  checks my-kit/preview (or the demo if my-kit does not exist)
 *   node tools/check-preview.js preview-template
 *
 * It first bundles the preview (tools/bundle-preview.js), then loads each page in KIT.pages and looks for
 * render errors, "NaN", "undefined" and unknown metrics in what the page shows. Needs Chrome or Edge installed;
 * if neither is found it says so and exits without failing (open the preview by hand instead). */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
let target = process.argv[2];
if (!target) target = fs.existsSync(path.join(ROOT, 'my-kit', 'preview')) ? 'my-kit/preview' : 'preview-template';
const PREVIEW = path.resolve(ROOT, target);
const OUTROOT = path.basename(PREVIEW) === 'preview' ? path.dirname(PREVIEW) : PREVIEW;

execFileSync(process.execPath, [path.join(__dirname, 'bundle-preview.js'), target], { stdio: 'inherit' });
const file = path.join(OUTROOT, 'preview-standalone.html');

const candidates = process.platform === 'win32'
  ? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe']
  : process.platform === 'darwin'
    ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
    : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
const browser = candidates.find((p) => fs.existsSync(p));
if (!browser) { console.log('\nNo Chrome or Edge found: open the preview in a browser and click through every page by hand.'); process.exit(0); }

require(path.join(PREVIEW, 'js/engine/core.js'));
require(path.join(PREVIEW, 'js/kit/kit.js'));
const pages = globalThis.KIT.pages;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-preview-'));
const url = 'file:///' + file.replace(/\\/g, '/');
const bad = /failed to render|could not load|Unknown page type|Unknown chart|unknown metric|Missing section|Model not found|NaN|undefined|\[object Object\]/g;

console.log(`\nChecking ${pages.length} pages with ${path.basename(browser)}\n`);
let fails = 0;
for (const p of pages) {
  let dom = '';
  try {
    dom = execFileSync(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', `--user-data-dir=${profile}`, '--virtual-time-budget=8000', '--dump-dom', `${url}#/${p.id}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  } catch (err) { dom = err.stdout || ''; }
  const shown = dom.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  const title = (/<h1>([^<]*)<\/h1>/.exec(shown) || [])[1];
  const hits = [...new Set(shown.match(bad) || [])];
  const ok = !!title && !hits.length;
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${p.id.padEnd(16)} ${title || '(page did not render)'}${hits.length ? '  found: ' + hits.join(', ') : ''}`);
}
try { fs.rmSync(profile, { recursive: true, force: true }); } catch (_) {}
console.log(`\n${fails ? fails + ' page(s) FAILED.' : 'All pages render.'} Interactive parts (Run pipeline, quiz, filters) still need one click-through by a person.`);
process.exit(fails ? 1 : 0);
