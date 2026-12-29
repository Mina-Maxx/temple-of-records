// Case 001 and the flags hidden around the site.
// The repository is public, so nothing here gives an answer away: each hidden flag is derived from a key that
// exists only in the data directory (or TOR_HUNT_KEY), and each case explanation is encrypted with its own answer.
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJsonCached, writeJsonAtomic } = require('./json-cache');

const SPOTS = { header: 'h34d3rs_t4lk', source: 'v13w_s0urc3', robots: 'r0b0ts_p01nt', picture: 'p1ctur3s_t4lk', slack: 'sl4ck_sp4c3' };
const LOCKER = '/evidence-locker/';
const TOKEN = 'TOR{';

module.exports = function createHunt(o) {
  const FILE = path.join(o.dataDir, 'hunt.json'), KEY_FILE = path.join(o.dataDir, 'hunt-key');
  let key = String(process.env.TOR_HUNT_KEY || '').trim();
  if (key.length < 16) {
    try { key = fs.readFileSync(KEY_FILE, 'utf8').trim(); } catch (e) { key = ''; }
    if (!/^[a-f0-9]{64}$/.test(key)) {
      key = crypto.randomBytes(32).toString('hex');
      try { fs.writeFileSync(KEY_FILE, key, { mode: 0o600 }); } catch (e) { console.error('hunt key not saved:', e.message); }
    }
  }
  const flags = {};
  for (const spot in SPOTS) flags[spot] = TOKEN + SPOTS[spot] + '_' + crypto.createHmac('sha256', key).update('flag:' + spot).digest('hex').slice(0, 10) + '}';

  const questions = JSON.parse(fs.readFileSync(process.env.TOR_CASE_FILE || path.join(__dirname, 'case-001.json'), 'utf8')).questions;
  const opened = new Map();   // right answers only, so a page load does not pay for scrypt again
  function check(q, raw) {
    const answer = String(raw).trim().toLowerCase().replace(/^.*\//, '');   // a full path or the bare file name
    if (!answer || answer.length > 120) return null;
    const id = q + ':' + answer;
    if (opened.has(id)) return opened.get(id);
    const x = questions[q], hex = s => Buffer.from(s, 'hex');
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', crypto.scryptSync(answer, hex(x.salt), 32), hex(x.iv));
      d.setAuthTag(hex(x.tag));
      const told = JSON.parse(Buffer.concat([d.update(Buffer.from(x.data, 'base64')), d.final()]).toString('utf8'));
      opened.set(id, told);
      return told;
    } catch (e) { return null; }
  }

  let store = readJsonCached(FILE, {});
  const save = () => writeJsonAtomic(FILE, store);
  const mine = id => (Object.hasOwn(store, id) ? store[id] : null);
  const open = id => mine(id) || (store[id] = { flags: {}, answers: {} });
  const caseDone = r => questions.every((_, q) => r.answers[q]);
  const latest = list => list.reduce((a, b) => (a > b ? a : b), '');

  function board() {
    const names = o.playerNames(), hidden = new Set(o.disabledIds()), solved = [], hunters = [];
    for (const id of Object.keys(store)) {
      const r = store[id];
      if (!r.named || hidden.has(id)) continue;
      const name = o.displayName(names[id]), found = Object.values(r.flags);
      if (caseDone(r)) solved.push({ name, ts: latest(Object.values(r.answers).map(a => a.ts)) });
      if (found.length) hunters.push({ name, found: found.length, ts: latest(found) });
    }
    solved.sort((a, b) => (a.ts < b.ts ? -1 : 1));
    hunters.sort((a, b) => b.found - a.found || (a.ts < b.ts ? -1 : 1));
    return { solved: solved.slice(0, 50), solvedTotal: solved.length, hunters: hunters.slice(0, 50) };
  }
  function tell(told) { return { attack: told.attack, name: told.name, why: o.arabicOn() ? told.why : { en: told.why.en } }; }
  function state(id) {
    const r = mine(id) || { flags: {}, answers: {} }, answers = {};
    for (const q of Object.keys(r.answers)) { const told = check(+q, r.answers[q].text); if (told) answers[q] = { text: r.answers[q].text, ...tell(told) }; }
    return {
      total: Object.keys(SPOTS).length, found: Object.keys(r.flags), questions: questions.length, answers, caseDone: caseDone(r),
      named: !!r.named, name: r.named ? o.displayName(o.playerNames()[id]) : '', slack: Buffer.from(flags.slack).toString('base64'), board: board()
    };
  }

  // -> [status, body]
  function submitFlag(id, raw) {
    const got = String(raw || '').trim();
    if (!got || got.length > 200) return [400, { error: 'bad_flag' }];
    const spot = Object.keys(flags).find(s => { const a = Buffer.from(flags[s]), b = Buffer.from(got); return a.length === b.length && crypto.timingSafeEqual(a, b); });
    if (!spot) { o.log(id, 'hidden-flags', 'wrong'); return [200, { status: 'wrong' }]; }
    if (mine(id) && mine(id).flags[spot]) return [200, { status: 'already', ...state(id) }];
    open(id).flags[spot] = new Date().toISOString(); save(); o.log(id, 'hidden-flags', 'correct');
    return [200, { status: 'correct', ...state(id) }];
  }
  function submitAnswer(id, q, raw) {
    if (!Number.isInteger(q) || !questions[q]) return [404, { error: 'unknown_question' }];
    const text = String(raw || '').trim();
    if (!text || text.length > 120) return [400, { error: 'bad_answer' }];
    const had = mine(id) && mine(id).answers[q];
    if (!had) {
      if (!check(q, text)) { o.log(id, 'case-001', 'wrong'); return [200, { status: 'wrong' }]; }
      open(id).answers[q] = { ts: new Date().toISOString(), text }; save();
      if (caseDone(mine(id))) o.log(id, 'case-001', 'correct');
    }
    return [200, { status: 'correct', ...state(id) }];
  }
  function claim(id, name) {
    const r = mine(id);
    if (!r || !(caseDone(r) || Object.keys(r.flags).length)) return [403, { error: 'nothing_solved' }];
    if (!name) return [400, { error: 'name_required' }];
    r.named = true; save(); o.saveName(id, name); o.log(id, caseDone(r) ? 'case-001' : 'hidden-flags', 'already', name);
    return [200, { status: 'recorded', ...state(id) }];
  }

  // The picture on the About page carries its flag as a JPEG comment, the way cameras and editors leave theirs.
  let photo = null;
  function picture(file) {
    const st = fs.statSync(file), at = st.size + '-' + Math.floor(st.mtimeMs);
    if (!photo || photo.at !== at) {
      const raw = fs.readFileSync(file), text = Buffer.from('Exhibit A. ' + flags.picture, 'latin1'), head = Buffer.from([0xFF, 0xFE, 0, 0]);
      head.writeUInt16BE(text.length + 2, 2);
      photo = { at, buf: Buffer.concat([raw.subarray(0, 2), head, text, raw.subarray(2)]) };
    }
    return photo.buf;
  }

  return {
    LOCKER, state, submitFlag, submitAnswer, claim, picture,
    header: flags.header,
    source: html => html.replace(/<\/body>/i, () => '<!-- You read the source, as you should. ' + flags.source + ' -->\n</body>'),
    robots: txt => txt.replace('Disallow: /api/\n', () => 'Disallow: /api/\nDisallow: ' + LOCKER + '\n'),
    locker: () => 'Robots stay out. Analysts read robots.txt first.\n\n' + flags.robots + '\n'
  };
};
