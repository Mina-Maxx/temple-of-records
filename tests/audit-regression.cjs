'use strict';
// Regression tests for the defects fixed in the full-site audit.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const src = path.resolve(__dirname, '..');
const seo = require('../server/seo.js');
let passed = 0;
function check(cond, msg) { assert(cond, msg); passed++; console.log('PASS', msg); }

function start(root, dataDir, port, extra) {
  const flagsFile = path.join(dataDir, 'flags.json');
  if (!fs.existsSync(flagsFile)) fs.copyFileSync(path.join(root, 'server', 'flags.json'), flagsFile);
  const proc = spawn(process.execPath, [path.join(root, 'server', 'server.js')], {
    cwd: root,
    env: { ...process.env, PORT: '', TOR_PORT: String(port), TOR_DATA_DIR: dataDir, TOR_FLAGS_FILE: flagsFile, ...extra },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  return new Promise((res, rej) => {
    const t = setTimeout(() => { proc.kill(); rej(new Error('server timeout')); }, 8000);
    proc.stdout.on('data', d => { if (d.toString().includes('http://')) { clearTimeout(t); res(proc); } });
  });
}

(async () => {
  // ---- SEO output, no server needed ----
  const seoDir = fs.mkdtempSync(path.join(os.tmpdir(), 'temple-audit-seo-'));
  const article = (id, en, date) => ({
    id, status: 'published', date, slug: { ar: '', en: '' },
    title: { ar: 'عنوان', en }, excerpt: { ar: '', en: 'Text' }, meta_description: { ar: '', en: '' }, body: []
  });
  fs.writeFileSync(path.join(seoDir, 'store.json'), JSON.stringify({ collections: {
    articles: [article('money', "Cost $& $1 $' done", '2026-05-01'), article('baddate', 'Bad date', 'soon'), article('aronly', '', '2026-05-02')],
    challenges: [], investigations: []
  } }));
  fs.writeFileSync(path.join(seoDir, 'site-settings.json'), JSON.stringify({ base_url: 'https://example.com', site_url: 'https://example.com' }));
  const page = fs.readFileSync(path.join(src, 'article-en.html'), 'utf8');
  const detail = seo.injectDetailMeta(page, '/article-en.html', new URL('http://x/article-en.html?id=money'), src, seoDir, false);
  check(detail.status === 200 && detail.html.includes("<title>Cost $&amp; $1 $"), 'a "$" in a title is written literally');
  check((detail.html.match(/<\/head>/g) || []).length === 1, 'a "$" in a title does not duplicate page markup');
  const bad = seo.injectDetailMeta(page, '/article-en.html', new URL('http://x/article-en.html?id=baddate'), src, seoDir, false);
  check(!/datePublished/.test(bad.html), 'free-text dates never reach JSON-LD');
  const map = String(seo.renderSitemap(seoDir, false));
  check(map.includes('id=money') && !map.includes('id=aronly'), 'sitemap skips records that have no public page');
  const feed = String(seo.renderFeed('en', seoDir, false));
  check(!/<updated>(?!\d{4}-\d{2}-\d{2}T)/.test(feed), 'feed dates are always valid');

  // ---- Menus never lead to an empty section ----
  const home = fs.readFileSync(path.join(src, 'index-en.html'), 'utf8');
  const bodyTag = h => /<body[^>]*>/.exec(h)[0];
  check(bodyTag(seo.injectStaticMeta(home, seoDir, false, '/index-en.html')).includes('data-empty="challenges investigations"'), 'empty sections are marked, published ones are not');
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), 'temple-audit-bare-'));
  check(bodyTag(seo.injectStaticMeta(home, bare, false, '/index-en.html')).includes('data-empty="challenges investigations articles all"'), 'a site with nothing published is marked "all"');
  check(bodyTag(detail.html).includes('data-empty="challenges investigations"'), 'detail pages carry the same mark');

  // ---- Browser code ----
  const js = fs.readFileSync(path.join(src, 'script.js'), 'utf8');
  check(/!badges\.length && !currentChallenge/.test(js), 'a solve is restored on the challenge page itself');

  // ---- Pasting a finished writeup into the editor ----
  const appJs = fs.readFileSync(path.join(src, 'admin', 'app.js'), 'utf8');
  const parseSrc = appJs.slice(appJs.indexOf('function parseText('), appJs.indexOf('function badge('));
  const parse = new Function(parseSrc.slice(0, parseSrc.indexOf('\n}\n') + 3) + 'return parseText;')();
  const got = parse('# T\n\none\ntwo\n\n```kql\n# x\n\n- y\n```\n- a\n- b\n1. c\n\n| H | I |\n|---|---|\n| 1 | 2 |\n> q\n| not a table\n---\nend');
  check(got.map(b => b.type).join() === 'heading,paragraph,code,list,list,table,quote,paragraph,paragraph', 'pasted text becomes the right blocks: ' + got.map(b => b.type).join());
  check(got[1].en === 'one two' && got[2].code === '# x\n\n- y' && got[2].label_en === 'kql' && got[3].items.length === 2 && got[4].ordered && got[5].rows[0][1].en === '2', 'pasted text keeps its content');
  check(parse('```\nnever closed').length === 1 && parse('|').length === 1 && parse('\n\n').length === 0, 'unfinished text never hangs the editor');

  // ---- Server ----
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'temple-audit-'));
  fs.cpSync(src, root, { recursive: true, filter: s => !/[\\/](\.git|node_modules|backups)([\\/]|$)/.test(s) });
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'temple-audit-data-'));
  const port = 18000 + Math.floor(Math.random() * 15000);
  const base = 'http://127.0.0.1:' + port;
  fs.writeFileSync(path.join(dataDir, 'solves.json'), JSON.stringify({ ghost0000000: {} }));
  let proc = await start(root, dataDir, port, { TOR_SHOW_SAMPLES: '1' });
  try {
    const demo = JSON.parse(fs.readFileSync(path.join(root, 'server', 'flags.json'), 'utf8'));
    const ch = Object.keys(demo).find(k => !k.startsWith('_'));
    let r = await fetch(base + '/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', challenge: ch, flag: 'TOR{wrong}' }) });
    const j = await r.json();
    check(j.status === 'incorrect' || j.status === 'wrong', 'wrong flag is answered as wrong (' + r.status + ' ' + JSON.stringify(j) + ')');
    const state = path.join(dataDir, 'solves.json');
    check(!fs.readFileSync(state, 'utf8').includes('aaaaaaaa'), 'a wrong guess does not create a player record');

    const log = JSON.parse(fs.readFileSync(path.join(dataDir, 'submissions.jsonl'), 'utf8').trim().split('\n').pop());
    const plain = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].map(ip => require('crypto').createHash('sha256').update(ip).digest('hex').slice(0, 16));
    check(/^[a-f0-9]{16}$/.test(log.ip_hash) && !plain.includes(log.ip_hash), 'logged IP hash is keyed, not a plain SHA-256');
    for (const p of ['/server/data/ip-key', '/ip-key', '/server/flags.json']) {
      check((await fetch(base + p)).status === 404, p + ' is not served');
    }

    const enc = { headers: { 'Accept-Encoding': 'br', Accept: 'text/html' } };
    const a = await (await fetch(base + '/nope-one.html', enc)).text();
    const b = await (await fetch(base + '/article-en.html?id=nope', enc)).text();
    const home = await (await fetch(base + '/index-en.html', enc)).text();
    check(a.includes('404') && b.includes('404') && home.includes('hero') && home !== a, 'compressed pages are never mixed up');

    const cc = (await fetch(base + '/assets/frieze.webp')).headers.get('cache-control') || '';
    check(/max-age=3600/.test(cc), 'replaced images reach visitors within an hour');

    // a second server on the same port must exit rather than idle
    const second = spawn(process.execPath, [path.join(root, 'server', 'server.js')], {
      cwd: root, env: { ...process.env, PORT: '', TOR_PORT: String(port), TOR_DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'temple-audit-b-')) }, stdio: 'ignore' });
    const code = await new Promise(res => { const t = setTimeout(() => { second.kill(); res('hung'); }, 6000); second.on('exit', c => { clearTimeout(t); res(c); }); });
    check(code === 1, 'server exits with an error when the port is taken');
  } finally { proc.kill(); }

  // ---- Production cookies ----
  const prodData = fs.mkdtempSync(path.join(os.tmpdir(), 'temple-audit-prod-'));
  proc = await start(root, prodData, port + 1, { NODE_ENV: 'production', TOR_HTTPS: '' });
  try {
    const h = { 'Content-Type': 'application/json' };
    const cred = JSON.stringify({ username: 'admin', password: 'StrongPassword123!' });
    await fetch(`http://127.0.0.1:${port + 1}/admin/api/setup`, { method: 'POST', headers: h, body: cred });
    const r = await fetch(`http://127.0.0.1:${port + 1}/admin/api/login`, { method: 'POST', headers: h, body: cred });
    check(r.status === 200 && /;\s*Secure/i.test(r.headers.get('set-cookie') || ''), 'admin cookie is Secure in production by default');
  } finally { proc.kill(); }

  console.log(`\nALL ${passed} AUDIT REGRESSION TESTS PASSED`);
})().catch(e => { console.error(e); process.exit(1); });
