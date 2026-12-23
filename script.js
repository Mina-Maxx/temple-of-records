// The Temple of Records — interactions + content rendering + CTF flag service client
// All content rendering is local: content.js defaults + this browser's localStorage overrides.
// Flag verification and solve records live ONLY on the lightweight local server (server/server.js);
// no expected flag or hash ever appears in client files.

// ---------- shared content library ----------
window.TOR = (function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function fieldOverrides() {
    try { return JSON.parse(localStorage.getItem('tor-content') || '{}'); } catch (e) { return {}; }
  }
  function getCollections() {
    if (/^https?:$/.test(location.protocol)) return SITE_COLLECTIONS;
    try {
      var raw = localStorage.getItem('tor-collections');
      if (raw) {
        var c = JSON.parse(raw);
        if (c && Array.isArray(c.articles) && Array.isArray(c.challenges)) return c;
      }
    } catch (e) {}
    return SITE_COLLECTIONS;
  }
  function find(kind, id) {
    var list = getCollections()[kind] || [];
    for (var i = 0; i < list.length; i++) if ((list[i].id === id || list[i].slug && (list[i].slug.ar===id || list[i].slug.en===id)) && !list[i].hidden) return list[i];
    return null;
  }
  function visible(kind) {
    return (getCollections()[kind] || []).filter(function (x) { return !x.hidden; });
  }
  function setImgSrc(im, src) {
    if (!im || !src) return;
    im.src = src;
    if (im.parentNode && im.parentNode.tagName === 'PICTURE') {
      im.parentNode.querySelectorAll('source').forEach(function (s) { s.remove(); });
    }
  }
  function imgOk(src) {
    return typeof src === 'string' &&
      (/^assets\/[A-Za-z0-9._-]+$/.test(src) || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src));
  }
  function urlOk(u) { return typeof u === 'string' && /^https:\/\/.+\..+/.test(u); }
  function param(name) {
    try { return new URLSearchParams(location.search).get(name) || ''; } catch (e) { return ''; }
  }
  // anonymous player identity: random 128-bit token, this browser only
  var memoryId = '';   // used when the browser blocks storage, so one visit still keeps one identity
  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key) || '';
      localStorage.setItem(key, value);
    } catch (e) { /* storage blocked */ }
    return value === undefined ? '' : value;
  }
  function identity() {
    var id = store('tor-identity') || memoryId;
    if (!id || !/^[a-f0-9]{32}$/.test(id)) {
      var b = new Uint8Array(16);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(b) : b.forEach(function (_, i) { b[i] = Math.floor(Math.random() * 256); });
      id = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      memoryId = id; store('tor-identity', id);
    }
    return id;
  }
  function apiBase() {
    if (/^https?:$/.test(location.protocol)) return location.origin;
    return 'http://127.0.0.1:8000'; // file:// preview talks to the local demo server
  }
  function localSolves() {
    try { return JSON.parse(localStorage.getItem('tor-solves') || '[]'); } catch (e) { return []; }
  }
  function markLocalSolve(id) {
    var s = localSolves();
    if (s.indexOf(id) === -1) { s.push(id); try { localStorage.setItem('tor-solves', JSON.stringify(s)); } catch (e) {} }
  }
  var PLACEHOLDER_MARKERS = ['to be added', 'تُضاف لاحقًا', 'يُضاف لاحقًا', 'تُضافان لاحقًا', 'يُضافان لاحقًا', 'placeholder', 'fabricated', 'أماكن مؤقتة'];
  function isPlaceholder(str) {
    if (typeof str !== 'string' || !str.trim()) return false;
    var low = str.toLowerCase();
    for (var i = 0; i < PLACEHOLDER_MARKERS.length; i++) {
      if (low.indexOf(PLACEHOLDER_MARKERS[i].toLowerCase()) !== -1) return true;
    }
    return false;
  }
  return { esc: esc, fieldOverrides: fieldOverrides, getCollections: getCollections,
           find: find, visible: visible, imgOk: imgOk, urlOk: urlOk, param: param,
           identity: identity, apiBase: apiBase, localSolves: localSolves, markLocalSolve: markLocalSolve,
           setImgSrc: setImgSrc, isPlaceholder: isPlaceholder, store: store };
})();

// ---------- collection renderers ----------
(function () {
  var body = document.body;
  if (!body) return;
  var page = body.getAttribute('data-page') || '';
  var arabicOff = (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG && SITE_CONFIG.arabic === false);
  var lang = arabicOff ? 'en' : (/-ar$/.test(page) ? 'ar' : 'en');
  var L = function (obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    if (arabicOff) return obj.en || '';
    return obj[lang] || obj.ar || obj.en || '';
  };
  var copyLabel = lang === 'ar' ? 'نسخ' : 'Copy';
  var copiedLabel = lang === 'ar' ? 'اتنسخ ✓' : 'Copied ✓';
  var T = {
    challenge: lang === 'ar' ? 'تحدي' : 'Challenge',
    article: lang === 'ar' ? 'رايتب' : 'Writeup',
    category: lang === 'ar' ? 'التصنيف' : 'Category',
    difficulty: lang === 'ar' ? 'الصعوبة' : 'Difficulty',
    time: lang === 'ar' ? 'الوقت المقدّر' : 'Est. time',
    availability: lang === 'ar' ? 'الحالة' : 'Status',
    open: lang === 'ar' ? 'متاح' : 'Available',
    soon: lang === 'ar' ? 'قريبًا' : 'Coming soon',
    evidence: lang === 'ar' ? 'الأدلة' : 'Evidence',
    file: lang === 'ar' ? 'ملف' : 'file',
    files: lang === 'ar' ? 'ملفات' : 'files',
    solved: lang === 'ar' ? 'محلول ✓' : 'Solved ✓',
    unsolved: lang === 'ar' ? 'غير محلول' : 'Unsolved',
    noDate: ''
  };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function toArDigits(s) { return String(s).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function num(s) { return lang === 'ar' ? toArDigits(s) : String(s); }

  function renderInlineMd(parent, text) {
    var s = String(text == null ? '' : text);
    var re = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]]+\]\(https:\/\/[^)\s]+\))/g;
    var last = 0, m;
    while ((m = re.exec(s)) !== null) {
      if (m.index > last) parent.appendChild(document.createTextNode(s.slice(last, m.index)));
      var tok = m[0];
      if (tok.slice(0, 2) === '**') {
        var b = document.createElement('strong'); b.textContent = tok.slice(2, -2); parent.appendChild(b);
      } else if (tok.charAt(0) === '*') {
        var em = document.createElement('em'); em.textContent = tok.slice(1, -1); parent.appendChild(em);
      } else if (tok.charAt(0) === '`') {
        var cd = document.createElement('code'); cd.className = 'inline-code'; cd.textContent = tok.slice(1, -1); parent.appendChild(cd);
      } else if (tok.charAt(0) === '[') {
        var mid = tok.indexOf('](');
        var label = tok.slice(1, mid), href = tok.slice(mid + 2, -1);
        if (TOR.urlOk(href)) {
          var a = document.createElement('a'); a.textContent = label; a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
          parent.appendChild(a);
        } else {
          parent.appendChild(document.createTextNode(tok));
        }
      }
      last = re.lastIndex;
    }
    if (last < s.length) parent.appendChild(document.createTextNode(s.slice(last)));
    return parent;
  }

  function renderSection(sec, idx, counter) {
    var t = sec.type, node;
    if (t === 'heading') {
      if (sec.level === 3) { node = el('h3', 'sub-h', L(sec)); node.id = 'sec-' + idx; return node; }
      node = el('h2', null, L(sec));
      node.id = 'sec-' + idx;
      counter.headings.push({ id: node.id, text: L(sec) });
      return node;
    }
    if (t === 'paragraph') return renderInlineMd(el('p'), L(sec));
    if(t==='inline_code')return el('code', 'inline-code', L(sec));
    if(t==='link'){if(!TOR.urlOk(sec.url))return null;node=el('p');var a=el('a',null,L(sec)||sec.url);a.href=sec.url;a.target='_blank';a.rel='noopener noreferrer';node.appendChild(a);return node;}
    if (t === 'quote') return renderInlineMd(el('blockquote'), L(sec));
    if (t === 'table') {
      node=el('div','artifacts-wrap'); node.tabIndex=0; var tab=el('table','artifacts');
      var hr=el('tr');(sec.headers||[]).forEach(function(x){hr.appendChild(el('th',null,L(x)))});tab.appendChild(hr);
      (sec.rows||[]).forEach(function(row){var tr=el('tr');row.forEach(function(x){var td=el('td',x&&x.mono?'mono':null);renderInlineMd(td,L(x));tr.appendChild(td)});tab.appendChild(tr)});node.appendChild(tab);return node;
    }
    if (t === 'chips') return el('span', 'chips-inline', L(sec));
    if (t === 'callout') {
      node = el('div', 'callout');
      node.appendChild(el('span', 'callout-title', lang === 'ar' ? sec.title_ar : sec.title_en));
      renderInlineMd(node, L(sec));
      return node;
    }
    if (t === 'code') {
      node = el('div', 'codeblock');
      var head = el('div', 'cb-head');
      head.appendChild(el('span', null, lang === 'ar' ? sec.label_ar : sec.label_en));
      var preId = 'code-' + idx;
      var btn = el('button', 'copy-btn', copyLabel);
      btn.type = 'button';
      btn.setAttribute('data-target', preId);
      btn.setAttribute('data-copied-label', copiedLabel);
      head.appendChild(btn);
      node.appendChild(head);
      var pre = el('pre'); pre.id = preId; pre.tabIndex = 0; pre.textContent = sec.code || '';
      node.appendChild(pre);
      return node;
    }
    if (t === 'list') {
      node = el(sec.ordered ? 'ol' : 'ul');
      (sec.items || []).forEach(function (it) { node.appendChild(renderInlineMd(el('li'), L(it))); });
      return node;
    }
    if (t === 'timeline') {
      node = el('div', 'timeline');
      (sec.rows || []).forEach(function (r) {
        var row = el('div', 'tl-row');
        row.appendChild(el('span', 'tl-t', r.t || ''));
        row.appendChild(el('span', 'tl-x', L(r)));
        node.appendChild(row);
      });
      return node;
    }
    if (t === 'image') {
      node = el('figure', 'fig');
      if (TOR.imgOk(sec.src)) {
        var img = el('img');
        img.src = sec.src;
        img.alt = lang === 'ar' ? (sec.alt_ar || '') : (sec.alt_en || '');
        img.loading = 'lazy';
        node.appendChild(img);
      }
      var cap = lang === 'ar' ? sec.caption_ar : sec.caption_en;
      if (cap) node.appendChild(el('figcaption', null, cap));
      return node;
    }
    return null;
  }

  function buildToc(container, entries) {
    if (!container) return;
    var title = container.querySelector('.toc-title');
    var meta = container.querySelector('.toc-meta');
    container.innerHTML = '';
    if (title) container.appendChild(title);
    entries.forEach(function (x, i) {
      var n = String(i + 1).padStart(2, '0');
      if (lang === 'ar') n = toArDigits(n);
      var a = el('a', null, n + ' · ' + x.text);
      a.href = '#' + x.id;
      container.appendChild(a);
    });
    if (meta) container.appendChild(meta);
  }

  function fillChips(box, chips, isSample, attack) {
    if (!box) return;
    box.innerHTML = '';
    (chips || []).forEach(function (c) {
      var txt = L(c);
      if (!isSample && /playable demo|fabricated|platform test|تجريبي|مُلفّقة|لاختبار المنصة/i.test(txt)) return;
      box.appendChild(el('span', 'chip' + (c.gold ? ' gold' : ''), txt));
    });
    (attack || []).forEach(function (id) {
      if (!/^T\d{4}(\.\d{3})?$/.test(id)) return;
      var a = el('a', 'chip gold', 'ATT&CK ' + id);
      a.href = 'https://attack.mitre.org/techniques/' + id.replace('.', '/') + '/';
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      box.appendChild(a);
    });
  }
  function metaJoin(parts, fallback) {
    var clean = parts.filter(function (x) { return x && String(x).trim(); });
    return clean.length ? clean.join(' · ') : fallback;
  }
  // append a meta line only when it has content (no more "to be added" filler on the public site)
  function addMeta(box, cls, parts, fallback) {
    var m = metaJoin(parts, fallback || '');
    if (m) box.appendChild(el('div', cls, m));
  }
  function solveBadge(id, withUnsolved) {
    var b = el('span', 'solve-badge', '');
    b.setAttribute('data-solve-badge', id);
    b.textContent = withUnsolved ? T.unsolved : '';
    if (!withUnsolved) b.hidden = true;
    return b;
  }

  function formatSolveTime(ts, lang) {
    if (!ts) return { relative: '', full: '', date: '', time: '' };
    var d = new Date(ts);
    if (isNaN(d.getTime())) return { relative: '', full: '', date: '', time: '' };
    var isAr = lang === 'ar';
    var timeStr = d.toLocaleTimeString(isAr ? 'ar-EG-u-nu-latn' : 'en-US', {
      hour: '2-digit', minute: '2-digit', hour12: true
    });
    var now = new Date();
    var sameYear = d.getFullYear() === now.getFullYear();
    var dateStr = d.toLocaleDateString(isAr ? 'ar-EG-u-nu-latn' : 'en-GB',
      sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
    var exactStr = dateStr + ' · ' + timeStr;
    var fullStr = d.toLocaleDateString(isAr ? 'ar-EG-u-nu-latn' : 'en-GB', {
      year: 'numeric', month: 'long', day: 'numeric'
    }) + ' ' + timeStr;

    return {
      relative: exactStr,
      full: fullStr,
      date: dateStr,
      time: timeStr
    };
  }

  function renderChallengeCardSolvers(box, list, cid) {
    if (!box) return;
    box.innerHTML = '';
    var isAr = lang === 'ar';
    var href = (isAr ? 'challenge-ar.html' : 'challenge-en.html') + '?c=' + encodeURIComponent(cid);

    if (!list || !list.length) {
      box.innerHTML = '<div class="rec-solvers-empty"><span>' +
        (isAr ? 'لم يسجّل أحد حلّه بعد.' : 'No solves recorded yet.') +
        '</span></div>';
      return;
    }

    var hdr = el('div', 'rec-solvers-header');
    var lbl = el('span', 'rec-solvers-label', (isAr ? 'تم الحل بواسطة (' : 'Solved by (') + list.length + '):');
    hdr.appendChild(lbl);
    box.appendChild(hdr);

    var pillsBox = el('div', 'rec-solvers-list');
    var maxShow = 6;
    var showList = list.slice(0, maxShow);
    showList.forEach(function (s) {
      var pill = el('span', 'solver-pill');
      var mark = el('span', 'rank', '✓');
      pill.appendChild(mark);
      var name = el('b', 'solver-name', s.name || (isAr ? 'مجهول' : 'Anonymous'));
      pill.appendChild(name);
      if (s.ts) {
        var tInfo = formatSolveTime(s.ts, lang);
        var timeSpan = el('span', 'solver-time', tInfo.relative);
        pill.appendChild(timeSpan);
        pill.title = (isAr ? 'تم الحل في: ' : 'Solved on: ') + tInfo.full;
      }
      pillsBox.appendChild(pill);
    });

    if (list.length > maxShow) {
      var more = el('a', 'solver-pill more', '+' + (list.length - maxShow) + (isAr ? ' آخرين' : ' more'));
      more.href = href;
      pillsBox.appendChild(more);
    }
    box.appendChild(pillsBox);
  }

  // ---------- wide record row (challenge list) ----------
  function challengeRow(c) {
    var card = el('article', 'tablet rec-row');
    card.setAttribute('data-avail', c.availability === 'open' ? 'open' : 'soon');
    var href = (lang === 'ar' ? 'challenge-ar.html' : 'challenge-en.html') + '?c=' + encodeURIComponent(c.id);
    if (TOR.imgOk(c.image)) {
      var a0 = el('a', 'scene-link'); a0.href = href; a0.tabIndex = -1; a0.setAttribute('aria-hidden', 'true');   // the title link below carries the name
      var im = el('img', 'scene'); im.src = c.image; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      a0.appendChild(im); card.appendChild(a0);
    }
    var body = el('div', 'body');
    var labels = el('div', 'labels');
    fillChips(labels, c.chips, !!c.sample);
    labels.appendChild(el('span', 'chip' + (c.availability === 'open' ? ' gold' : ''), c.availability === 'open' ? T.open : T.soon));
    labels.appendChild(solveBadge(c.id, true));
    body.appendChild(labels);
    var h3 = el('h3'); if (/^challenges/.test(page)) h3.setAttribute('aria-level', '2');
    var link = el('a', null, L(c.title)); link.href = href;
    h3.appendChild(link); body.appendChild(h3);
    if (L(c.excerpt)) body.appendChild(el('p', 'rec-ex', L(c.excerpt)));
    addMeta(body, 'rec-meta', [L(c.category), L(c.difficulty), L(c.est_time),
      (c.artifacts || []).length ? num((c.artifacts || []).length) + ' ' + (c.artifacts.length === 1 ? T.file : T.files) : ''],
      '');

    var solversBox = el('div', 'rec-solvers');
    solversBox.setAttribute('data-solvers-challenge', c.id);
    solversBox.setAttribute('data-solvers-avail', c.availability);
    if (c.availability === 'open') {
      solversBox.innerHTML = '<div class="rec-solvers-header"><span class="rec-solvers-label">' +
        (lang === 'ar' ? 'تم الحل بواسطة:' : 'Solved by:') +
        '</span></div><div class="rec-solvers-list"><span class="solver-pill skeleton-pulse" style="width:110px;height:24px;">&nbsp;</span><span class="solver-pill skeleton-pulse" style="width:80px;height:24px;">&nbsp;</span></div>';
    } else {
      solversBox.innerHTML = '<div class="rec-solvers-empty soon"><span>' + (lang === 'ar' ? 'قيد التجهيز' : 'In preparation') + '</span></div>';
    }
    body.appendChild(solversBox);

    card.appendChild(body);
    return card;
  }

  // intro line, filter bar and end-of-list note around a list
  // A detail page opened without a public record: name the page, hide the empty contents panel.
  function missingRecord(box, title, text, art) {
    if (box) box.appendChild(emptyState(title, text, art));
    var h1 = document.getElementById('item-title'); if (h1) h1.textContent = title;
    var cur = document.getElementById('crumb-cur'); if (cur) cur.textContent = lang === 'ar' ? 'غير متاح' : 'Unavailable';
    var toc = document.getElementById('toc');
    if (toc) { toc.style.display = 'none'; if (toc.parentNode) toc.parentNode.style.gridTemplateColumns = '1fr'; }
  }
  // Shown wherever a collection has no public records yet.
  function emptyState(title, text, art) {
    var ar = lang === 'ar';
    var d = el('div', 'empty-state');
    if (art) { var ob = el('span', 'obj'); ob.setAttribute('data-obj', art); var oi = el('img'); oi.src = 'assets/obj-' + art + '-still.webp'; oi.alt = ''; ob.appendChild(oi); d.appendChild(ob); }
    d.appendChild(el('h2', '', title));
    d.appendChild(el('p', '', text));
    var row = el('div', 'empty-links');
    var a1 = el('a', 'cv-btn', ar ? 'نبذة والسيرة الذاتية' : 'About & CV'); a1.href = ar ? 'about-ar.html' : 'about-en.html';
    var a2 = el('a', 'cv-btn ghost', ar ? 'الرئيسية' : 'Home'); a2.href = ar ? 'index-ar.html' : 'index-en.html';
    row.appendChild(a1); row.appendChild(a2); d.appendChild(row);
    return d;
  }

  function listChrome(box, kind, items) {
    if (!items.length) return;
    var ar = lang === 'ar';
    var intro = el('p', 'list-intro', kind === 'challenges'
      ? (ar ? 'تحديات DFIR تفاعلية مبنية على تحليل الأدلة. اكتب الفلاج وبعدين سجّل اسمك بالتوقيت.' : 'Hands-on DFIR challenges built around real evidence. Submit the flag, then record your name and timestamp.')
      : (ar ? 'رايتبس — شروحات تقنية وحلول التحديات.' : 'Writeups — technical explanations and challenge walkthroughs.'));
    var bar = el('div', 'filter-bar');
    var mode = 'all';
    function btn(key, label) {
      var b = el('button', 'f-btn' + (key === 'all' ? ' on' : ''), label); b.type = 'button'; b.setAttribute('data-f', key);
      b.addEventListener('click', function () {
        mode = key;
        bar.querySelectorAll('.f-btn').forEach(function (x) { x.classList.toggle('on', x === b); });
        if (kind === 'challenges') {
          box.querySelectorAll('.rec-row').forEach(function (r) { r.hidden = !(mode === 'all' || r.getAttribute('data-avail') === mode); });
        } else {
          box.querySelectorAll('.papyrus').forEach(function (r) { r.hidden = !(mode === 'all' || r.getAttribute('data-wtype') === mode); });
        }
      });
      bar.appendChild(b);
    }
    if (kind === 'challenges') {
      btn('all', ar ? 'كل التحديات' : 'All challenges');
      btn('open', ar ? 'متاح' : 'Available');
      btn('soon', ar ? 'قيد التحضير' : 'In preparation');
      bar.appendChild(el('span', 'f-note', ar ? 'التصنيف: التحليل الجنائي الرقمي' : 'Category: digital forensics'));
    } else {
      btn('all', ar ? 'كل الرايتبس' : 'All writeups');
      btn('concept', ar ? 'شروحات تقنية' : 'Explanations');
      btn('walkthrough', ar ? 'حلول التحديات' : 'Challenge solutions');
      bar.appendChild(el('span', 'f-note', (items && items.length) ? num(items.length) + ' ' + (ar ? 'رايتب' : 'writeup(s)') : ''));
    }
    box.parentNode.insertBefore(intro, box);
    box.parentNode.insertBefore(bar, box);
    var end = el('div', 'list-end');
    end.innerHTML = '<span class="obj" data-obj="scarab"><img src="assets/obj-scarab-still.webp" alt="" width="120" height="120"></span>';
    end.appendChild(el('p', null, kind === 'challenges'
      ? (ar ? 'ستجد تحديات أخرى مكانها هنا.' : 'More challenges will find their place here.')
      : (ar ? 'الأرشيف ينتظر السجل التالي.' : 'The archive awaits its next writeup.')));
    box.parentNode.appendChild(end);
  }

  function articleCard(a) {
    var card = el('article', 'papyrus');
    var wtype = a.writeup_type === 'walkthrough' ? 'walkthrough' : 'concept';
    card.setAttribute('data-wtype', wtype);
    var ph = el('div', 'ph');
    ph.appendChild(el('span', null, wtype === 'walkthrough' ? (lang === 'ar' ? 'حل تحدٍّ' : 'Challenge Writeup') : T.article));
    card.appendChild(ph);
    var h3 = el('h3'); if (/^articles/.test(page)) h3.setAttribute('aria-level', '2');
    var link = el('a', null, L(a.title));
    link.href = (lang === 'ar' ? 'article-ar.html' : 'article-en.html') + '?a=' + encodeURIComponent(a.id);
    h3.appendChild(link); card.appendChild(h3);
    card.appendChild(el('p', null, L(a.excerpt)));
    addMeta(card, 'foot', [a.date, (a.tags || []).join(' · ')], '');
    return card;
  }

  // ---------- article detail ----------
  if (page === 'article-ar' || page === 'article-en') {
    var item = (TOR.param('a') || TOR.param('id')) ? TOR.find('articles', TOR.param('a') || TOR.param('id')) : TOR.visible('articles')[0];
    var reader = document.getElementById('reader');
    if (!item) {
      missingRecord(reader, lang === 'ar' ? 'رايتب غير متاح' : 'Writeup unavailable', lang === 'ar' ? 'هذا الرايتب غير منشور حاليًا.' : 'This writeup is not published right now.', 'tablet');
    } else {
      document.title = (L(item.seo_title||{})||L(item.title)) + (lang === 'ar' ? ' · مينا مكس' : ' · Mina Max');
      var md=L(item.meta_description||{});if(md){var mdEl=document.querySelector('meta[name=description]')||document.createElement('meta');mdEl.name='description';mdEl.content=md;document.head.appendChild(mdEl)}
      var cur = document.getElementById('crumb-cur'); if (cur) cur.textContent = L(item.title);
      var ban = document.querySelector('.pagehead .banner');
      if (ban && TOR.imgOk(item.image)) TOR.setImgSrc(ban, item.image);
      var artChips = (item.chips || []).slice();
      if (item.writeup_type === 'walkthrough') {
        artChips.unshift({ ar: 'حل تحدٍّ', en: 'Challenge Writeup', gold: true });
      }
      fillChips(document.getElementById('item-labels'), artChips, !!item.sample, item.attack);
      var h1 = document.getElementById('item-title'); if (h1) h1.textContent = L(item.title);
      var meta = document.getElementById('item-meta');
      if (meta) meta.textContent = metaJoin([item.date, (item.tags || []).join(' · '), item.minutes], '');
      if (item.related_challenge && /^[a-z0-9-]+$/.test(item.related_challenge)) {
        var relBar = el('p', 'muted-note');
        relBar.appendChild(document.createTextNode(lang === 'ar' ? 'التحدي المرتبط: ' : 'Related challenge: '));
        var ra = el('a', null, item.related_challenge);
        ra.href = (lang === 'ar' ? 'challenge-ar.html' : 'challenge-en.html') + '?c=' + encodeURIComponent(item.related_challenge);
        relBar.appendChild(ra);
        reader.appendChild(relBar);
      }
      var counter = { headings: [] };
      (item.sections || []).forEach(function (sec, i) {
        var node = renderSection(sec, i, counter);
        if (node) reader.appendChild(node);
      });
      buildToc(document.getElementById('toc'), counter.headings);
    }
  }

  // ---------- challenge detail ----------
  var currentChallenge = null;
  if (page === 'challenge-ar' || page === 'challenge-en') {
    var ch = (TOR.param('c') || TOR.param('id')) ? TOR.find('challenges', TOR.param('c') || TOR.param('id')) : TOR.visible('challenges')[0];
    currentChallenge = ch;
    if (!ch) {
      var zm0 = document.getElementById('zone-main');
      missingRecord(zm0, lang === 'ar' ? 'تحدٍّ غير متاح' : 'Challenge unavailable', lang === 'ar' ? 'هذا التحدي غير منشور حاليًا.' : 'This challenge is not published right now.', 'anubis');
      ['walkthrough-section','region-repo','region-artifacts','region-hints','region-flag'].forEach(function (id) {
        var x = document.getElementById(id); if (x) x.style.display = 'none';
      });
    } else {
      document.title = L(ch.title) + (lang === 'ar' ? ' · مينا مكس' : ' · Mina Max');
      var cur2 = document.getElementById('crumb-cur'); if (cur2) cur2.textContent = L(ch.title);
      var ban2 = document.querySelector('.pagehead .banner');
      if (ban2 && TOR.imgOk(ch.image)) TOR.setImgSrc(ban2, ch.image);
      fillChips(document.getElementById('item-labels'), ch.chips, !!ch.sample, ch.attack);
      var h1b = document.getElementById('item-title'); if (h1b) h1b.textContent = L(ch.title);
      var meta2 = document.getElementById('item-meta');
      if (meta2) meta2.textContent = metaJoin([L(ch.category), L(ch.difficulty), L(ch.est_time), ch.date], '');
      var counter2 = { headings: [] };
      var main = document.getElementById('zone-main');
      [['scenario','السيناريو','Scenario'],['objectives','أهداف التحقيق','Investigation objectives'],['required_skills','المهارات المطلوبة','Required skills'],['tools','الأدوات المطلوبة','Tools required'],['instructions','التعليمات','Instructions']].forEach(function(x){var text=L(ch[x[0]]||{});if(text&&main){var h=el('h2',null,lang==='ar'?x[1]:x[2]);h.id='brief-'+x[0];main.appendChild(h);main.appendChild(el('p',null,text));counter2.headings.push({id:h.id,text:h.textContent})}});
      var sol = document.getElementById('zone-solution');
      var firstSolHeading = null;
      var solCounter = { headings: [] };
      (ch.sections || []).forEach(function (sec, i) {
        var node = renderSection(sec, i, sec.zone === 'solution' ? solCounter : counter2);
        if (!node) return;
        if (sec.zone === 'solution') {
          if (!firstSolHeading && sec.type === 'heading') { node.setAttribute('tabindex', '-1'); firstSolHeading = node; }
          if (sol) sol.appendChild(node);
        } else if (main) main.appendChild(node);
      });

      // --- evidence repository (repo link) ---
      var repoBox = document.getElementById('repo-body');
      if (repoBox) {
        if (ch.repo && TOR.urlOk(ch.repo.url)) {
          var repoA = el('a', 'repo-link', (lang === 'ar' ? ch.repo.label_ar : ch.repo.label_en) || 'Repository');
          repoA.href = ch.repo.url; repoA.target = '_blank'; repoA.rel = 'noopener noreferrer';
          repoBox.appendChild(repoA);
        } else {
          var rrBox = document.getElementById('region-repo'); if (rrBox) rrBox.style.display = 'none';
        }
      }

      // --- artifacts table ---
      var artBox = document.getElementById('artifacts-body');
      if (artBox) {
        var arts = ch.artifacts || [];
        if (!arts.length) {
          var raBox = document.getElementById('region-artifacts'); if (raBox) raBox.style.display = 'none';
        } else {
          var tbl = el('table', 'artifacts');
          var trh = el('tr');
          [lang === 'ar' ? 'الملف' : 'File', lang === 'ar' ? 'النوع' : 'Type',
           lang === 'ar' ? 'الحجم' : 'Size', 'SHA-256', lang === 'ar' ? 'الوصف' : 'Description',
           lang === 'ar' ? 'التحميل' : 'Download'].forEach(function (h) { var th = el('th', null, h); th.setAttribute('scope', 'col'); trh.appendChild(th); });
          tbl.appendChild(trh);
          arts.forEach(function (a) {
            var tr = el('tr');
            tr.appendChild(el('td', 'mono', a.name || ''));
            tr.appendChild(el('td', 'mono', a.type || ''));
            tr.appendChild(el('td', 'mono', a.size || ''));
            var tdS = el('td', 'mono sha'); tdS.textContent = a.sha256 || ''; tdS.title = a.sha256 || ''; tr.appendChild(tdS);
            tr.appendChild(el('td', null, lang === 'ar' ? a.desc_ar : a.desc_en));
            var tdD = el('td', 'dl');
            if (a.status === 'unavailable' || a.status === 'planned') {
              tdD.appendChild(el('span', 'muted-note', a.status === 'planned' ? (lang === 'ar' ? 'مخطَّط، غير متاح بعد' : 'Planned, not available yet') : (lang === 'ar' ? 'غير متاح حاليًا' : 'Currently unavailable')));
            } else if (TOR.urlOk(a.url)) {
              var dl = el('a', 'btn-mini', lang === 'ar' ? 'تحميل' : 'Download');
              dl.href = a.url; dl.target = '_blank'; dl.rel = 'noopener noreferrer';
              tdD.appendChild(dl);
              if (TOR.urlOk(a.mirror)) {
                var mr = el('a', 'btn-mini ghost', lang === 'ar' ? 'مرآة' : 'Mirror');
                mr.href = a.mirror; mr.target = '_blank'; mr.rel = 'noopener noreferrer';
                tdD.appendChild(mr);
              }
            } else {
              tdD.appendChild(el('span', 'muted-note', '—'));
            }
            tr.appendChild(tdD);
            tbl.appendChild(tr);
          });
          var awrap = el('div', 'artifacts-wrap'); awrap.tabIndex = 0;
          awrap.appendChild(tbl);
          artBox.appendChild(awrap);
          artBox.appendChild(el('p', 'muted-note', lang === 'ar'
            ? 'الروابط خارجية يوفّرها صاحب التحدي (https فقط)، وبيانات الحجم والتكامل كما وردت منه. لا تُستضاف ملفات الأدلة على هذا الخادم.'
            : 'Links are external, supplied by the challenge author (https only); size and checksum metadata as provided. Evidence files are not hosted on this server.'));
        }
      }

      // --- hints ---
      var hintBox = document.getElementById('hints-body');
      if (hintBox) {
        var hints = ch.hints || [];
        if (!hints.length) {
          hintBox.appendChild(el('p', 'muted-note', lang === 'ar' ? 'لا تلميحات لهذا التحدي.' : 'No hints for this challenge.'));
        } else {
          hints.forEach(function (h, i) {
            var d = el('details', 'hint');
            d.appendChild(el('summary', null, (lang === 'ar' ? 'تلميح ' : 'Hint ') + num(i + 1)));
            d.appendChild(el('p', null, L(h)));
            hintBox.appendChild(d);
          });
        }
      }

      // --- flag form meta ---
      var fmt = document.getElementById('flag-format');
      if (fmt && ch.flag) fmt.textContent = lang === 'ar' ? ch.flag.format_ar : ch.flag.format_en;

      // --- TOC ---
      var tocEntries = counter2.headings.slice();
      if ((ch.artifacts || []).length) tocEntries.push({ id: 'region-artifacts', text: lang === 'ar' ? 'مستودع الأدلة' : 'Evidence repository' });
      tocEntries.push({ id: 'region-hints', text: lang === 'ar' ? 'التلميحات' : 'Hints' });
      tocEntries.push({ id: 'region-flag', text: lang === 'ar' ? 'تسليم الفلاج' : 'Flag submission' });
      tocEntries.push({ id: 'walkthrough-section', text: lang === 'ar' ? 'الحل' : 'Walkthrough' });
      buildToc(document.getElementById('toc'), tocEntries);
      var tocMeta = document.querySelector('#toc .toc-meta span:last-child');
      if (tocMeta) { if (L(ch.difficulty)) tocMeta.textContent = (lang === 'ar' ? 'الصعوبة: ' : 'Difficulty: ') + L(ch.difficulty); else tocMeta.parentNode.style.display = 'none'; }
    }
  }

  // ---------- investigations (public case files; opt-in via visibility = public) ----------
  T.investigation = lang === 'ar' ? 'ملف تحقيق' : 'Case file';
  function invStatus(st) {
    if (st === 'open') return lang === 'ar' ? 'مفتوح' : 'Open';
    if (st === 'closed') return lang === 'ar' ? 'مغلق' : 'Closed';
    return '';
  }
  function invCard(it) {
    var card = el('article', 'papyrus');
    var ph = el('div', 'ph'); ph.appendChild(el('span', null, T.investigation)); card.appendChild(ph);
    var h3 = el('h3'); if (/^investigations/.test(page)) h3.setAttribute('aria-level', '2');
    var link = el('a', null, L(it.title));
    link.href = (lang === 'ar' ? 'investigation-ar.html' : 'investigation-en.html') + '?id=' + encodeURIComponent(it.id);
    h3.appendChild(link); card.appendChild(h3);
    if (L(it.summary)) card.appendChild(el('p', null, L(it.summary)));
    var nDet = (it.detections || []).length;
    addMeta(card, 'foot', [invStatus(it.status), it.date, (it.tags || []).join(' · '),
      nDet ? (lang === 'ar' ? nDet + ' قاعدة كشف' : nDet + ' detection rule' + (nDet > 1 ? 's' : '')) : ''], '');
    return card;
  }
  if (page === 'investigations-ar' || page === 'investigations-en') {
    var invBox = document.getElementById('listing');
    var invList = TOR.visible('investigations');
    if (invBox) {
      if (!invList.length) invBox.appendChild(emptyState(lang === 'ar' ? 'لا توجد ملفات تحقيق منشورة بعد' : 'No case files published yet', lang === 'ar' ? 'سيضم كل ملف الخط الزمني والسبب الجذري وقواعد الكشف.' : 'Each case file will hold the timeline, the root cause and the detection rules.', 'scales'));
      invList.forEach(function (it) { invBox.appendChild(invCard(it)); });
    }
  }
  if (page === 'investigation-ar' || page === 'investigation-en') {
    var inv = TOR.param('id') ? TOR.find('investigations', TOR.param('id')) : TOR.visible('investigations')[0];
    var invReader = document.getElementById('reader');
    if (!inv) {
      missingRecord(invReader, lang === 'ar' ? 'ملف تحقيق غير متاح' : 'Case file unavailable', lang === 'ar' ? 'ملف التحقيق هذا غير منشور حاليًا.' : 'This case file is not published right now.', 'scales');
    } else {
      document.title = (L(inv.seo_title || {}) || L(inv.title)) + (lang === 'ar' ? ' · مينا مكس' : ' · Mina Max');
      var invDesc = L(inv.meta_description || {}) || L(inv.summary);
      if (invDesc) { var invMeta = document.querySelector('meta[name=description]') || document.createElement('meta'); invMeta.name = 'description'; invMeta.content = invDesc.slice(0, 300); document.head.appendChild(invMeta); }
      var invCur = document.getElementById('crumb-cur'); if (invCur) invCur.textContent = L(inv.title);
      var invH1 = document.getElementById('item-title'); if (invH1) invH1.textContent = L(inv.title);
      var invLabels = document.getElementById('item-labels');
      if (invLabels) {
        var invChips = [];
        if (invStatus(inv.status)) invChips.push({ ar: invStatus(inv.status), en: invStatus(inv.status), gold: inv.status === 'open' });
        var atkSeen = {}, atkAll = [];
        (inv.attack || []).concat((inv.mitre_mapping || []).map(function (m) { return m && m.technique; }),
          (inv.detections || []).reduce(function (acc, d) { return acc.concat(String((d && d.attack) || '').split(/[\s,;]+/)); }, []))
          .forEach(function (x) { x = String(x || '').trim().toUpperCase(); if (x && !atkSeen[x]) { atkSeen[x] = 1; atkAll.push(x); } });
        fillChips(invLabels, invChips, false, atkAll);
      }
      var invMetaLine = document.getElementById('item-meta');
      if (invMetaLine) invMetaLine.textContent = metaJoin([inv.date, (inv.tags || []).join(' · ')], '');
      var secs = [];
      function invText(arTitle, enTitle, val) {
        var t = L(val); if (!t || !t.trim()) return;
        secs.push({ type: 'heading', ar: arTitle, en: enTitle });
        t.split(/\n{2,}/).forEach(function (blk) {
          blk = blk.trim(); if (!blk) return;
          var lines = blk.split(/\n/);
          if (lines.length > 0 && lines.every(function (ln) { return /^[-*]\s+/.test(ln.trim()); })) {
            secs.push({
              type: 'list',
              ordered: false,
              items: lines.map(function (ln) { var s = ln.trim().replace(/^[-*]\s+/, ''); return { ar: s, en: s }; })
            });
          } else {
            secs.push({ type: 'paragraph', ar: blk, en: blk });
          }
        });
      }
      function invLinks(arTitle, enTitle, list) {
        var ok = (list || []).filter(function (x) { return x && TOR.urlOk(x.url); });
        if (!ok.length) return;
        secs.push({ type: 'heading', ar: arTitle, en: enTitle });
        ok.forEach(function (x) { secs.push({ type: 'link', ar: x.label || x.url, en: x.label || x.url, url: x.url }); });
      }
      function tableSec(headers, rows) {
        secs.push({ type: 'table', headers: headers.map(function (h) { return { ar: h[0], en: h[1] }; }), rows: rows });
      }
      function cell(x, mono) { var v = String(x == null ? '' : x); return { ar: v, en: v, mono: !!mono }; }
      var SEV = { info: ['معلومة', 'Info'], low: ['منخفضة', 'Low'], medium: ['متوسطة', 'Medium'], high: ['عالية', 'High'], critical: ['حرجة', 'Critical'] };
      function sevLabel(k) { var p = SEV[k]; return p ? (lang === 'ar' ? p[0] : p[1]) : (k || ''); }
      function tidy(k) { return String(k || '').replace(/-/g, ' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); }); }
      function mdBold(label, val) { return val && String(val).trim() ? { type: 'paragraph', ar: '**' + label + '** ' + String(val).trim(), en: '**' + label + '** ' + String(val).trim() } : null; }

      invText('الملخص', 'Summary', inv.summary);
      invText('حالة الاستخدام (Use Case)', 'Use Case', inv.use_case);

      // Lab environment
      var labRows = (inv.lab_components || []).filter(function (r) { return r && (r.host || r.role || r.os_tools || r.notes); });
      if (L(inv.lab_environment || {}).trim() || labRows.length) {
        invText('بيئة المعمل (Lab)', 'Lab Environment', inv.lab_environment);
        if (labRows.length) {
          if (!L(inv.lab_environment || {}).trim()) secs.push({ type: 'heading', ar: 'بيئة المعمل (Lab)', en: 'Lab Environment' });
          tableSec([['الجهاز', 'Host'], ['الدور', 'Role'], ['النظام / الأدوات', 'OS / tools'], ['ملاحظات', 'Notes']],
            labRows.map(function (r) { return [cell(r.host), cell(r.role), cell(r.os_tools), cell(r.notes)]; }));
        }
      }

      // Evidence register (+ plain evidence links)
      var evRows = (inv.evidence_register || []).filter(function (r) { return r && (r.ref || r.name || r.sha256 || r.source); });
      if (evRows.length) {
        secs.push({ type: 'heading', ar: 'سجل الأدلة (Evidence Register)', en: 'Evidence Register' });
        tableSec([['المرجع', 'Ref'], ['العنصر', 'Item'], ['النوع', 'Type'], ['المصدر', 'Source'], ['SHA-256', 'SHA-256'], ['الاستحواذ', 'Acquired'], ['ملاحظات', 'Notes'], ['رابط', 'Link']],
          evRows.map(function (r) {
            return [cell(r.ref, true), cell(r.name), cell(tidy(r.type)), cell(r.source), cell(r.sha256, true), cell(r.acquired_at), cell(r.notes),
              cell(TOR.urlOk(r.url) ? '[open](' + r.url + ')' : '')];
          }));
      }
      invLinks('روابط الأدلة', 'Evidence links', inv.evidence);

      // Timeline
      var invRows = (inv.timeline || []).filter(function (e) { return e && (L(e) || e.ts); });
      if (invRows.length) {
        secs.push({ type: 'heading', ar: 'الخط الزمني', en: 'Timeline' });
        secs.push({ type: 'timeline', rows: invRows.map(function (e) { return { t: e.ts || '', ar: e.ar, en: e.en }; }) });
      }

      // Analysis, findings, root cause
      invText('التحليل', 'Investigation & analysis', inv.analysis);
      var fl = (inv.findings_list || []).filter(function (f) { return f && (f.title || f.description); });
      if (L(inv.findings || {}).trim() || fl.length) {
        invText('النتائج', 'Findings', inv.findings);
        if (fl.length) {
          if (!L(inv.findings || {}).trim()) secs.push({ type: 'heading', ar: 'النتائج', en: 'Findings' });
          fl.forEach(function (f, k) {
            var body = String(f.description || '') + (f.evidence_ref ? '\n\n' + (lang === 'ar' ? 'الدليل: ' : 'Evidence: ') + f.evidence_ref : '');
            secs.push({ type: 'callout', title_ar: 'F-' + (k + 1) + ' · ' + sevLabel(f.severity) + ' · ' + (f.title || ''),
              title_en: 'F-' + (k + 1) + ' · ' + sevLabel(f.severity) + ' · ' + (f.title || ''), ar: body.trim() || '—', en: body.trim() || '—' });
          });
        }
      }
      invText('السبب الجذري', 'Root cause', inv.root_cause);

      // MITRE ATT&CK mapping
      var mm = (inv.mitre_mapping || []).filter(function (m) { return m && m.technique; });
      if (mm.length) {
        secs.push({ type: 'heading', ar: 'ربط MITRE ATT&CK', en: 'MITRE ATT&CK Mapping' });
        tableSec([['التقنية', 'Technique'], ['التكتيك', 'Tactic'], ['الملاحظة', 'Observation'], ['القاعدة', 'Detection']],
          mm.map(function (m) {
            var tid = String(m.technique).toUpperCase();
            var url = 'https://attack.mitre.org/techniques/' + tid.replace('.', '/') + '/';
            return [cell('[' + tid + '](' + url + ')', true), cell(tidy(m.tactic)), cell(m.observation), cell(m.detection_ref, true)];
          }));
      }

      // Detection engineering
      var dets = (inv.detections || []).filter(function (d) { return d && (d.title || d.sigma || d.spl || d.kql || d.other_rule || d.use_case); });
      var legacyRule = inv.detection_rule && String(inv.detection_rule).trim();
      if (L(inv.detection_engineering || {}).trim() || dets.length || legacyRule) {
        invText('هندسة الكشف (Detection Engineering)', 'Detection Engineering', inv.detection_engineering);
        if (!L(inv.detection_engineering || {}).trim()) secs.push({ type: 'heading', ar: 'هندسة الكشف (Detection Engineering)', en: 'Detection Engineering' });
        dets.forEach(function (d, k) {
          var title = (d.rule_id ? d.rule_id + ' · ' : '') + (d.title || ('Rule ' + (k + 1)));
          secs.push({ type: 'heading', level: 3, ar: title, en: title });
          var meta = [d.status ? tidy(d.status) : '', d.severity ? sevLabel(d.severity) : '', d.data_sources ? (lang === 'ar' ? 'المصادر: ' : 'Data sources: ') + d.data_sources : '',
            d.attack ? 'ATT&CK: ' + d.attack : ''].filter(Boolean).join(' · ');
          if (meta) secs.push({ type: 'paragraph', ar: meta, en: meta });
          var p1 = mdBold(lang === 'ar' ? 'حالة الاستخدام:' : 'Use case:', d.use_case); if (p1) secs.push(p1);
          [['sigma', 'Sigma'], ['spl', 'SPL'], ['kql', 'KQL']].forEach(function (pair) {
            if (d[pair[0]] && String(d[pair[0]]).trim()) secs.push({ type: 'code', label_ar: pair[1], label_en: pair[1], code: String(d[pair[0]]) });
          });
          if (d.other_rule && String(d.other_rule).trim()) { var ol = d.other_lang || 'Rule'; secs.push({ type: 'code', label_ar: ol, label_en: ol, code: String(d.other_rule) }); }
          [[lang === 'ar' ? 'الإيجابيات الكاذبة:' : 'False positives:', d.false_positives], [lang === 'ar' ? 'الضبط:' : 'Tuning:', d.tuning],
            [lang === 'ar' ? 'التحقق:' : 'Validation:', d.validation]].forEach(function (pair) { var p = mdBold(pair[0], pair[1]); if (p) secs.push(p); });
        });
        if (legacyRule && !dets.length) {
          var ruleLang = String(inv.detection_rule_lang || '').trim();
          secs.push({ type: 'code', label_ar: ruleLang || 'قاعدة الكشف', label_en: ruleLang || 'Detection Rule', code: String(inv.detection_rule) });
        }
      }
      invText('الدروس المستفادة', 'Lessons learned & remediation', inv.lessons_learned);
      invLinks('روابط ذات صلة', 'Related links', inv.links);
      var invCounter = { headings: [] };
      secs.forEach(function (sec, i) { var n = renderSection(sec, i, invCounter); if (n && invReader) invReader.appendChild(n); });
      buildToc(document.getElementById('toc'), invCounter.headings);
    }
  }

  // a11y: an accessible name must contain the visible text (WCAG 2.5.3 label-in-name)
  (function () {
    document.querySelectorAll('a.brand[aria-label]').forEach(function (a) { a.removeAttribute('aria-label'); });
    document.querySelectorAll('a.pill-lang[aria-label]').forEach(function (a) {
      var vis = a.textContent.trim(); a.setAttribute('aria-label', vis + ' — ' + a.getAttribute('aria-label'));
    });
  })();

  // ---------- listings ----------
  if (page === 'articles-ar' || page === 'articles-en') {
    var box = document.getElementById('listing');
    var artsL = TOR.visible('articles');
    if (box) {
      if (!artsL.length) box.appendChild(emptyState(lang === 'ar' ? 'لا توجد كتابات منشورة بعد' : 'No writeups published yet', lang === 'ar' ? 'ستظهر هنا الشروحات التقنية وحلول التحديات.' : 'Technical explanations and challenge solutions will appear here.', 'tablet'));
      artsL.forEach(function (a) { box.appendChild(articleCard(a)); });
      listChrome(box, 'articles', artsL);
    }
  }
  if (page === 'challenges-ar' || page === 'challenges-en') {
    var box2 = document.getElementById('listing');
    var chsL = TOR.visible('challenges');
    if (box2) {
      box2.className = 'rec-list';
      if (!chsL.length) box2.appendChild(emptyState(lang === 'ar' ? 'لا توجد تحديات منشورة بعد' : 'No challenges published yet', lang === 'ar' ? 'سيأتي كل تحدٍّ مع أدلته وأسئلته وحل مختوم.' : 'Each challenge will come with its evidence, questions and a sealed walkthrough.', 'anubis'));
      chsL.forEach(function (c) { box2.appendChild(challengeRow(c)); });
      listChrome(box2, 'challenges', chsL);

      fetch(TOR.apiBase() + '/api/solvers')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          var allSolvers = (data && data.solvers) || {};
          document.querySelectorAll('[data-solvers-challenge]').forEach(function (box) {
            var cid = box.getAttribute('data-solvers-challenge');
            var avail = box.getAttribute('data-solvers-avail');
            if (avail !== 'open') return;
            var list = allSolvers[cid] || [];
            renderChallengeCardSolvers(box, list, cid);
          });
        })
        .catch(function () {
          document.querySelectorAll('[data-solvers-challenge]').forEach(function (box) {
            var avail = box.getAttribute('data-solvers-avail');
            if (avail === 'open') {
              renderChallengeCardSolvers(box, [], box.getAttribute('data-solvers-challenge'));
            }
          });
        });
    }
  }

  // ---------- index ----------
  if (page === 'index-ar' || page === 'index-en') {
    var fc = TOR.visible('challenges').find(function(c){return c.featured}) || TOR.visible('challenges')[0];
    var tab = document.getElementById('feat-challenge');
    var secCh = document.getElementById('challenges'); if (secCh) secCh.hidden = !fc;
    if (tab) {
      if (!fc) { tab.style.display = 'none'; }
      else {
        var im = tab.querySelector('img.scene');
        if (im && TOR.imgOk(fc.image)) TOR.setImgSrc(im, fc.image);
        var a0 = tab.querySelector('a.scene-link');
        if (a0) a0.href = (lang === 'ar' ? 'challenge-ar.html' : 'challenge-en.html') + '?c=' + encodeURIComponent(fc.id);
        fillChips(tab.querySelector('.labels'), fc.chips, !!fc.sample, fc.attack);
        var th = tab.querySelector('[data-slot="title"]'); if (th) th.textContent = L(fc.title);
        var tm = tab.querySelector('[data-slot="meta"]');
        if (tm) tm.textContent = metaJoin([L(fc.difficulty), L(fc.est_time)], '');
        if (tm && !tm.textContent && tm.parentNode) tm.parentNode.style.display = 'none';
        var lb = tab.querySelector('.labels'); if (lb) lb.appendChild(solveBadge(fc.id, false));

        var tabBody = tab.querySelector('.body');
        if (tabBody && fc.availability === 'open') {
          var fSolvers = tab.querySelector('.feat-solvers');
          if (!fSolvers) {
            fSolvers = el('div', 'rec-solvers feat-solvers');
            tabBody.appendChild(fSolvers);
          }
          fSolvers.setAttribute('data-solvers-challenge', fc.id);
          fSolvers.setAttribute('data-solvers-avail', fc.availability);
          fetch(TOR.apiBase() + '/api/solvers?challenge=' + encodeURIComponent(fc.id))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) { renderChallengeCardSolvers(fSolvers, d && d.solvers || [], fc.id); })
            .catch(function () {});
        }
      }
    }
    var secInvWrap = document.getElementById('investigations');
    var boxInv = document.getElementById('feat-investigations');
    if (boxInv && secInvWrap) {
      var fi = TOR.visible('investigations').slice(0, 2);
      if (fi.length) {
        secInvWrap.hidden = false;
        fi.forEach(function (it) { boxInv.appendChild(invCard(it)); });
      }
    }
    var box3 = document.getElementById('feat-articles');
    if (box3) {
      var fa = TOR.visible('articles').slice(0, 2);
      var secArt = document.getElementById('articles'); if (secArt) secArt.hidden = !fa.length;
      if (!fa.length) box3.appendChild(el('p', 'notice', lang === 'ar' ? 'لا توجد كتابات بعد.' : 'No writeups yet.'));
      fa.forEach(function (a) { box3.appendChild(articleCard(a)); });
    }
  }

  function unlockSolution(chId) {
    var solEl = document.getElementById('zone-solution');
    if (!solEl) return;
    var emptyPh = solEl.querySelector('[data-empty-sol]');
    if (solEl.children.length && !emptyPh) return;
    fetch(TOR.apiBase() + '/api/solution?challenge=' + encodeURIComponent(chId), {
      headers: { 'X-TOR-Identity': TOR.identity() }
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.sections) && d.sections.length) {
          var ph = solEl.querySelector('[data-empty-sol]');
          if (ph) ph.remove();
          if (!solEl.children.length) {
            var cTmp = { headings: [] };
            d.sections.forEach(function (sec, idx) {
              var n = renderSection(sec, 'sol-' + idx, cTmp);
              if (n) solEl.appendChild(n);
            });
          }
        }
      }).catch(function () {});
  }

  // ---------- solved-state sync (server truth, local cache fallback) ----------
  (function () {
    var badges = document.querySelectorAll('[data-solve-badge]');
    if (!badges.length && !currentChallenge) return;   // the challenge page has no badge but must still restore a solve
    function paint(solvedSet, pendingSet, solveTimes, playerName) {
      badges.forEach(function (b) {
        var id = b.getAttribute('data-solve-badge');
        var solved = solvedSet.indexOf(id) !== -1;
        b.hidden = false;
        b.textContent = solved ? T.solved : T.unsolved;
        b.classList.toggle('yes', solved);
      });
      var fs = document.getElementById('flag-status');
      var fbtn = document.getElementById('flag-submit');
      var finp = document.getElementById('flag-input');
      var cform = document.getElementById('claim-form');
      var nameIn = document.getElementById('flag-name');
      if (currentChallenge && solvedSet.indexOf(currentChallenge.id) !== -1) {
        unlockSolution(currentChallenge.id);
        var ts = solveTimes && solveTimes[currentChallenge.id];
        var tsText = ts ? (' · ' + formatSolveTime(ts, lang).full) : '';
        var who = playerName ? (lang === 'ar' ? ' باسم «' + playerName + '»' : ' by "' + playerName + '"') : '';
        if (fs) { fs.className = 'flag-status ok'; fs.textContent = (lang === 'ar' ? 'تم تسجيل حلك' : 'Solve recorded') + who + tsText + ' ✓'; }
        if (fbtn) {
          fbtn.disabled = true;
          fbtn.textContent = lang === 'ar' ? 'تم الحل ✓' : 'Solved ✓';
          fbtn.style.opacity = '0.7';
          fbtn.style.cursor = 'default';
        }
        if (finp) {
          finp.disabled = true;
          finp.placeholder = lang === 'ar' ? 'تم التحقق من الفلاج' : 'Flag verified';
        }
        if (cform) cform.hidden = true;
      } else if (currentChallenge && pendingSet && pendingSet.indexOf(currentChallenge.id) !== -1) {
        unlockSolution(currentChallenge.id);
        if (fs) { fs.className = 'flag-status ok'; fs.textContent = lang === 'ar' ? 'الفلاج صحيح! اكتب اسمك لتسجيل حلك بالتوقيت.' : 'Correct flag! Enter your name below to record your solve with timestamp.'; }
        if (fbtn) {
          fbtn.disabled = true;
          fbtn.textContent = lang === 'ar' ? 'فلاج صحيح ✓' : 'Verified ✓';
          fbtn.style.opacity = '0.7';
          fbtn.style.cursor = 'default';
        }
        if (finp) {
          finp.disabled = true;
          finp.placeholder = lang === 'ar' ? 'تم التحقق من الفلاج' : 'Flag verified';
        }
        if (cform) {
          cform.hidden = false;
          if (nameIn && playerName && !nameIn.value) nameIn.value = playerName;
        }
      }
    }
    // instant paint from local cache, then server truth
    paint(TOR.localSolves(), [], null, '');
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 2500);
    fetch(TOR.apiBase() + '/api/state', {
      signal: ctrl.signal,
      headers: { 'X-TOR-Identity': TOR.identity() }
    })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) {
        clearTimeout(timer);
        if (d && Array.isArray(d.solved)) {
          paint(d.solved, d.pending || [], d.solveTimes || null, d.name || '');
          try { localStorage.setItem('tor-solves', JSON.stringify(d.solved)); } catch (e) {}
        }
      })
      .catch(function () {
        clearTimeout(timer);
        var note = document.getElementById('flag-server-note');
        if (note) note.textContent = lang === 'ar'
          ? 'تعذّر الاتصال بالخادم. الحالة المعروضة محفوظة في هذا المتصفح فقط.'
          : 'Could not reach the server. The status shown is saved in this browser only.';
      });
  })();

  // ---------- two-step flag verification + name/timestamp recording ----------
  (function () {
    var form = document.getElementById('flag-form');
    if (!form || !currentChallenge) return;
    var claimForm = document.getElementById('claim-form');
    var nameIn = document.getElementById('flag-name');
    var claimBtn = document.getElementById('claim-submit');
    var input = document.getElementById('flag-input');
    var btn = document.getElementById('flag-submit');
    var status = document.getElementById('flag-status');
    var chId = currentChallenge.id;
    var solversSec = document.getElementById('solvers-section');
    var solversList = document.getElementById('solvers-list');

    if (nameIn) {
      var savedName = TOR.store('tor-player-name');
      if (savedName) nameIn.value = savedName;
    }

    function renderSolvers(solvers) {
      if (!solversSec || !solversList) return;
      var isAr = lang === 'ar';
      solversSec.hidden = false;
      solversList.innerHTML = '';

      var titleEl = solversSec.querySelector('.solvers-title');
      if (titleEl) {
        titleEl.innerHTML = '<span>' +
          (isAr ? 'اللي حلّوا التحدي' : 'Solved by') +
          '</span>' +
          (solvers && solvers.length ? '<span class="solvers-count-badge">' + num(solvers.length) + (isAr ? ' حل' : (solvers.length === 1 ? ' solve' : ' solves')) + '</span>' : '');
      }

      if (!solvers || !solvers.length) {
        solversList.innerHTML = '<div class="solvers-empty-box">' +
          '<div class="empty-title">' + (isAr ? 'لم يسجّل أحد حلّه بعد' : 'No solves recorded yet') + '</div>' +
          '<div class="empty-desc">' + (isAr ? 'أدخل الفلاج الصحيح أعلاه ثم اكتب اسمك لتسجيل حلك بالتاريخ والوقت.' : 'Submit the correct flag above, then enter your name to record your solve and timestamp.') + '</div>' +
          '</div>';
        return;
      }

      solvers.forEach(function (s) {
        var badge = document.createElement('span');
        badge.className = 'solver-badge';

        var checkSpan = document.createElement('span');
        checkSpan.className = 'rank';
        checkSpan.textContent = '✓';
        badge.appendChild(checkSpan);

        var nameSpan = document.createElement('b');
        nameSpan.className = 'solver-name';
        nameSpan.textContent = s.name || (isAr ? 'مجهول' : 'Anonymous');
        badge.appendChild(nameSpan);

        if (s.ts) {
          var tInfo = formatSolveTime(s.ts, lang);
          var timeSpan = document.createElement('span');
          timeSpan.className = 'ts';
          timeSpan.textContent = tInfo.relative;
          badge.appendChild(timeSpan);
          badge.title = (isAr ? 'تم الحل في: ' : 'Solved on: ') + tInfo.full;
        }
        solversList.appendChild(badge);
      });
    }

    function loadSolvers() {
      if (solversList && !solversList.children.length) {
        solversList.innerHTML = '<span class="solver-badge skeleton-pulse" style="width:140px;height:28px;">&nbsp;</span><span class="solver-badge skeleton-pulse" style="width:110px;height:28px;">&nbsp;</span>';
        if (solversSec) solversSec.hidden = false;
      }
      fetch(TOR.apiBase() + '/api/solvers?challenge=' + encodeURIComponent(chId))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { renderSolvers(d && d.solvers); })
        .catch(function () { renderSolvers([]); });
    }
    loadSolvers();

    function set(cls, msg, isHtml) {
      status.className = 'flag-status ' + cls;
      if (isHtml) status.innerHTML = msg; else status.textContent = msg;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = (input.value || '').trim();
      if (!val) { set('err', lang === 'ar' ? 'اكتب الفلاج أولاً.' : 'Enter a flag first.'); input.focus(); return; }
      if (val.length > 200) { set('err', lang === 'ar' ? 'المدخل طويل بشكل غير متوقع.' : 'Input unexpectedly long.'); return; }
      btn.disabled = true;
      set('load', '<span class="spinner"></span> ' + (lang === 'ar' ? 'جارٍ التحقق من الفلاج…' : 'Verifying flag…'), true);
      fetch(TOR.apiBase() + '/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identity: TOR.identity(), challenge: chId, flag: val })
      }).then(function (r) {
        return r.json().then(function (d) { return { code: r.status, d: d }; });
      }).then(function (res) {
        var d = res.d || {};
        if (res.code === 429) {
          btn.disabled = false;
          set('err', lang === 'ar' ? 'محاولات كثيرة بسرعة — انتظر دقيقة وحاول تاني.' : 'Too many attempts — wait a minute and retry.');
          return;
        }
        if (d.error === 'player_disabled' || d.error === 'unknown_challenge') {
          btn.disabled = false;
          set('err', d.error === 'player_disabled'
            ? (lang === 'ar' ? 'أُوقف الإرسال من هذا المتصفح. تواصل مع صاحب الموقع.' : 'Submissions from this browser are turned off. Contact the site owner.')
            : (lang === 'ar' ? 'هذا التحدي لا يستقبل حلولًا الآن.' : 'This challenge is not accepting flags right now.'));
          return;
        }
        if (d.status === 'verified') {
          btn.disabled = true;
          btn.textContent = lang === 'ar' ? 'فلاج صحيح ✓' : 'Verified ✓';
          btn.style.opacity = '0.7';
          btn.style.cursor = 'default';
          if (input) { input.disabled = true; input.placeholder = lang === 'ar' ? 'تم التحقق من الفلاج' : 'Flag verified'; }
          set('ok', lang === 'ar' ? 'فلاج صحيح! اكتب اسمك أدناه لتسجيل حلك بالتوقيت.' : 'Correct flag! Write your name below to record your solve with timestamp.');
          if (claimForm) {
            claimForm.hidden = false;
            if (nameIn) {
              var prev = TOR.store('tor-player-name');
              if (prev && !nameIn.value) nameIn.value = prev;
              nameIn.focus();
            }
          }
          unlockSolution(chId);
        } else if (d.status === 'already') {
          var who = d.name || '';
          var tTxt = d.ts ? (' · ' + formatSolveTime(d.ts, lang).full) : '';
          set('ok', (lang === 'ar' ? 'مسجّل حلك بالفعل' : 'Already solved') + (who ? (lang === 'ar' ? ' باسم «' + who + '»' : ' by "' + who + '"') : '') + tTxt + ' ✓');
          btn.disabled = true;
          btn.textContent = lang === 'ar' ? 'تم الحل ✓' : 'Solved ✓';
          btn.style.opacity = '0.7';
          btn.style.cursor = 'default';
          if (input) { input.disabled = true; input.placeholder = lang === 'ar' ? 'تم التحقق من الفلاج' : 'Flag verified'; }
          if (claimForm) claimForm.hidden = true;
          TOR.markLocalSolve(chId);
          unlockSolution(chId);
          loadSolvers();
        } else if (d.status === 'wrong') {
          btn.disabled = false;
          set('err', lang === 'ar' ? 'فلاج غير صحيح. راجع الأدلة وحاول مرة أخرى.' : 'Incorrect flag. Recheck the evidence and try again.');
        } else {
          btn.disabled = false;
          set('err', lang === 'ar' ? 'استجابة غير متوقعة من الخادم.' : 'Unexpected server response.');
        }
      }).catch(function () {
        btn.disabled = false;
        set('err', lang === 'ar' ? 'تعذّر الاتصال بالخادم. حاول مرة أخرى بعد قليل.' : 'Could not reach the server. Try again in a moment.');
      });
    });

    if (claimForm) {
      claimForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var nameVal = nameIn ? (nameIn.value || '').trim() : '';
        if (!nameVal) {
          set('err', lang === 'ar' ? 'اكتب اسمك أو لقبك أولاً.' : 'Enter your name first.');
          if (nameIn) nameIn.focus();
          return;
        }
        if (nameVal.length > 50) {
          set('err', lang === 'ar' ? 'الاسم طويل جدًا (حد أقصى 50 حرفًا).' : 'Name too long (max 50 chars).');
          if (nameIn) nameIn.focus();
          return;
        }
        TOR.store('tor-player-name', nameVal);
        if (claimBtn) claimBtn.disabled = true;
        set('load', '<span class="spinner"></span> ' + (lang === 'ar' ? 'جارٍ تسجيل حلك…' : 'Recording solve…'), true);
        fetch(TOR.apiBase() + '/api/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identity: TOR.identity(), challenge: chId, name: nameVal })
        }).then(function (r) {
          return r.json().then(function (d) { return { code: r.status, d: d }; });
        }).then(function (res) {
          var d = res.d || {};
          if (res.code === 200 && (d.status === 'correct' || d.status === 'already')) {
            var when = d.ts ? (' · ' + formatSolveTime(d.ts, lang).full) : '';
            set('ok', lang === 'ar' ? ('تم تسجيل الحل باسم «' + (d.name || nameVal) + '»' + when + ' ✓') : ('Solve recorded for "' + (d.name || nameVal) + '"' + when + ' ✓'));
            claimForm.hidden = true;
            btn.textContent = lang === 'ar' ? 'تم الحل ✓' : 'Solved ✓';
            TOR.markLocalSolve(chId);
            document.querySelectorAll('[data-solve-badge="' + chId + '"]').forEach(function (b) {
              b.hidden = false; b.textContent = T.solved; b.classList.add('yes');
            });
            loadSolvers();
          } else {
            if (claimBtn) claimBtn.disabled = false;
            set('err', res.code === 429 ? (lang === 'ar' ? 'محاولات كثيرة بسرعة — انتظر دقيقة وحاول تاني.' : 'Too many attempts — wait a minute and retry.')
              : d.error === 'name_required' ? (lang === 'ar' ? 'اكتب اسمًا بحروف واضحة، بدون روابط.' : 'Enter a name with letters, without links.')
              : lang === 'ar' ? 'تعذّر تسجيل الاسم — تأكد من التحقق من الفلاج أولاً.' : 'Could not record name — make sure the flag is verified first.');
          }
        }).catch(function () {
          if (claimBtn) claimBtn.disabled = false;
          set('err', lang === 'ar' ? 'الخادم غير متاح — حاول مرة أخرى.' : 'Server unavailable — retry.');
        });
      });
    }
  })();

  // ---------- keep ?a=/?c=/?id= across the language toggle (mapping bilingual slugs) ----------
  var pill = document.querySelector('.pill-lang');
  if (pill && location.search) {
    var baseHref = pill.getAttribute('href').split('?')[0];
    var otherLang = lang === 'ar' ? 'en' : 'ar';
    var qParam = TOR.param('id') || TOR.param('c') || TOR.param('a');
    var mKind = /^(article|challenge|investigation)-(ar|en)$/.exec(page);
    var mappedSearch = location.search;
    if (mKind && qParam) {
      var foundItem = TOR.find(mKind[1] + 's', qParam);
      if (foundItem && foundItem.slug && foundItem.slug[otherLang]) {
        var keyName = TOR.param('id') ? 'id' : (TOR.param('c') ? 'c' : 'a');
        mappedSearch = '?' + keyName + '=' + encodeURIComponent(foundItem.slug[otherLang]);
      }
    }
    pill.setAttribute('href', baseHref + mappedSearch);
  }
})();

// ---------- spoiler gate ----------
(function () {
  var btn = document.getElementById('seal-btn');
  if (!btn) return;
  var walk = document.getElementById('walkthrough');
  var gateImg = document.getElementById('gate-img');
  var gateTitle = document.getElementById('gate-title');
  btn.addEventListener('click', function () {
    var opening = walk.hidden;
    walk.hidden = !opening;
    btn.setAttribute('aria-expanded', String(opening));
    function swapGate(src) {
      if (!gateImg || !src) return;
      gateImg.src = src;
    }
    if (opening) {
      if (gateImg && gateImg.dataset.open) swapGate(gateImg.dataset.open);
      if (gateTitle && gateTitle.dataset.openText) gateTitle.textContent = gateTitle.dataset.openText;
      btn.textContent = btn.dataset.closeText;
      var solZone = document.getElementById('zone-solution');
      if (solZone && !solZone.children.length) {
        var arMsg = !(typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG && SITE_CONFIG.arabic === false) && document.documentElement.lang === 'ar';
        var ph = document.createElement('p');
        ph.className = 'muted-note';
        ph.setAttribute('data-empty-sol', '1');
        ph.textContent = arMsg ? 'أدخل الفلاج الصحيح أعلاه لفتح شرح الحل (أو لم يُنشر حل لهذا التحدي بعد).' : 'Verify the flag above to unlock the walkthrough (or none published yet).';
        solZone.appendChild(ph);
      }
      var h = walk.querySelector('[tabindex="-1"]');
      if (h) h.focus();
    } else {
      if (gateImg && gateImg.dataset.sealed) swapGate(gateImg.dataset.sealed);
      if (gateTitle && gateTitle.dataset.sealedText) gateTitle.textContent = gateTitle.dataset.sealedText;
      btn.textContent = btn.dataset.openText;
      btn.focus();
    }
  });
})();

// ---------- code copy (delegated for all dynamic code blocks) ----------
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.copy-btn') : null;
    if (!b) return;
    var pre = document.getElementById(b.dataset.target);
    if (!pre) return;
    var text = pre.innerText;
    function done() {
      if (!b.dataset.label) b.dataset.label = b.textContent;   // a second click must not store "Copied" as the label
      b.textContent = b.dataset.copiedLabel || 'Copied';
      clearTimeout(b._t);
      b._t = setTimeout(function () { b.textContent = b.dataset.label; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (err) {}
      document.body.removeChild(ta);
    }
  });
})();

// ---------- sections with nothing published stay out of the menus ----------
(function () {
  if (!document.body) return;
  var kinds = ['challenges', 'investigations', 'articles'];
  var full = kinds.filter(function (k) { return TOR.visible(k).length; });
  // The server already writes this mark; this covers static hosting and local previews.
  if (!document.body.hasAttribute('data-empty') && full.length < 3) {
    var gone = kinds.filter(function (k) { return full.indexOf(k) < 0; });
    if (!full.length) gone.push('all');
    document.body.setAttribute('data-empty', gone.join(' '));
  }
  // "Open the archive" goes to the first section that has something in it.
  if (full.length && full[0] !== 'challenges') {
    var ar = document.documentElement.lang === 'ar';
    document.querySelectorAll('[data-archive]').forEach(function (a) {
      a.href = full[0] + (ar ? '-ar.html' : '-en.html');
      if (!a.classList.contains('cta')) return;
      a.removeAttribute('data-ckey');
      a.textContent = full[0] === 'investigations' ? (ar ? 'اقرأ التحقيقات' : 'Read the investigations') : (ar ? 'اقرأ الشروحات' : 'Read the writeups');
    });
  }
})();

// ---------- fixed-field overrides from admin.html (this browser only) ----------
(function () {
  var page = document.body && document.body.getAttribute('data-page');
  if (!page) return;
  var ov = TOR.fieldOverrides();
  var arabicOff = (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG && SITE_CONFIG.arabic === false);
  var lang = arabicOff ? 'en' : (document.documentElement.lang === 'en' ? 'en' : 'ar');
  var defs = (typeof SITE_CONTENT !== 'undefined' && SITE_CONTENT.defaults) || {};
  var base = /-(ar|en)$/.test(page) ? page : page + '-' + lang; // data-page may already carry the language
  function val(ckey) {
    var v = ov[page + ':' + ckey];
    if (v == null || v === '') v = defs[base + ':' + ckey]; // server-side admin edits
    return v;
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var isPh = TOR.isPlaceholder;
  document.querySelectorAll('[data-ckey-from]').forEach(function (el) { // text owned by the About page (home teaser)
    var k = el.getAttribute('data-ckey-from'), ap = 'about-' + lang;
    var v = ov[ap + ':' + k]; if (v == null || v === '') v = defs[ap + ':' + k];
    if (isPh(v)) { el.style.display = 'none'; return; }
    if (v) el.textContent = v;
  });
  document.querySelectorAll('[data-ckey]').forEach(function (el) {
    var v = val(el.getAttribute('data-ckey'));
    if (v == null || v === '') return;
    if (isPh(v)) { el.style.display = 'none'; return; }
    if (el.hasAttribute('data-multiline')) { el.innerHTML = esc(v).replace(/\n/g, '<br>'); }
    else { el.textContent = v; }
  });
  document.querySelectorAll('[data-ckey-href]').forEach(function (el) {
    var v = (val(el.getAttribute('data-ckey-href')) || '').trim();
    if (!v) return;
    if (el.getAttribute('data-ckey-href') === 'contact-email' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) v = 'mailto:' + v;
    if (!/^https:\/\//i.test(v) && !/^mailto:/i.test(v)) return;
    el.setAttribute('href', v);
    el.classList.add('linked');
    var soon = el.querySelector('.soon');
    if (soon) soon.remove();
  });
})();

// ---------- headings saved in capitals are shown in normal case ----------
(function () {
  if (document.documentElement.lang === 'ar') return;
  var KEEP = { DFIR: 1, CTF: 1, SOC: 1, OT: 1, ICS: 1, OSINT: 1, SIEM: 1, IOC: 1, MITRE: 1, 'ATT&CK': 1, CV: 1, AI: 1, I: 1, "I'M": "I'm" };
  document.querySelectorAll('h1,h2,h3[data-ckey],footer.site .motto').forEach(function (h) {
    var t = h.textContent;
    if (h.children.length || !/[A-Z]{3}/.test(t) || /[a-z]/.test(t)) return;
    var name = h.getAttribute('data-ckey') === 'about-title', first = true;
    h.textContent = t.replace(/[A-Z][A-Z&'’]*/g, function (w) {
      var k = KEEP[w], up = first || name; first = false;
      return k ? (k === 1 ? w : k) : up ? w.charAt(0) + w.slice(1).toLowerCase() : w.toLowerCase();
    });
  });
})();

// ---------- current page in the main navigation ----------
(function () {
  var page = (document.body && document.body.getAttribute('data-page')) || '';
  var want = /^challenge/.test(page) ? 'challenges' : /^article/.test(page) ? 'articles' : /^investigation/.test(page) ? 'investigations' : /^about/.test(page) ? 'about' : '';
  if (!want) return;
  document.querySelectorAll('header.site nav.main a').forEach(function (a) {
    var href = a.getAttribute('href') || '';
    if (!a.classList.contains('pill-lang') && href.indexOf('#') < 0 && href.indexOf(want + '-') === 0) a.setAttribute('aria-current', 'page');
  });
})();

// ---------- About page: mark the section being read, and copy the email address ----------
(function () {
  var bar = document.querySelector('.about-nav');
  if (bar) {
    var links = [].slice.call(bar.querySelectorAll('a[href^="#"]'));
    var spots = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var last = -1, queued = false;
    var mark = function () {
      queued = false;
      var line = bar.getBoundingClientRect().bottom + 60, now = -1;
      spots.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= line) now = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) now = links.length - 1;
      if (now === last) return;
      last = now;
      links.forEach(function (a, i) { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (now >= 0) bar.scrollLeft = links[now].offsetLeft - (bar.clientWidth - links[now].offsetWidth) / 2;
    };
    var ask = function () { if (!queued) { queued = true; requestAnimationFrame(mark); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    mark();
  }
  var mail = document.querySelector('a.contact-chip[href^="mailto:"]');
  if (mail && navigator.clipboard) {
    var ar = document.documentElement.lang === 'ar';
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'contact-chip linked';
    copy.textContent = ar ? 'نسخ البريد' : 'Copy email';
    copy.setAttribute('aria-live', 'polite');
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText(mail.getAttribute('href').replace(/^mailto:/, '').split('?')[0]).then(function () {
        copy.textContent = ar ? 'تم النسخ' : 'Copied';
      }, function () {
        copy.textContent = ar ? 'تعذر النسخ' : 'Could not copy';
      }).then(function () { setTimeout(function () { copy.textContent = ar ? 'نسخ البريد' : 'Copy email'; }, 2000); });
    });
    mail.parentNode.appendChild(copy);
  }
})();

// ---------- mobile hamburger navigation ----------
(function () {
  var bar = document.querySelector('header.site .bar');
  var nav = document.querySelector('header.site nav.main');
  if (!bar || !nav) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nav-toggle';
  var arabicOffNav = (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG && SITE_CONFIG.arabic === false);
  var isAr = !arabicOffNav && (document.documentElement.lang === 'ar' || /-ar$/.test(document.body && document.body.getAttribute('data-page') || ''));
  btn.setAttribute('aria-label', isAr ? 'القائمة' : 'Navigation menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg class="icon-burger" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="2" fill="none"><path d="M4 6h16M4 12h16M4 18h16"></path></svg><svg class="icon-close" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="2" fill="none"><path d="M6 18L18 6M6 6l12 12"></path></svg>';
  bar.appendChild(btn);

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = nav.classList.toggle('open');
    btn.classList.toggle('active', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.addEventListener('click', function (e) {
    if (!bar.contains(e.target)) {
      nav.classList.remove('open');
      btn.classList.remove('active');
      btn.setAttribute('aria-expanded', 'false');
    }
  });

  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      nav.classList.remove('open');
      btn.classList.remove('active');
      btn.setAttribute('aria-expanded', 'false');
    });
  });
})();

// Optional site appearance and identity settings. No settings means original design.
(function(){
 if(typeof SITE_SETTINGS==='undefined')return;var s=SITE_SETTINGS,ar=(typeof SITE_CONFIG!=='undefined'&&SITE_CONFIG&&SITE_CONFIG.arabic===false)?false:/-ar$/.test(document.body.dataset.page||'');
 if(s.gold)document.documentElement.style.setProperty('--gold',s.gold);
 if(s.font_ar)document.documentElement.style.setProperty('--body-ar',"'"+s.font_ar+"', sans-serif");
 if(s.mode==='light')document.documentElement.classList.add('light-mode');
 var name=s[ar?'name_ar':'name_en'],desc=s[ar?'description_ar':'description_en'];
 if(name)document.querySelectorAll('.brand .name,.brand-name').forEach(e=>e.textContent=name);
 if(desc){var md=document.querySelector('meta[name=description]')||document.createElement('meta');md.name='description';md.content=desc;document.head.appendChild(md)}
 if(s.logo&&TOR.imgOk(s.logo)){var old=document.querySelector('.brand svg,.brand .brand-eye');if(old){var im=document.createElement('img');im.src=s.logo;im.alt='';im.style.cssText='width:32px;height:32px;object-fit:contain';old.replaceWith(im)}}
 if(s.favicon&&TOR.imgOk(s.favicon)){var f=document.querySelector('link[rel=icon]')||document.createElement('link');f.rel='icon';f.href=s.favicon;document.head.appendChild(f)}
 if(s.social_image&&TOR.imgOk(s.social_image)){var m=document.createElement('meta');m.setAttribute('property','og:image');m.content=new URL(s.social_image,location.href).href;document.head.appendChild(m)}
 if(s.other_link&&TOR.urlOk(s.other_link)){var box=document.querySelector('.contact-row');if(box){var a=document.createElement('a');a.className='contact-chip linked';a.textContent=ar?'رابط آخر':'Other link';a.href=s.other_link;a.target='_blank';a.rel='noopener noreferrer';box.appendChild(a)}}
})();

if(document.body.dataset.adminPreview){var banner=document.createElement('div');banner.textContent=document.documentElement.lang==='ar'?'معاينة خاصة للأدمن للمحتوى المحفوظ، قد تشمل مسودات.':'Private admin preview of saved content, may include drafts.';banner.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:9999;text-align:center;background:#D7B776;color:#251F15;padding:10px;font:14px sans-serif';document.body.appendChild(banner)}

// ===== Living temple: animated scenes, 3D objects, reveals =====
// Everything here is decoration. Without JS, WebGL or motion the page stays complete and still.
(function () {
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saver = navigator.connection && navigator.connection.saveData;
  var root = document.documentElement;
  var running = [];
  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', function (e) {
    pointer.tx = e.clientX / innerWidth * 2 - 1; pointer.ty = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });

  function watch(node, item) {
    item.on = false;
    new IntersectionObserver(function (es) { item.on = es[es.length - 1].isIntersecting; if (item.on) kick(); }, { rootMargin: '60px' }).observe(node);
    running.push(item);
  }
  var raf = 0;
  function kick() { if (!raf && !document.hidden) raf = requestAnimationFrame(loop); }
  function loop(t) {
    raf = 0;
    pointer.x += (pointer.tx - pointer.x) * .05; pointer.y += (pointer.ty - pointer.y) * .05;
    var live = false;
    running.forEach(function (r) { if (r.on) { live = true; r.draw(t / 1000); } });
    if (live) kick();
  }
  document.addEventListener('visibilitychange', kick);

  // --- Scenes: torches burn, code shimmers, dust drifts, the camera breathes ---
  var VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    'precision highp float;varying vec2 v;uniform sampler2D img,msk;uniform float t,wall;uniform vec2 m,vp,off,scl,px;',
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float dust(vec2 q,float s,float sp){q*=s;q+=vec2(t*sp*.6+sin(t*.2+q.y)*.2,t*sp);vec2 i=floor(q),f=fract(q)-.5;float r=h(i);vec2 o=vec2(r-.5,fract(r*17.)-.5)*.6;float d=length(f-o);return smoothstep(.05+.03*r,0.,d)*step(.62,r)*(.5+.5*sin(t*(.6+r)+r*40.));}',
    'void main(){',
    ' vec2 s=vec2(v.x,1.-v.y);vec2 uv=off+s*scl;',
    ' float dp=clamp(length((uv-vp)*vec2(1.,.8))*1.5,0.,1.);',
    ' uv=vp+(uv-vp)*(.972+.012*sin(t*.23)*(.4+dp));uv+=m*vec2(.010,.006)*(dp-.25);',
    ' vec3 k=texture2D(msk,uv).rgb;',
    ' vec2 fq=uv*vec2(95.,42.);float a=n(fq+vec2(0.,t*3.6)),b=n(fq*2.1+vec2(4.,t*6.2));',
    ' vec2 w=uv+vec2((a-.5)*.011+(b-.5)*.005,(b-.35)*.016)*k.r;',
    ' vec3 c=texture2D(img,w).rgb;',
    ' vec2 cell=floor(uv*vec2(96.,46.));float beat=floor(t*2.2+h(cell)*7.);float r=h(cell+beat*.37);',
    ' float wl=wall*(1.-step(.5,uv.x)*step(.58,uv.y));',
    ' float teal=k.g*smoothstep(.02,.2,max(c.g,c.b)-c.r*.9);',
    ' if(wl>.5&&r>.86){vec3 c2=texture2D(img,uv+vec2((r-.93)*.35,.0)).rgb;c=mix(c,max(c2,c*.35),k.g*step(c.r*1.15,c.g+.03));}',
    ' float sweep=smoothstep(.10,0.,abs(fract(uv.y*.7+uv.x*.12-t*.09)-.5));',
    ' c+=c*teal*(sweep*1.5+(r-.5)*.8*wl+.35*sin(t*1.3+uv.x*5.));',
    ' float fs=.5*n(vec2(t*3.1,uv.x*4.))+.5*n(vec2(t*7.7,uv.x*4.+9.));',
    ' c*=1.+k.b*(fs-.42)*1.0;c+=vec3(1.,.42,.10)*k.b*k.b*max(0.,fs-.3)*.085;',
    ' c+=vec3(1.,.55,.16)*k.r*smoothstep(.45,.95,a)*.16;',
    ' float haze=n(uv*3.+vec2(t*.05,t*.02))*n(uv*6.-vec2(t*.04,0.));c+=vec3(.30,.22,.13)*haze*.13*(1.-dp*.5);',
    ' vec2 q=vec2(s.x*px.x/px.y,s.y);c+=vec3(1.,.78,.48)*(dust(q,6.,.05)*.34+dust(q+3.1,11.,.08)*.24+dust(q+7.7,19.,.11)*.16);',
    ' gl_FragColor=vec4(c,1.);}'
  ].join('\n');
  // focus point of each picture; wall = has walls of code
  var SCENES = { hero: [.465, .70, 1], archive: [.8, .4, 0], challenge: [.5, .45, 0], jars: [.5, .5, 0], scribe: [.5, .5, 0], 'vault-open': [.5, .5, 0], 'vault-sealed': [.5, .5, 0] };

  function sceneName(im) { var m = /assets\/([a-z-]+?)(-768)?\.(jpg|webp)/.exec(im.currentSrc || im.src || ''); return m && SCENES[m[1]] ? m[1] : null; }
  function shader(gl, type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }

  function bringAlive(im) {
    var name = sceneName(im); if (!name || im.dataset.live) return;
    im.dataset.live = '1';
    var cv = document.createElement('canvas'); cv.className = 'live-scene'; cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    var pr = gl.createProgram();
    gl.attachShader(pr, shader(gl, gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, shader(gl, gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p');
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['img', 'msk', 't', 'wall', 'm', 'vp', 'off', 'scl', 'px'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    function tex(unit, source) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); });
    }
    var pic = new Image(), mask = new Image(), left = 2;
    function ready() { if (--left) return; tex(0, pic); tex(1, mask); gl.uniform1i(U.img, 0); gl.uniform1i(U.msk, 1); start(); }
    pic.onload = mask.onload = ready;
    pic.src = im.currentSrc || im.src; mask.src = 'assets/' + name + '-live.webp';

    function start() {
      var host = im.parentNode && im.parentNode.tagName === 'PICTURE' ? im.parentNode.parentNode : im.parentNode;
      if (!host) return;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      var after = im.parentNode.tagName === 'PICTURE' ? im.parentNode : im;
      host.insertBefore(cv, after.nextSibling);
      var conf = SCENES[name], ratio = pic.naturalWidth / pic.naturalHeight;
      function fit() {
        var w = im.clientWidth, h = im.clientHeight; if (!w || !h) return;   // inside the frame
        var cs = getComputedStyle(im), p = cs.objectPosition.split(' ').map(parseFloat);
        cv.style.cssText = 'left:' + (im.offsetLeft + im.clientLeft) + 'px;top:' + (im.offsetTop + im.clientTop) + 'px;width:' + w + 'px;height:' + h + 'px';
        var d = Math.min(devicePixelRatio || 1, 1.5, 1500 / w); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
        gl.viewport(0, 0, cv.width, cv.height);
        var box = w / h, sx = 1, sy = 1; if (box > ratio) sy = ratio / box; else sx = box / ratio;
        gl.uniform2f(U.scl, sx, sy); gl.uniform2f(U.off, (1 - sx) * (isNaN(p[0]) ? .5 : p[0] / 100), (1 - sy) * (isNaN(p[1]) ? .5 : p[1] / 100));
        gl.uniform2f(U.px, cv.width, cv.height); gl.uniform2f(U.vp, conf[0], conf[1]); gl.uniform1f(U.wall, conf[2]);
        kick();
      }
      fit(); new ResizeObserver(fit).observe(im);
      // if the page swaps the picture (vault opening), retire this canvas and start again
      new MutationObserver(function (_, ob) { ob.disconnect(); item.dead = true; item.on = false; running.splice(running.indexOf(item), 1); cv.remove(); delete im.dataset.live;
        var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
        if (im.complete) bringAlive(im); else im.addEventListener('load', function () { bringAlive(im); }, { once: true }); }).observe(im, { attributes: true, attributeFilter: ['src'] });
      var last = 0, shown = false;
      var item = { draw: function (t) {
        if (t - last < 1 / 32) return; last = t;
        gl.uniform1f(U.t, t % 600); gl.uniform2f(U.m, pointer.x, pointer.y); gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!shown) { shown = true; cv.classList.add('on'); }
      } };
      cv.addEventListener('webglcontextlost', function () { item.on = false; cv.remove(); });
      watch(cv, item);
    }
  }

  // --- 3D objects: frames rendered from real models, blended so the turn is smooth ---
  // name: [frames, full turn]
  var OBJ = { scroll: [24], derrick: [24], anubis: [24], eye: [20], scarab: [20], coin1: [24, 1], coin1p: [24, 1], coin3: [24, 1], coin4: [24, 1], magnifier: [16], scales: [16], tablet: [16] };
  function turnObject(box, i) {
    var name = box.getAttribute('data-obj'), o = OBJ[name]; if (!o) return;
    var N = o[0], full = o[1], sheet = new Image();
    sheet.onload = function () {
      var S = sheet.naturalHeight, cv = document.createElement('canvas'); cv.width = cv.height = S; cv.setAttribute('aria-hidden', 'true');
      var c = cv.getContext('2d'); box.appendChild(cv); box.classList.add('ready');
      function paint(f) {
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, S, S);
        var a = Math.floor(f), k = f - a, A = full ? (a % N + N) % N : Math.max(0, Math.min(N - 1, a)), B = full ? (A + 1) % N : Math.min(N - 1, A + 1);
        c.globalAlpha = 1 - k; c.drawImage(sheet, A * S, 0, S, S, 0, 0, S, S);
        if (k > .01) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.drawImage(sheet, B * S, 0, S, S, 0, 0, S, S); }
      }
      var host = box.closest('a,li,.card,.honor-card') || box, over = false, hx = 0, pos = (N - 1) / 2, spin0 = -1;
      host.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var r = host.getBoundingClientRect(); hx = (e.clientX - r.left) / r.width * 2 - 1; over = true; });
      host.addEventListener('pointerleave', function () { over = false; });
      if (full) host.addEventListener('pointerenter', function () { if (spin0 === -2) spin0 = -1; });
      watch(box, { draw: function (t) {
        if (full) {
          if (spin0 === -2) return;
          if (spin0 === -1) spin0 = t + i * .12;
          var u = Math.max(0, Math.min(1, (t - spin0) / 2.2)), e = 1 - Math.pow(1 - u, 4);
          paint(u >= 1 ? 0 : e * N * 2); if (u >= 1) spin0 = -2; return;
        }
        var goal = (N - 1) / 2 * (1 + (over ? hx * .95 : .72 * Math.sin(t * .7 + i * 1.7)));
        pos += (goal - pos) * (over ? .14 : .05); paint(pos);
      } });
      paint(full ? 0 : pos);
    };
    sheet.src = 'assets/obj-' + name + '.webp';
  }

  // --- Reveals: only for what is still below the first screen ---
  function reveals() {
    var set = document.querySelectorAll('.path,.proof li,.scribe,.honor-card,.about-cards .card,.cv-skill-card,.cv-entry,.rec-row,.papyrus,.empty-state,.reg-head,.sec-h,.paths>h2');
    var io = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.style.transitionDelay = Math.min(k++ * 70, 350) + 'ms'; e.target.classList.add('in');
        setTimeout(function () { e.target.classList.remove('rise', 'in'); e.target.style.transitionDelay = ''; }, 1300); });
    }, { rootMargin: '0px 0px -8% 0px' });
    set.forEach(function (n) { if (n.getBoundingClientRect().top > innerHeight * .95) { n.classList.add('rise'); io.observe(n); } });
  }

  // --- Torchlight that follows the pointer over stone ---
  document.addEventListener('pointermove', function (e) {
    var c = e.target.closest && e.target.closest('.path,.tablet,.honor-card,.about-cards .card,.cv-skill-card,.empty-state'); if (!c) return;
    var r = c.getBoundingClientRect(); c.style.setProperty('--lx', (e.clientX - r.left) + 'px'); c.style.setProperty('--ly', (e.clientY - r.top) + 'px');
  }, { passive: true });

  if (still || !window.IntersectionObserver || !window.ResizeObserver) return;
  root.classList.add('motion');
  if (matchMedia('(hover:hover)').matches) {   // a torch carried along the wall
    var torch = document.createElement('div'); torch.className = 'torch'; torch.setAttribute('aria-hidden', 'true'); document.body.appendChild(torch);
    addEventListener('pointermove', function (e) { torch.classList.add('lit'); torch.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; }, { passive: true });
  }
  reveals();
  document.querySelectorAll('[data-obj]').forEach(turnObject);
  if (!saver) document.querySelectorAll('.hero img.bg,.pagehead .banner,.scribe img,.about-hero img,.tablet .scene,#gate-img').forEach(function (im) {
    if (im.complete && im.naturalWidth) bringAlive(im); else im.addEventListener('load', function () { bringAlive(im); }, { once: true });
  });
})();
