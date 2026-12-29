'use strict';
// Case 001 and the hidden flags: every flag can be found where it is said to be, nothing leaks from the public
// files, only right answers count, and names appear on the board only after they are given.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..'), port = 19467, base = 'http://127.0.0.1:' + port;
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'tor-hunt-'));
let count = 0; const check = (ok, label) => { assert.ok(ok, label); console.log('PASS ' + label); count++; };
const me = 'a'.repeat(32), other = 'b'.repeat(32), FLAG = /TOR\{[a-z0-9_]+\}/;
const post = async (p, body) => { const r = await fetch(base + p, { method: 'POST', body: JSON.stringify(body) }); return { code: r.status, ...(await r.json()) }; };
const state = async id => (await fetch(base + '/api/hunt', { headers: id ? { 'X-TOR-Identity': id } : {} })).json();
// The real answers are not in this public repository, so the test brings a case of its own.
const answers = [0, 1, 2, 3, 4].map(n => 'answer' + n), caseFile = path.join(data, 'case.json');
fs.writeFileSync(caseFile, JSON.stringify({ questions: answers.map(a => {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', crypto.scryptSync(a, salt, 32), iv);
  const body = Buffer.concat([c.update(JSON.stringify({ attack: 'T0000', name: 'Test', why: { en: 'because', ar: 'لأن' } })), c.final()]);
  return { salt: salt.toString('hex'), iv: iv.toString('hex'), tag: c.getAuthTag().toString('hex'), data: body.toString('base64') };
}) }));
const start = () => spawn(process.execPath, ['server/server.js'], { cwd: root, env: { ...process.env, TOR_PORT: String(port), TOR_DATA_DIR: data, TOR_HUNT_KEY: '', TOR_CASE_FILE: caseFile, PORT: '' }, stdio: 'ignore' });
const up = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch(base + '/health')).ok) return; } catch {} await new Promise(r => setTimeout(r, 100)); } throw new Error('server did not start'); };

(async () => {
  let child = start();
  try {
    await up();
    const home = await fetch(base + '/index-en.html'), html = await home.text(), robots = await (await fetch(base + '/robots.txt')).text();
    const locker = /Disallow: (\/evidence[^\s]*)/.exec(robots);
    check(locker, 'robots.txt points at the locker');
    const jpg = Buffer.from(await (await fetch(base + '/assets/scribe.jpg')).arrayBuffer()), open = await state('');
    check(jpg[0] === 0xFF && jpg[1] === 0xD8 && jpg[2] === 0xFF && jpg[3] === 0xFE, 'the picture is still a JPEG, with a comment');
    const found = [home.headers.get('x-evidence'), FLAG.exec(html)[0], FLAG.exec(await (await fetch(base + locker[1])).text())[0], FLAG.exec(jpg.toString('latin1'))[0], Buffer.from(open.slack, 'base64').toString()];
    check(found.every(f => FLAG.test(f)) && new Set(found).size === 5 && open.total === 5, 'five different flags are where they should be');
    const repo = ['server/hunt.js', 'server/server.js', 'server/case-001.json', 'console.js', 'script.js', 'index-en.html', 'index-ar.html', 'case-001.json'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
    check(!FLAG.test(repo) && found.every(f => !repo.includes(f)), 'no whole flag is written in the repository');
    check((await fetch(base + '/server/case-001.json')).status === 404 && (await fetch(base + '/server/hunt.js')).status === 404, 'the server side of the case is not served');

    check((await post('/api/hunt', { identity: me, flag: 'TOR{nope}' })).status === 'wrong' && !fs.existsSync(path.join(data, 'hunt.json')), 'a wrong flag is refused and stores nothing');
    check((await post('/api/hunt/name', { identity: me, name: 'Early' })).code === 403, 'no name before something is found');
    check((await post('/api/hunt', { identity: 'x', flag: found[0] })).code === 400, 'a bad identity is refused');
    for (const f of found.slice(0, 2)) check((await post('/api/hunt', { identity: me, flag: f })).status === 'correct', 'flag accepted');
    check((await post('/api/hunt', { identity: me, flag: found[0] })).status === 'already', 'the same flag counts once');
    let s = await state(me); check(s.found.length === 2 && !s.named && s.board.hunters.length === 0, 'progress is kept, and nobody is listed without a name');
    check((await post('/api/hunt/name', { identity: me, name: 'http://spam.example' })).code === 400, 'a name that is only a link is refused');
    s = await post('/api/hunt/name', { identity: me, name: 'Tester' }); check(s.status === 'recorded' && s.board.hunters[0].name === 'Tester' && s.board.hunters[0].found === 2, 'the name is on the board');
    check(!JSON.stringify(await state(other)).includes(me), 'identities are never sent to others');

    check((await post('/api/case', { identity: me, question: 0, answer: 'answer1' })).status === 'wrong', 'an answer to another question is not accepted');
    check((await post('/api/case', { identity: me, question: 9, answer: 'x' })).code === 404 && (await post('/api/case', { identity: me, question: '__proto__', answer: 'x' })).code === 404, 'unknown questions are refused');
    for (let q = 0; q < 5; q++) { s = await post('/api/case', { identity: me, question: q, answer: q === 1 ? answers[q].toUpperCase() : answers[q] }); check(s.status === 'correct' && s.answers[q].attack && s.answers[q].why.en, 'right answer ' + (q + 1) + ' is accepted and explained'); }
    check(s.caseDone && s.board.solved.length === 1 && !s.answers[0].why.ar, 'the case closes, and Arabic stays off when the site has it off');

    let limited = false; for (let i = 0; i < 12; i++) if ((await post('/api/case', { identity: other, question: 2, answer: 'guess' + i })).code === 429) limited = true;
    check(limited, 'guessing is limited');

    child.kill(); await new Promise(r => child.once('exit', r)); child = start(); await up();
    s = await state(me); check(s.caseDone && s.found.length === 2 && s.name === 'Tester' && (await fetch(base + '/index-en.html')).headers.get('x-evidence') === found[0], 'progress and flags survive a restart');
    fs.writeFileSync(path.join(data, 'players_state.json'), JSON.stringify({ disabled: [me] }));
    s = await state(''); check(!s.board.solved.length && !s.board.hunters.length, 'a player hidden in the admin panel leaves the board');
    console.log('TOTAL ' + count + ' hunt assertions passed');
  } finally { child.kill(); fs.rmSync(data, { recursive: true, force: true }); }
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
