// Runs the vendor onboarding checker locally and lets your own Claude Code read uploaded documents and do the AI risk review.
// Needs Node 18+ and Claude Code installed and signed in (the `claude` command).
// Start: node server.js   then open http://localhost:3000
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.woff2':'font/woff2', '.gz':'application/gzip', '.wasm':'application/wasm', '.json':'application/json', '.png':'image/png' };
const EXT = { pan:1, gst:1, chq:1, inc:1 };

function hasClaude() {
  return new Promise(res => execFile('claude', ['--version'], { timeout: 10000 }, err => res(!err)));
}

function readBody(req) {
  return new Promise((res, rej) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 15e6) { rej(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => res(Buffer.concat(chunks).toString('utf8')));
    req.on('error', rej);
  });
}

function askClaude(dir, file, prompt) {
  return new Promise((res, rej) => {
    const args = ['-p', `Read the file ./${file} with the Read tool. ${prompt}`, '--output-format', 'json', '--allowedTools', 'Read'];
    const child = execFile('claude', args, { cwd: dir, timeout: 120000, maxBuffer: 10e6 }, (err, stdout) => {
      if (err) return rej(err);
      try {
        const outer = JSON.parse(stdout);
        const text = String(outer.result || '');
        const m = text.match(/\{[\s\S]*\}/);
        if (!m) return rej(new Error('no JSON in reply'));
        res(JSON.parse(m[0]));
      } catch (e) { rej(e); }
    });
    child.stdin.end();
  });
}

let claudeReady = null;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/health') {
    if (claudeReady === null) claudeReady = await hasClaude();
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, reader: claudeReady ? 'claude-code' : 'none' }));
  }
  if (url.pathname === '/api/ask' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req));
      if (typeof body.prompt !== 'string') throw new Error('bad request');
      const out = await new Promise((ok, fail) => execFile('claude', ['-p', body.prompt.slice(0, 12000), '--output-format', 'json'], { cwd: os.tmpdir(), timeout: 120000, maxBuffer: 10e6 }, (err, stdout) => {
        if (err) return fail(err);
        try { const m = String(JSON.parse(stdout).result || '').match(/\{[\s\S]*\}/); if (!m) return fail(new Error('no JSON in reply')); ok(JSON.parse(m[0])); } catch (e) { fail(e); }
      }).stdin.end());
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: String(e.message || e) }));
    }
    return;
  }
  if (url.pathname === '/api/read' && req.method === 'POST') {
    let dir;
    try {
      const body = JSON.parse(await readBody(req));
      if (!EXT[body.kind] || typeof body.data !== 'string' || typeof body.prompt !== 'string') throw new Error('bad request');
      const ext = /\.pdf$/i.test(body.name || '') ? '.pdf' : /\.jpe?g$/i.test(body.name || '') ? '.jpg' : /\.webp$/i.test(body.name || '') ? '.webp' : '.png';
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vendor-doc-'));
      const file = 'document' + ext;
      fs.writeFileSync(path.join(dir, file), Buffer.from(body.data, 'base64'));
      const out = await askClaude(dir, file, body.prompt.slice(0, 2000));
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: String(e.message || e) }));
    } finally {
      if (dir) fs.rmSync(dir, { recursive: true, force: true });
    }
    return;
  }
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  const full = path.normalize(path.join(ROOT, p));
  if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(full)] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});

server.listen(PORT, '127.0.0.1', async () => {
  claudeReady = await hasClaude();
  console.log(`Vendor onboarding checker: http://localhost:${PORT}`);
  console.log(claudeReady ? 'Documents will be read by your Claude Code.' : 'Claude Code not found, so documents will be read in the browser instead.');
});
