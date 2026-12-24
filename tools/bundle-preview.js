#!/usr/bin/env node
/* Bundle a preview folder into ONE self-contained HTML file (CSS and JavaScript inlined).
 * Use it to publish the preview as a Claude artifact, email it, or open it with no other files.
 *
 *   node tools/bundle-preview.js                  bundles my-kit/preview (or the demo if my-kit does not exist)
 *   node tools/bundle-preview.js preview-template
 *
 * Writes <kit folder>/preview-standalone.html. The data is still generated in the browser from the seed,
 * so the file is small and shows exactly the same numbers as the folder version. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let target = process.argv[2];
if (!target) target = fs.existsSync(path.join(ROOT, 'my-kit', 'preview')) ? 'my-kit/preview' : 'preview-template';
const PREVIEW = path.resolve(ROOT, target);
const OUTROOT = path.basename(PREVIEW) === 'preview' ? path.dirname(PREVIEW) : PREVIEW;
const index = path.join(PREVIEW, 'index.html');
if (!fs.existsSync(index)) { console.error(`No index.html in ${target}`); process.exit(1); }

let html = fs.readFileSync(index, 'utf8');
let n = 0;
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, href) => { n++; return `<style>\n${fs.readFileSync(path.join(PREVIEW, href), 'utf8')}\n</style>`; });
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => { n++; const js = fs.readFileSync(path.join(PREVIEW, src), 'utf8').replace(/<\/script/gi, '<\\/script'); return `<script>\n/* ${src} */\n${js}\n</script>`; });

// Title from the kit, so the artifact and browser tab are named properly.
require(path.join(PREVIEW, 'js/engine/core.js'));
require(path.join(PREVIEW, 'js/kit/kit.js'));
const M = globalThis.KIT.meta;
html = html.replace(/<title>[^<]*<\/title>/, `<title>${M.product} · ${M.company} (preview)</title>`);

const out = path.join(OUTROOT, 'preview-standalone.html');
fs.writeFileSync(out, html, 'utf8');
console.log(`Inlined ${n} files into ${path.relative(ROOT, out)} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB).`);
console.log('Open it in any browser, or publish it as a Claude artifact (ask the assistant; it will confirm before publishing).');
