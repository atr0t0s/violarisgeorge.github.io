#!/usr/bin/env node
// Loads pages in headless Chrome at phone width and fails on horizontal overflow.
// Optional: SHOTS=/abs/dir saves screenshots at 1400px and 390px, with and without reduced motion.
// Usage: node scripts/check-layout.mjs [siteDir=_site]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = process.argv[2] || join(ROOT, '_site');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const PAGES = ['/', '/now/', '/projects/', '/blog/', '/lab/', '/lab/agent-memory/', '/cv/', '/ask/', '/about/', '/resources/', '/uses/', '/notes/', '/news/', '/newsletter/'];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf' };

// Headless Chrome will not shrink its window below ~500px, so phone widths are
// rendered inside an iframe of exactly that width on a harness page.
function frame(u, w, h) {
  return `<!doctype html><html><head><style>html,body{margin:0;background:#000}iframe{border:0;display:block}</style></head>
<body><iframe id="f" src="${u}" width="${w}" height="${h}"></iframe><script>
document.getElementById('f').addEventListener('load', function () {
  var f = this;
  setTimeout(function () {
    var d = f.contentDocument.documentElement;
    document.documentElement.setAttribute('data-overflow', String(d.scrollWidth - f.contentWindow.innerWidth));
  }, 800);
});
</script></body></html>`;
}

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__frame') {
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end(frame(url.searchParams.get('u'), +url.searchParams.get('w') || 390, +url.searchParams.get('h') || 1200));
  }
  let p = decodeURIComponent(url.pathname);
  let f = join(SITE, p);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const chrome = (args) => run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=3000', ...args], { maxBuffer: 64 * 1024 * 1024 });

let failed = 0;
for (const p of PAGES) {
  const { stdout } = await chrome(['--window-size=800,1200', '--dump-dom', `${base}/__frame?w=390&h=1200&u=${encodeURIComponent(p)}`]);
  const m = stdout.match(/data-overflow="(-?\d+)"/);
  const over = m ? +m[1] : NaN;
  if (!(over <= 0)) { failed++; console.log(`FAIL ${p}: overflow ${m ? over + 'px' : 'not measured'}`); }
  else console.log(`PASS ${p}`);
}

if (process.env.SHOTS) {
  mkdirSync(process.env.SHOTS, { recursive: true });
  for (const p of PAGES) {
    const name = p.replace(/\//g, '_').replace(/^_|_$/g, '') || 'home';
    for (const [w, h] of [[1400, 1800], [390, 2400]]) for (const rm of [false, true]) {
      const out = join(process.env.SHOTS, `${name}-${w}${rm ? '-rm' : ''}.png`);
      const target = w < 500 ? `${base}/__frame?w=${w}&h=${h}&u=${encodeURIComponent(p)}` : `${base}${p}`;
      await chrome([`--window-size=${Math.max(w, 500)},${h}`, ...(rm ? ['--force-prefers-reduced-motion'] : []), `--screenshot=${out}`, target]);
    }
  }
  console.log(`screenshots in ${process.env.SHOTS}`);
}
server.close();
process.exit(failed ? 1 : 0);
