// The home page's console: one query bar, one timeline and one list over four sources.
// Case 001 (case-001.json), what is published here, the visitor's own actions, and Mina's record.
// Answers and hidden flags are checked by the server (server/hunt.js); none of them is in this file.
(function () {
'use strict';
const $ = id => document.getElementById(id);
if (!$('console')) return;
const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ar = document.documentElement.lang === 'ar', W = (en, a) => (ar ? a : en);
const enc = new TextEncoder(), pad = (n, w = 2) => String(n).padStart(w, '0');
const clock = s => pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(Math.floor(s) % 60);
const text = v => (v && typeof v === 'object' ? (ar && v.ar) || v.en || v.ar || '' : v || '');
const root = document.documentElement;

/* ---------- Mina's record: the About page as rows ---------- */
function makeRecord() {
  const out = [], add = (type, source, en, a, o = {}) => out.push({ type, source, title: W(en, a), ...o });
  const month = s => { const [y, m] = s.split('-').map(Number); return (y - 2024) * 12 + (m || 1) - 1; };
  const now = new Date(), end = Math.max(36, (now.getFullYear() - 2024) * 12 + now.getMonth() + 1);
  const role = (source, en, a, from, to, category, detail) => add('role', source, en, a, { time: from, to, t: month(from), t2: to === 'now' ? end : month(to) + 1, category, detail });
  add('result', 'DPhish CTF', '1st place, solo, in the Forensics category', 'المركز الأول فرديًا في فئة التحقيق الجنائي', { time: '2026', rank: '1st', category: 'forensics' });
  add('result', 'TryHackMe', 'Top 1%', 'أعلى 1%', { rank: 'top 1%', category: 'soc', detail: W('Hands-on SOC operations, DFIR and malware analysis.', 'عمليات SOC وDFIR وتحليل البرمجيات الخبيثة.') });
  add('result', 'CyberDefenders', 'Top 1%, 18th in Egypt', 'أعلى 1%، الثامن عشر على مصر', { rank: 'top 1%', category: 'forensics', detail: W('Incident response and digital forensics challenges.', 'تحديات الاستجابة للحوادث والتحقيق الجنائي الرقمي.') });
  add('result', 'LetsDefend', '3rd in Egypt', 'الثالث على مصر', { rank: '3rd', category: 'soc', detail: W('SOC operations, threat hunting and alert triage.', 'عمليات SOC وصيد التهديدات وفرز التنبيهات.') });
  add('result', 'Digitopia', '4th in Egypt, with EyeGuard', 'الرابع على مصر بمشروع EyeGuard', { rank: '4th', category: 'threat intelligence' });
  role('Khalda', 'IT specialist intern, East Baharia field', 'متدرب أخصائي IT، حقل شرق البحرية', '2026-09', '2026-09', 'ot', W('Troubleshooting, user accounts and secure network operations.', 'حل الأعطال وإدارة الحسابات وتشغيل آمن للشبكة.'));
  role('iSchool', 'Cover tutor, part-time', 'مدرس بديل، دوام جزئي', '2026-04', 'now', 'teaching', W('Tutoring sessions with hands-on practice.', 'جلسات تعليمية مع تطبيق عملي.'));
  role('Fortinet NTI', 'Cybersecurity intern', 'متدرب أمن سيبراني', '2025-10', '2025-12', 'network security', W('Network security fundamentals and Fortinet security solutions.', 'أساسيات أمن الشبكات وحلول Fortinet.'));
  role('IEEE MU', 'Technical head', 'رئيس الفريق التقني', '2025-09', 'now', 'teaching', W('Leads the technical team and organizes technical sessions.', 'قيادة الفريق التقني وتنظيم الجلسات التقنية.'));
  role('DEPI R3', 'Forensics investigator, internship', 'محقق جنائي رقمي، تدريب', '2025-06', '2025-12', 'forensics', W('Evidence analysis, timeline reconstruction, and reports with findings, IOCs and remediation.', 'تحليل الأدلة وإعادة بناء الخط الزمني وتقارير بالنتائج وIOCs والمعالجة.'));
  role('ACM MU', 'Cybersecurity head', 'رئيس الأمن السيبراني', '2025-01', 'now', 'teaching', W('Security training, workshops and mentoring for CTF competitions.', 'تدريب وورش عمل وتوجيه لمسابقات CTF.'));
  role('ASORC', 'IT specialist intern', 'متدرب أخصائي IT', '2024-08', '2024-08', 'it support', W('Hardware and software support, user accounts and secure network operations.', 'دعم الأجهزة والبرامج وإدارة الحسابات وتشغيل آمن للشبكة.'));
  role('DEPI R1', 'Incident responder, internship', 'مستجيب للحوادث، تدريب', '2024-04', '2024-12', 'incident response', W('Monitored and triaged alerts in a training SOC, supported containment and documented incidents.', 'مراقبة وفرز التنبيهات في بيئة SOC تدريبية ودعم الاحتواء وتوثيق الحوادث.'));
  add('project', 'EyeGuard', 'Threat intelligence and malware scoring platform', 'منصة استخبارات تهديدات وتقييم برمجيات خبيثة', { category: 'threat intelligence', detail: W('PCAP analysis pipeline, multi-source IOC enrichment, ML-based scoring and a SOC dashboard.', 'تحليل PCAP وإثراء IOCs من مصادر متعددة وتقييم بتعلم الآلة ولوحة SOC.') });
  add('project', 'DEPI R3', 'DFIR graduation project: compromised network and web environments', 'مشروع تخرج DFIR: بيئات شبكة وويب مخترقة', { category: 'forensics', detail: W('Reconstructed the attack timeline, mapped TTPs to MITRE ATT&CK and reported IOCs with remediation actions.', 'إعادة بناء خط الهجوم وربط TTPs بـ MITRE ATT&CK وتوثيق IOCs وخطوات المعالجة.') });
  add('project', 'DEPI R1', 'VAPT graduation project', 'مشروع تخرج VAPT', { category: 'pentest', detail: W('Vulnerability assessment and penetration testing with exploitation evidence and a remediation report.', 'تقييم ثغرات واختبار اختراق مع أدلة وتقرير معالجة.') });
  add('education', 'Minia University', 'Petrochemical engineering, bachelor\u2019s degree, expected 2027', 'بكالوريوس هندسة البتروكيماويات، متوقع 2027', { category: 'ot', detail: W('The long-term goal is protecting the control systems that run oil, gas and petrochemical plants.', 'الهدف البعيد هو حماية أنظمة التحكم التي تشغّل منشآت البترول والغاز والبتروكيماويات.') });
  const certs = [['', 'pentest', 'eJPT v1'], ['', 'incident response', 'eCIR'], ['', 'forensics', 'eCDFP'], ['TryHackMe', 'soc', 'SOC Level 1'], ['TryHackMe', 'foundations', 'Cybersecurity 101'], ['LetsDefend', 'soc', 'SOC Path'], ['LetsDefend', 'soc', 'CySA+ Path'], ['LetsDefend', 'forensics', 'DFIR Path'], ['LetsDefend', 'malware', 'Malware Analysis Path'],
    ['EC-Council', 'forensics', 'Digital Forensics Masterclass'], ['Belkasoft', 'forensics', 'Windows Forensics'], ['Maharatech', 'forensics', 'Digital Forensics Investigator Path'], ['Maharatech', 'systems', 'Red Hat Admin 1'], ['Coursera', 'foundations', 'Google Cybersecurity Professional Certificate'], ['arcX', 'threat intelligence', 'CTI 101'], ['Netriders Academy', 'foundations', 'CompTIA Security+ training']];
  for (const [source, category, t] of certs) add('cert', source, t, t, { category });
  return out;
}

/* ---------- what is published on the site ---------- */
function makePublished() {
  const out = [], L = ar ? '-ar.html' : '-en.html';
  for (const [kind, type, page] of [['challenges', 'challenge', 'challenge' + L + '?c='], ['investigations', 'investigation', 'investigation' + L + '?id='], ['articles', 'writeup', 'article' + L + '?a=']]) {
    for (const x of TOR.visible(kind)) out.push({ type, title: text(x.title), category: text(x.category), difficulty: text(x.difficulty), status: x.availability || x.status || '', length: text(x.est_time), date: x.date || '', attack: (x.attack || []).join(' '), detail: text(x.excerpt || x.summary), url: page + encodeURIComponent(x.id) });
  }
  return out;
}

/* ---------- this visit ---------- */
const INJ = /('|")\s*or\s+\S+\s*=|union\s+(all\s+)?select|<\s*script|\.\.\/|\$\{jndi:|;\s*(cat|id|ls)\b/i;
const RULES = [
  { id: 'injection', title: 'Injection string typed into the filter', a: 'نص حقن مكتوب في الفلتر', level: 'high', attack: 'T1190', name: 'Exploit Public-Facing Application', sel: 'event: filter\n  text|re|i: ' + INJ.source, hit: e => e.event === 'filter' && INJ.test(e.text) },
  { id: 'guessing', title: 'Three wrong answers inside one minute', a: 'ثلاث إجابات خاطئة خلال دقيقة', level: 'medium', attack: 'T1110', name: 'Brute Force', sel: 'event: answer\n  result: wrong\ntimeframe: 60s\ncondition: selection | count() >= 3', hit: (e, all) => e.event === 'answer' && e.result === 'wrong' && all.filter(x => x.event === 'answer' && x.result === 'wrong' && e.t - x.t < 60).length % 3 === 0 },
  { id: 'robot', title: 'Browser under automation', a: 'متصفح يعمل آليًا', level: 'medium', attack: 'T1595', name: 'Active Scanning', sel: "event: visit\n  webdriver: 'true'", hit: e => e.event === 'visit' && e.webdriver === 'true' },
  { id: 'copy', title: 'Raw event copied out of the console', a: 'نسخ حدث خام من الشاشة', level: 'low', attack: '', name: '', sel: 'event: copy\n  length|gte: 20', hit: e => e.event === 'copy' && +e.length >= 20 }
];
const live = [], fired = {}, t0 = Date.now();
function log(event, title, o = {}) {
  const now = new Date(), r = prep({ event, title, time: clock(now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()), t: (Date.now() - t0) / 1000, ...o }, 'live');
  live.push(r); if (live.length > 2000) live.splice(0, 500);
  if (event !== 'alert') for (const rule of RULES) if (rule.hit(r, live)) { fired[rule.id] = (fired[rule.id] || 0) + 1; log('alert', W('Detection fired: ' + rule.title, 'قاعدة اشتغلت: ' + rule.a), { rule: rule.id, level: rule.level, ...(rule.attack && { attack: rule.attack }) }); toast(rule); }
  badge();
  if (S.src === 'live') { clearTimeout(log.wait); log.wait = setTimeout(() => { run(false); if (event === 'alert') rail(); }, 30); }
}
function toast(rule) {
  const d = E('div', 'toast'), row = E('div', 'toast-row'), see = E('button', '', W('See the event', 'شاهد الحدث')), no = E('button', '', W('Dismiss', 'إغلاق'));
  see.type = no.type = 'button'; see.onclick = () => { go('live', 'event=alert'); d.remove(); $('console').scrollIntoView({ block: 'nearest' }); }; no.onclick = () => d.remove(); row.append(see, no);
  d.append(E('b', '', W('Detection fired: ' + rule.title, 'قاعدة اشتغلت: ' + rule.a)), E('span', '', (rule.attack ? 'ATT&CK ' + rule.attack + ', ' + rule.name + '. ' : '') + W('You are in the log too.', 'أنت أيضًا في السجل.')), row);
  $('toasts').replaceChildren(d); clearTimeout(toast.wait); toast.wait = setTimeout(() => d.remove(), 9000);
}

/* ---------- sources ---------- */
const SRC = {
  case: { tab: W('Case 001', 'القضية 001'), key: 'log', lane: 'src', cols: ['time', 'log', 'src', 'user', 'title'], heads: W(['Time', 'Log', 'From', 'User', 'Event'], ['الوقت', 'السجل', 'المصدر', 'المستخدم', 'الحدث']), rows: [],
    fields: ['time', 'log', 'src', 'dst', 'host', 'user', 'method', 'path', 'status', 'bytes', 'port', 'agent', 'parent', 'cmd', 'title'], side: ['log', 'src', 'user', 'status', 'method', 'path', 'agent', 'dst', 'cmd'], open: 'src',
    color: { web: 1, process: 5, flow: 0, change: 3 }, hint: 'src=203.0.113.8 status=200', tries: ['status=404 | stats count by src', 'log=process', 'log=flow not dst=10.30.*'], range: [7200, 16200], tick: s => clock(s).slice(0, 5), step: 1800, lh: 16 },
  published: { tab: W('Challenges', 'التحديات'), key: 'type', cols: ['type', 'title', 'category', 'difficulty', 'status'], heads: W(['Type', 'Title', 'Category', 'Difficulty', 'Status'], ['النوع', 'العنوان', 'التصنيف', 'الصعوبة', 'الحالة']), rows: makePublished(),
    fields: ['type', 'title', 'category', 'difficulty', 'status', 'length', 'date', 'attack', 'detail'], side: ['type', 'category', 'difficulty', 'status'], open: 'type',
    color: { challenge: 5, investigation: 1, writeup: 2 }, hint: 'type=challenge status=open', tries: ['type=challenge', 'status=open', '| stats count by category'] },
  live: { tab: W('You, live', 'أنت، مباشر'), key: 'event', lane: 'event', cols: ['time', 'event', 'title'], heads: W(['Time', 'Event', 'What happened'], ['الوقت', 'الحدث', 'ما حصل']), rows: live,
    fields: ['time', 'event', 'title', 'text', 'result', 'length', 'rule', 'level', 'attack', 'agent', 'language', 'timezone', 'screen', 'referrer', 'webdriver'], side: ['event', 'result', 'rule', 'level', 'attack'], open: 'event',
    color: { visit: 3, filter: 1, open: 0, source: 0, answer: 2, flag: 2, copy: 4, away: 6, back: 6, alert: 5 }, hint: W("Try something you should not: ' or 1=1", "جرّب ما لا يصح: ' or 1=1"), tries: ['event=alert', '| stats count by event'], tick: s => Math.round(s) + ' s', lh: 22 },
  record: { tab: W('Mina\u2019s record', 'سجل مينا'), key: 'type', lane: 'source', cols: ['time', 'type', 'source', 'title'], heads: W(['Since', 'Type', 'Where', 'What'], ['منذ', 'النوع', 'المكان', 'التفاصيل']), rows: makeRecord(),
    fields: ['time', 'to', 'type', 'source', 'title', 'category', 'rank', 'detail'], side: ['type', 'category', 'source', 'rank'], open: 'type',
    color: { result: 2, role: 0, project: 1, education: 4, cert: 3 }, hint: 'category=forensics', tries: ['type=result', 'category=forensics not type=cert', 'category=ot', '| stats count by category'], tick: m => String(2024 + m / 12), step: 12, lh: 23 }
};
if (!SRC.published.rows.length) delete SRC.published;
const KINDS = Object.keys(SRC);
function prep(r, src) {
  const bytes = []; r.map = {};
  for (const f of SRC[src].fields) if (r[f]) { const at = bytes.length; bytes.push(...enc.encode(f + '="' + r[f] + '" ')); r.map[f] = [at, bytes.length - 1]; }
  bytes.push(10); if (r.slack) { while (bytes.length % 16) bytes.push(0); bytes.push(...enc.encode(r.slack)); }
  r.raw = bytes; r.hay = SRC[src].fields.map(f => r[f] || '').join(' ').toLowerCase(); return r;
}
SRC.record.range = [0, Math.max(...SRC.record.rows.map(r => r.t2 || 0))];
for (const k of KINDS) SRC[k].rows.forEach(r => prep(r, k));

/* ---------- the filter language ---------- */
class Bad extends Error {}
function parse(src, FIELDS) {
  const cut = src.split(/\|(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x => x.trim()), head = cut[0], pipes = cut.slice(1);
  const toks = head.match(/"[^"]*"|!=|>=|<=|[=<>()]|[^\s=<>!()"]+|\S/g) || []; let i = 0;
  const say = (en, a) => new Bad(W(en, a)), peek = () => (toks[i] || '').toLowerCase(), word = x => x && !/^(!=|>=|<=|[=<>()"!])$/.test(x), bare = x => x.replace(/^"|"$/g, '').toLowerCase();
  const or = () => { let a = and(); while (peek() === 'or') { i++; const l = a, r = and(); a = x => l(x) || r(x); } return a; };
  const and = () => { let a = not(); while (toks[i] && peek() !== 'or' && peek() !== ')') { if (peek() === 'and') i++; const l = a, r = not(); a = x => l(x) && r(x); } return a; };
  const not = () => { if (peek() === 'not') { i++; const a = not(); return x => !a(x); } return atom(); };
  const atom = () => {
    const x = toks[i++]; if (!x) throw say('The filter stops early. Add a condition after the last word.', 'الفلتر ناقص. أضف شرطًا بعد آخر كلمة.');
    if (x === '(') { const a = or(); if (toks[i++] !== ')') throw say('A bracket is open. Close it with a closing bracket.', 'يوجد قوس مفتوح. أغلقه.'); return a; }
    if (!word(x)) throw say('Unexpected ' + x + '. Conditions look like ' + SRC[S.src].key + '=value.', 'الرمز ' + x + ' في غير مكانه. الشرط يُكتب هكذا: ' + SRC[S.src].key + '=value');
    const op = toks[i]; if (!/^(=|!=|>=|<=|<|>)$/.test(op || '')) { const v = bare(x); return r => r.hay.includes(v); }
    i++; const f = x.toLowerCase(); if (!FIELDS.includes(f)) throw say('No field called ' + f + ' here. The Fields list shows the ones you can use.', 'لا يوجد حقل باسم ' + f + ' هنا. قائمة الحقول تعرض المتاح.');
    if (!word(toks[i])) throw say(f + op + ' needs a value.', f + op + ' يحتاج قيمة.');
    const v = bare(toks[i++]), re = v.includes('*') && new RegExp('^' + v.split(/\*+/).map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$'), num = f === 'bytes' || f === 'status' || f === 'length';
    return r => {
      const a = String(r[f] || '').toLowerCase();
      if (op === '=') return re ? re.test(a) : a === v || (f === 'time' && !!a && a.startsWith(v));
      if (op === '!=') return re ? !re.test(a) : a !== v;
      if (!a) return false;
      if (num) { const n = +a, m = +v; return op === '>=' ? n >= m : op === '<=' ? n <= m : op === '>' ? n > m : n < m; }
      return op === '>=' ? a >= v : op === '<=' ? a <= v || a.startsWith(v) : op === '>' ? a > v && !a.startsWith(v) : a < v;
    };
  };
  let test = () => true; if (toks.length) { test = or(); if (i < toks.length) throw say('Unexpected ' + toks[i] + '.', 'الرمز ' + toks[i] + ' في غير مكانه.'); }
  let by = null;
  for (const p of pipes) {
    const m = /^(?:stats\s+count\s+by|top)\s+(\w+)$/i.exec(p); if (!m) throw say('After the pipe use: stats count by ' + SRC[S.src].key + '.', 'بعد العلامة | اكتب: stats count by ' + SRC[S.src].key);
    by = m[1].toLowerCase(); if (!FIELDS.includes(by)) throw say('No field called ' + by + ' here.', 'لا يوجد حقل باسم ' + by + ' هنا.');
  }
  return { test, by };
}
const quote = v => (/[\s=<>()"!|]/.test(v) ? '"' + v + '"' : v);

/* ---------- state ---------- */
const S = { src: 'case', q: {}, shown: [], hit: new Set(), pick: {}, open: null, max: 300, brush: null, hunt: null };
const input = $('q'), cv = $('lanes'), g = cv.getContext('2d'); let L = null;
const C = r => 'var(--c' + (SRC[S.src].color[r[SRC[S.src].key]] ?? 6) + ')';
for (const k of KINDS) { const b = E('button', '', SRC[k].tab); b.type = 'button'; b.id = 'tab-' + k; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'panes'); b.onclick = () => go(k); $('tabs').append(b); }
function badge() { const n = live.filter(e => e.event === 'alert').length, b = $('tab-live'); b.replaceChildren(SRC.live.tab); if (n) b.append(E('span', 'n', n)); }

function go(src, q) {
  if (src !== S.src || !$('try').children.length) { const first = !$('try').children.length; S.src = src; if (!first) log('source', W('Opened ', 'فتح ') + SRC[src].tab); }
  if (q != null) S.q[src] = q; input.value = S.q[src] || ''; input.placeholder = SRC[src].hint; S.max = 300; S.open = SRC[src].open;
  for (const k of KINDS) { const on = k === src; $('tab-' + k).setAttribute('aria-selected', on); $('tab-' + k).tabIndex = on ? 0 : -1; if (on) $('panes').setAttribute('aria-labelledby', 'tab-' + k); }
  $('try').replaceChildren(...SRC[src].tries.map(t => { const b = E('button', '', t); b.type = 'button'; b.onclick = () => set(t); return b; }));
  $('panes').classList.toggle('no-time', !SRC[src].lane);
  rail(); run(true); $('list').scrollTop = 0;
}
function set(q) { input.value = q; S.max = 300; run(true); note(); }
const plus = (f, v) => set((input.value.split('|')[0].trim() + ' ' + f + '=' + quote(v)).trim());
let noteT, noted = '';
function note() { clearTimeout(noteT); noteT = setTimeout(() => { const v = input.value.trim(); if (v && v !== noted && !/^TOR\{/.test(v)) { noted = v; log('filter', W('Filtered: ', 'فلتر: ') + v, { text: v }); } }, 900); }

function run(write) {
  const q = input.value.trim(), src = SRC[S.src], bar = $('bar'), msg = $('msg'); S.q[S.src] = input.value;
  if (/^TOR\{/i.test(q)) { bar.className = 'qbar'; msg.textContent = W('That looks like a flag. Press Enter to check it.', 'هذا يشبه فلاج. اضغط Enter للتحقق.'); return; }
  let f; try { f = parse(q, src.fields); } catch (e) { if (!(e instanceof Bad)) throw e; bar.className = 'qbar bad'; msg.textContent = e.message; return; }
  bar.className = 'qbar' + (q ? ' ok' : ''); S.shown = src.rows.filter(f.test); S.hit = new Set(S.shown);
  msg.replaceChildren(E('b', '', W(S.shown.length + ' of ' + src.rows.length, S.shown.length + ' من ' + src.rows.length)), W(' events', ' حدث'));
  if (write) try { history.replaceState(null, '', '#' + S.src + (q ? '=' + encodeURIComponent(q) : '')); } catch (e) { /* too many updates: the address waits */ }
  legend(); if (f.by) stats(f.by, q); else list(); fields(); draw();
}
function legend() {
  const src = SRC[S.src]; $('legend').replaceChildren(...Object.entries(src.color).filter(([k]) => src.rows.some(r => r[src.key] === k && r.t != null)).map(([k, c]) => { const s = E('span'), i = E('i'); i.style.background = 'var(--c' + c + ')'; s.append(i, k); return s; }));
}
function list() {
  const box = $('list'), src = SRC[S.src], keep = box.scrollTop;
  if (!S.shown.length) {
    const n = E('div', 'none'), wait = !src.rows.length; n.append(E('p', '', wait ? S.fail ? W('The case file did not load. Check your connection and reload the page.', 'لم يتم تحميل ملف القضية. تأكد من الاتصال وأعد تحميل الصفحة.') : W('Loading the logs.', 'جاري تحميل السجلات.') : W('No event matches this filter. Remove a condition, or start again.', 'لا يوجد حدث يطابق الفلتر. احذف شرطًا أو ابدأ من جديد.')));
    if (!wait) { const b = E('button', 'plain', W('Show every event', 'عرض كل الأحداث')); b.type = 'button'; b.onclick = () => set(''); n.append(b); } box.replaceChildren(n); $('tree').replaceChildren(); $('hex').replaceChildren(); return;
  }
  const t = E('table', 'events t-' + S.src), hr = E('tr'), th = E('thead'), tb = E('tbody'); for (const h of src.heads) { const c = E('th', '', h); c.scope = 'col'; hr.append(c); } th.append(hr);
  const rows = S.src === 'live' ? S.shown.slice().reverse() : S.shown; S.order = rows;
  for (const r of rows.slice(0, S.max)) { const tr = E('tr'); tr.tabIndex = -1; tr.style.setProperty('--c', C(r)); for (const c of src.cols) tr.append(E('td', c === 'title' ? 'what' : '', r[c] || '')); tr.onclick = () => pick(r, true); r.tr = tr; tb.append(tr); }
  t.append(th, tb); box.replaceChildren(t);
  if (rows.length > S.max) { const b = E('button', 'plain more', W('Show ' + Math.min(300, rows.length - S.max) + ' more events', 'عرض ' + Math.min(300, rows.length - S.max) + ' حدث آخر')); b.type = 'button'; b.onclick = () => { S.max += 300; list(); }; box.append(b); }
  box.scrollTop = keep; pick(S.hit.has(S.pick[S.src]) ? S.pick[S.src] : rows[0]);
}
function stats(by, q) {
  const m = new Map(); for (const r of S.shown) { const v = r[by] || '(none)'; m.set(v, (m.get(v) || 0) + 1); }
  const rows = [...m].sort((a, b) => b[1] - a[1]).slice(0, 40), s = E('div', 'stat'), base = q.split('|')[0].trim();
  for (const [v, n] of rows) { const b = E('button', '', v), i = E('i', '', n); b.type = 'button'; b.onclick = () => set((base + ' ' + (v === '(none)' ? 'not ' + by + '=*' : by + '=' + quote(v))).trim()); i.style.width = n / rows[0][1] * 100 + '%'; s.append(b, i); } $('list').replaceChildren(s);
}
function pick(r, user) {
  const old = S.pick[S.src]; if (old && old.tr) { old.tr.setAttribute('aria-selected', false); old.tr.tabIndex = -1; } S.pick[S.src] = r;
  if (r.tr) { r.tr.setAttribute('aria-selected', true); r.tr.tabIndex = 0; if (user) { r.tr.focus({ preventScroll: true }); const box = $('list'), a = r.tr.offsetTop, top = 34; if (a < box.scrollTop + top) box.scrollTop = a - top; else if (a + r.tr.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = a + r.tr.offsetHeight - box.clientHeight; } }
  if (user && S.src !== 'live') { clearTimeout(pick.wait); pick.wait = setTimeout(() => log('open', W('Opened an event: ', 'فتح حدثًا: ') + r.title), 400); }
  const src = SRC[S.src], tree = $('tree'), dl = E('dl');
  for (const f of src.fields) if (r[f] && f !== 'title') {
    const d = E('div'), dd = E('dd'); d.dataset.f = f;
    if (src.side.includes(f) || f === 'host' || f === 'time') { const b = E('button', '', r[f]); b.type = 'button'; b.title = W('Add to the filter', 'أضف إلى الفلتر'); b.onclick = () => plus(f, r[f]); dd.append(b); } else dd.textContent = r[f];
    d.append(E('dt', '', f), dd); d.onmouseenter = () => light(f); d.onmouseleave = () => light(null); dl.append(d);
  }
  const h = E('h3', '', r.title); if (S.src === 'case') h.dir = 'ltr'; tree.replaceChildren(h); if (r.url) { const a = E('a', 'btn', W('Open the ' + r.type, 'افتح الصفحة')); a.href = r.url; tree.append(a); } tree.append(dl); hex(r); draw();
}
function hex(r) {
  const n = innerWidth < 1500 ? 8 : 16, box = $('hex'), at = []; for (const f in r.map) for (let i = r.map[f][0]; i < r.map[f][1]; i++) at[i] = f; box.replaceChildren();
  for (let o = 0; o < r.raw.length; o += n) {
    const line = r.raw.slice(o, o + n), cell = (i, x) => { const s = E('s', '', x); if (at[o + i]) s.dataset.f = at[o + i]; return s; };
    box.append(E('span', 'o', pad(o.toString(16), 4) + '  ')); line.forEach((b, i) => box.append(cell(i, pad(b.toString(16)) + ' '))); box.append('   '.repeat(n - line.length) + ' '); line.forEach((b, i) => box.append(cell(i, b > 31 && b < 127 ? String.fromCharCode(b) : '.'))); box.append('\n');
  }
}
$('hex').onmouseover = e => light(e.target.dataset.f || null); $('hex').onmouseleave = () => light(null);
function light(f) { for (const e of document.querySelectorAll('#hex s,#tree dl div')) e.classList.toggle('lit', !!f && e.dataset.f === f); }
function fields() {
  const src = SRC[S.src], box = $('fields'); box.replaceChildren();
  for (const f of src.side) {
    const m = new Map(); for (const r of S.shown) if (r[f]) m.set(r[f], (m.get(r[f]) || 0) + 1); const vals = [...m].sort((a, b) => b[1] - a[1]); if (!vals.length) continue;
    const li = E('li'), b = E('button', '', f), on = S.open === f; b.type = 'button'; b.setAttribute('aria-expanded', on); b.append(E('span', '', vals.length)); b.onclick = () => { S.open = on ? null : f; fields(); }; li.append(b);
    if (on) { const v = E('div', 'vals'); for (const [x, n] of vals.slice(0, 9)) { const y = E('button'), i = E('i'); y.type = 'button'; y.title = x; i.style.width = n / vals[0][1] * 100 + '%'; y.append(E('span', '', x), E('span', '', n), i); y.onclick = () => plus(f, x); v.append(y); } li.append(v); } box.append(li);
  }
}

/* ---------- the timeline: one lane per value, a mark per event ---------- */
function draw() {
  const src = SRC[S.src], WD = cv.clientWidth; if (!WD || !src.lane) return;
  const css = getComputedStyle(root), seen = {}, col = k => seen[k] || (seen[k] = css.getPropertyValue(k).trim());
  const timed = src.rows.filter(r => r.t != null), narrow = WD < 560, lab = narrow ? 112 : 128, lanes = new Map(), hot = new Set(), chosen = S.pick[S.src], some = S.shown.length < src.rows.length;
  for (const r of timed) { if (!lanes.has(r[src.lane])) lanes.set(r[src.lane], 0); if (S.hit.has(r)) hot.add(r[src.lane]); }
  const names = [...lanes.keys()]; if (S.src === 'case') names.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })); names.forEach((n, i) => lanes.set(n, i * src.lh + src.lh / 2 + 2));
  const H = Math.max(110, names.length * src.lh + 26), dpr = Math.min(2, devicePixelRatio || 1); cv.style.height = H + 'px'; cv.width = WD * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const end = S.src === 'live' ? Math.max(60, (Date.now() - t0) / 1000) : 0, [a, b] = src.range || [0, end], X = t => lab + (t - a) / (b - a) * (WD - lab - 14), step = (src.step || Math.ceil(end / 60) * 10) * (narrow && S.src === 'case' ? 2 : 1);
  L = { a, b, WD, inv: x => a + (x - lab) / (WD - lab - 14) * (b - a), pts: [] };
  g.font = '12px "IBM Plex Mono",monospace'; g.textBaseline = 'middle';
  for (let t = a; t <= b; t += step) { g.fillStyle = col('--line'); g.fillRect(Math.round(X(t)), 0, 1, H - 20); g.fillStyle = col('--dim'); g.textAlign = t === a ? 'left' : t + step / 2 > b ? 'right' : 'center'; g.fillText(src.tick(t), X(t), H - 9); }
  g.textAlign = 'right';
  for (const [v, y] of lanes) { g.fillStyle = col('--raise-2'); g.fillRect(lab, y + src.lh / 2 - 1, WD - lab - 14, 1); g.fillStyle = col(hot.has(v) ? '--text' : '--dim'); g.fillText(v.length > 15 ? v.slice(0, 14) + '\u2026' : v, lab - 10, y); }
  for (const pass of [false, true]) for (const r of timed) {
    if (S.hit.has(r) !== pass) continue; const y = lanes.get(r[src.lane]), x = X(r.t); g.globalAlpha = pass ? (some ? 1 : .85) : .16; g.fillStyle = col('--c' + (src.color[r[src.key]] ?? 6));
    if (r.t2 != null) {
      const w = Math.max(6, X(r.t2) - x - 2); g.fillRect(x, y - 8, w, 16); L.pts.push([x, x + w, y, r]);
      if (w > 90) { g.save(); g.beginPath(); g.rect(x, y - 8, w - 6, 16); g.clip(); g.fillStyle = col('--night'); g.textAlign = 'left'; g.font = '600 12px "IBM Plex Sans","IBM Plex Sans Arabic",sans-serif'; g.fillText(r.title, x + 7, y + 1); g.restore(); }
    } else { g.fillRect(x - 1.25, y - 5.5, 2.5, 11); L.pts.push([x - 2, x + 2, y, r]); }
  }
  g.globalAlpha = 1;
  if (chosen && chosen.t != null && lanes.has(chosen[src.lane])) { const x = X(chosen.t); g.strokeStyle = col('--text'); g.lineWidth = 1.5; g.globalAlpha = .45; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - 20); g.stroke(); g.globalAlpha = 1; g.strokeRect(x - 5, lanes.get(chosen[src.lane]) - 8.5, 10, 17); }
  if (S.brush) { const [p, q] = S.brush; g.fillStyle = col('--c1'); g.globalAlpha = .2; g.fillRect(Math.min(p, q), 0, Math.abs(q - p), H - 20); g.globalAlpha = 1; }
}
const near = e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, bd = 14; for (const [p, q, ly, r] of L ? L.pts : []) { if (Math.abs(ly - y) > 11) continue; const d = x < p ? p - x : x > q ? x - q : 0; if (d < bd || (d === bd && S.hit.has(r))) { bd = d; best = r; } } return { x, y, r: best }; };
let from = null;
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && S.src === 'case') { from = near(e).x; cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointermove', e => {
  const n = near(e), tip = $('tip'); if (from != null && Math.abs(n.x - from) > 5) { S.brush = [from, n.x]; tip.hidden = true; draw(); return; }
  tip.hidden = !n.r || e.pointerType !== 'mouse'; if (n.r) { tip.textContent = (n.r.time || '') + '  ' + n.r.title; tip.style.left = Math.max(0, Math.min(n.x + 12, L.WD - tip.offsetWidth - 14)) + 'px'; tip.style.top = n.y + 18 + 'px'; }
});
cv.addEventListener('pointerleave', () => { $('tip').hidden = true; });
cv.addEventListener('pointercancel', () => { from = null; S.brush = null; draw(); });
cv.addEventListener('pointerup', e => {
  const n = near(e); from = null;
  if (S.brush) { const [p, q] = S.brush.map(x => clock(Math.max(L.a, Math.min(L.b, L.inv(x))))).sort(); S.brush = null; set((input.value.split('|')[0].replace(/\s*time[<>]=\S+/g, '').trim() + ' time>=' + p + ' time<=' + q).trim()); return; }
  if (!n.r) return; if (!S.hit.has(n.r) || !S.order || !S.order.includes(n.r)) set(''); if (S.order.indexOf(n.r) >= S.max) { S.max = S.order.indexOf(n.r) + 50; list(); } pick(n.r, true);
});

/* ---------- the server's side: answers, flags, names ---------- */
function send(url, body) {
  return fetch(TOR.apiBase() + url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identity: TOR.identity(), ...body }) } : { headers: { 'X-TOR-Identity': TOR.identity() } })
    .then(r => r.json().then(d => ({ ok: r.ok, code: r.status, ...d })), () => ({ ok: false, code: 0 })).catch(() => ({ ok: false, code: 0 }));
}
const trouble = d => (d.code === 429 ? W('Too many tries. Wait a minute, then try again.', 'محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.') : d.error === 'player_disabled' ? W('This browser has been blocked from submitting.', 'هذا المتصفح ممنوع من الإرسال.') : W('The server could not be reached. Try again in a moment.', 'تعذر الوصول إلى الخادم. حاول بعد قليل.'));
function got(d) {
  if (!d || !d.board) return; S.hunt = d;
  const r = SRC.record.rows.find(x => x.source === 'DEPI R3' && x.type === 'role'); if (r && !r.slack) { r.slack = d.slack; prep(r, 'record'); if (S.src === 'record' && S.pick.record === r) hex(r); }
  board(); if (S.src === 'case') rail();
}
function flag(value, say) {
  say('', W('Checking.', 'جاري التحقق.'));
  return send('/api/hunt', { flag: value }).then(d => {
    if (!d.ok) return say('bad', trouble(d)); if (d.status === 'wrong') { log('flag', W('Submitted a flag: wrong', 'أرسل فلاج: خطأ'), { result: 'wrong' }); return say('bad', W('Not a flag on this site. Check the case and the characters.', 'ليس فلاج من هذا الموقع. راجع الحروف وحالتها.')); }
    got(d); if (d.status === 'correct') log('flag', W('Submitted a flag: right', 'أرسل فلاج: صح'), { result: 'right' });
    const n = d.found.length + W(' of ', ' من ') + d.total; say('ok', d.status === 'already' ? W('You already have this one. Found: ', 'هذا عندك بالفعل. وجدت: ') + n + '.' : W('Correct. Found: ', 'صح. وجدت: ') + n + '. ' + (d.named ? '' : W('Leave your name below the console.', 'اكتب اسمك أسفل الشاشة.')));
  });
}
function nameForm() {
  const f = E('form', 'inline'), i = E('input'), b = E('button', 'btn', W('Record my name', 'سجّل اسمي')), m = E('p', 'res'); i.maxLength = 50; i.autocomplete = 'nickname'; i.placeholder = W('Name or handle', 'الاسم أو اللقب'); i.setAttribute('aria-label', i.placeholder); m.setAttribute('role', 'status'); f.append(i, b, m);
  f.onsubmit = e => { e.preventDefault(); const v = i.value.trim(); if (!v) { m.className = 'res no'; m.textContent = W('Type a name first.', 'اكتب اسمًا أولًا.'); return; } send('/api/hunt/name', { name: v }).then(d => { if (d.ok) got(d); else { m.className = 'res no'; m.textContent = d.error === 'name_required' ? W('That name cannot be used. Links are removed.', 'لا يمكن استخدام هذا الاسم. الروابط تُحذف.') : trouble(d); } }); };
  return f;
}
const day = ts => { const d = new Date(ts); return isNaN(d) ? '' : d.toLocaleDateString(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
function board() {
  const h = S.hunt, box = $('board-solved'), who = $('board-hunters'), mine = $('board-you'); if (!h) return;
  const fill = (el, rows, empty, side) => { el.replaceChildren(); if (!rows.length) { el.append(E('p', 'soft', empty)); return; } const ol = E('ol', 'names'); for (const r of rows.slice(0, 10)) { const li = E('li'); li.append(E('b', '', r.name), E('span', '', side(r))); ol.append(li); } el.append(ol); };
  fill(box, h.board.solved, W('Nobody has closed it yet. The first name goes here.', 'لم يغلقها أحد بعد. أول اسم سيظهر هنا.'), r => day(r.ts));
  fill(who, h.board.hunters, W('Nobody has recorded one yet.', 'لم يسجّل أحد شيئًا بعد.'), r => r.found + W(' of ', ' من ') + h.total);
  mine.replaceChildren(); if (h.found.length || h.caseDone) { mine.append(E('p', '', W('You have found ' + h.found.length + ' of ' + h.total + ' flags' + (h.caseDone ? ' and closed case 001.' : '.'), 'وجدت ' + h.found.length + ' من ' + h.total + ' فلاجات' + (h.caseDone ? ' وأغلقت القضية 001.' : '.')) + (h.named ? W(' Recorded as ' + h.name + '.', ' مسجّل باسم ' + h.name + '.') : ''))); if (!h.named) mine.append(nameForm()); }
}

/* ---------- the side column ---------- */
const ASK = [['Two addresses scanned the site for hidden pages. One had permission. Which one did not?', 'عنوانان فحصا الموقع بحثًا عن صفحات مخفية، وأحدهما مصرّح له. ما العنوان غير المصرّح له؟'],
  ['Which account did the intruder get into?', 'ما الحساب الذي دخل به المهاجم؟'], ['Which uploaded file ran their commands? Give its name.', 'ما الملف المرفوع الذي نفّذ أوامره؟ اكتب اسمه.'],
  ['Which file keeps starting their script, even with the web shell deleted?', 'ما الملف الذي يعيد تشغيل السكربت حتى بعد حذف الـ web shell؟'], ['Which address received the stolen orders?', 'ما العنوان الذي استقبل بيانات الطلبات المسروقة؟']];
function rail() {
  const box = $('rail'), typed = {}; for (const i of box.querySelectorAll('.qs input')) typed[i.id] = i.value; const active = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : ''; box.replaceChildren();
  if (S.src === 'case') {
    const h = S.hunt || { answers: {} }; box.append(E('h2', '', W('A web server, one night', 'خادم ويب، ليلة واحدة')), E('p', '', W('The order portal of a freight company was broken into between 02:00 and 04:30. These are its logs. Work out what happened.', 'بوابة طلبات شركة شحن اختُرقت بين 02:00 و04:30. هذه سجلاتها. اكتشف ما حصل.')));
    if (h.caseDone) { const r = E('div', 'report'); r.append(E('h3', '', W('Case closed', 'القضية أُغلقت')), E('p', '', W('Scan, password guessing, web shell, cron job, theft. You have the whole chain.', 'فحص، تخمين كلمات مرور، web shell، مهمة cron، سرقة. معك السلسلة كاملة.'))); r.append(h.named ? E('p', 'soft', W('Recorded as ' + h.name + '.', 'مسجّل باسم ' + h.name + '.')) : nameForm()); box.append(r); }
    const ol = E('ol', 'qs'); ASK.forEach((k, i) => {
      const li = E('li'), done = h.answers[i];
      if (done) li.append(E('p', '', W(...k)), E('div', 'done', done.text), E('div', 'why', text(done.why) + ' ATT&CK ' + done.attack + ', ' + done.name + '.'));
      else {
        const l = E('label', '', W(...k)), f = E('form', 'inline'), a = E('input'), b = E('button', 'plain', W('Check', 'تحقق')), res = E('p', 'res no'); a.id = 'answer-' + i; l.htmlFor = a.id; a.dir = 'ltr'; a.maxLength = 120; a.autocomplete = 'off'; a.spellcheck = false; a.autocapitalize = 'off'; a.value = typed[a.id] || ''; res.setAttribute('role', 'status'); f.append(a, b);
        f.onsubmit = e => {
          e.preventDefault(); const v = a.value.trim(); if (!v) { res.textContent = W('Type an answer first.', 'اكتب إجابة أولًا.'); return; } b.disabled = true;
          send('/api/case', { question: i, answer: v }).then(d => {
            b.disabled = false; if (!d.ok) { res.textContent = trouble(d); return; } const ok = d.status === 'correct'; log('answer', W('Answered question ' + (i + 1) + ': ' + (ok ? 'right' : 'wrong'), 'أجاب السؤال ' + (i + 1) + ': ' + (ok ? 'صح' : 'خطأ')), { text: v, result: ok ? 'right' : 'wrong' });
            if (ok) { got(d); const nx = $('rail').querySelector('.qs input'); if (nx) nx.focus({ preventScroll: true }); } else res.textContent = W('Not this one. Look at what happened just before and after it.', 'ليست هذه. انظر لما حصل قبلها وبعدها مباشرة.');
          });
        }; li.append(l, f, res);
      } ol.append(li);
    });
    box.append(ol, E('p', 'soft', W('Drag across the timeline to zoom into a period. The company, people and addresses are invented.', 'اسحب على الخط الزمني لتكبير فترة. الشركة والأشخاص والعناوين من الخيال.')));
    if (active && $(active)) $(active).focus({ preventScroll: true });
  } else if (S.src === 'live') {
    box.append(E('h2', '', W('You are being logged', 'أنت تحت المراقبة')), E('p', '', W('What you do in this console becomes an event, and these rules watch it. Try to set one off.', 'ما تفعله في هذه الشاشة يصبح حدثًا، وهذه القواعد تراقبه. جرّب أن تشغّل واحدة.')), E('p', 'soft', W('This log stays in your tab. Only the answers and flags you submit go to the server.', 'هذا السجل يبقى في متصفحك. لا يصل للخادم سوى الإجابات والفلاجات التي ترسلها.')));
    for (const r of RULES) { const n = fired[r.id] || 0, d = E('div', 'rule' + (n ? ' hot' : '')), h = E('h3', '', W(r.title, r.a)), det = E('details'), pre = E('pre', '', 'title: ' + r.title + '\nlevel: ' + r.level + (r.attack ? '\ntags:\n - attack.' + r.attack.toLowerCase() : '') + '\ndetection:\n selection:\n  ' + r.sel); h.append(E('span', '', n ? W('fired ', 'اشتغلت ') + n : W('quiet', 'هادئة'))); det.append(E('summary', '', W('Read the rule', 'اقرأ القاعدة')), pre); d.append(h, det); box.append(d); }
  } else if (S.src === 'published') {
    box.append(E('h2', '', W('Published here', 'المنشور هنا')), E('p', '', W('Challenges with evidence files, investigations and writeups. Pick a row and open it.', 'تحديات بملفات أدلة وتحقيقات وشروحات. اختر صفًا وافتحه.')), E('p', 'soft', W('Solves on challenges are recorded with your name and the time.', 'حل التحديات يُسجّل باسمك وبالتوقيت.')));
  } else {
    box.append(E('h2', '', W('Who is behind this', 'من وراء هذا الموقع')), E('p', '', W('I work in digital forensics and incident response, and I study petrochemical engineering. I am heading for OT/ICS security: the systems that run oil, gas and petrochemical plants.', 'أعمل في التحقيق الجنائي الرقمي والاستجابة للحوادث، وأدرس هندسة البتروكيماويات. وجهتي أمن OT/ICS: الأنظمة التي تشغّل منشآت البترول والغاز والبتروكيماويات.')), E('p', '', W('The bars show where I worked and when. Rankings, projects and certifications are in the list.', 'الأعمدة تعرض أين عملت ومتى. النتائج والمشاريع والشهادات في القائمة.')));
    const a = E('a', 'btn', W('Read the full page', 'اقرأ الصفحة كاملة')); a.href = ar ? 'about-ar.html' : 'about-en.html'; box.append(a);
  }
}

/* ---------- wiring ---------- */
const barSay = (c, m) => { $('bar').className = 'qbar ' + c; $('msg').textContent = m; };
input.addEventListener('input', () => { S.max = 300; run(true); note(); });
$('bar').addEventListener('submit', e => { e.preventDefault(); const v = input.value.trim(); if (/^TOR\{/i.test(v)) flag(v, barSay); else { run(true); note(); } });
$('clear').onclick = () => { set(''); input.focus(); };
$('flag-try').addEventListener('submit', e => { e.preventDefault(); const i = $('flag-try-input'), m = $('flag-try-msg'), v = i.value.trim(); if (v) flag(v, (c, x) => { m.className = 'res ' + (c === 'bad' ? 'no' : c); m.textContent = x; }); });
addEventListener('keydown', e => {
  const a = document.activeElement; if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { e.preventDefault(); input.focus(); return; }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && a.tagName === 'TR' && S.order) { e.preventDefault(); const r = S.order[S.order.indexOf(S.pick[S.src]) + (e.key === 'ArrowDown' ? 1 : -1)]; if (r && r.tr) pick(r, true); }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && a.getAttribute('role') === 'tab') { const n = KINDS[(KINDS.indexOf(S.src) + ((e.key === 'ArrowRight') !== ar ? 1 : KINDS.length - 1)) % KINDS.length]; go(n); $('tab-' + n).focus(); }
});
document.addEventListener('copy', () => { const s = String(getSelection()); if (s) log('copy', W('Copied ' + s.length + ' characters', 'نسخ ' + s.length + ' حرفًا'), { length: String(s.length) }); });
document.addEventListener('visibilitychange', () => log(document.hidden ? 'away' : 'back', document.hidden ? W('Left this tab', 'ترك التبويب') : W('Came back', 'عاد')));
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { draw(); if (S.pick[S.src]) hex(S.pick[S.src]); }, 100); });
new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['class'] });
setInterval(() => { if (S.src === 'live' && !document.hidden) draw(); }, 1000);
function fromHash(first) {
  const m = /^#(\w+)(?:=(.*))?$/.exec(location.hash), known = m && KINDS.includes(m[1]); if (!first && !known) return; let q = '';
  try { q = known && m[2] ? decodeURIComponent(m[2]) : ''; } catch (e) { /* a damaged link opens without a filter */ } go(known ? m[1] : 'case', q);
}
addEventListener('hashchange', () => fromHash(false));
const n = navigator; let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* none */ }
badge(); fromHash(true);
log('visit', W('Arrived on this page', 'وصل إلى الصفحة'), { agent: n.userAgent, language: n.language, timezone: tz, screen: screen.width + 'x' + screen.height, referrer: document.referrer || 'none', webdriver: String(!!n.webdriver) });
fetch('case-001.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(rows => { SRC.case.rows = rows.map(r => prep({ ...r, time: clock(r.t) }, 'case')); }).catch(() => { S.fail = true; }).then(() => { if (S.src === 'case') run(false); });
send('/api/hunt').then(got);
if (document.fonts) document.fonts.ready.then(draw);
})();
