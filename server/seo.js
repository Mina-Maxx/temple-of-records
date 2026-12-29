'use strict';

const fs = require('fs');
const path = require('path');
const visibility = require('./visibility');
const { publicImgOk, baseUrlOk } = require('./validators');
const { readJsonCached } = require('./json-cache');

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function plainText(s, max) {
  return String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 160);
}

function loc(v, lang, arabicEnabled = true) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (!arabicEnabled) return v.en || '';
  return v[lang] || v.en || v.ar || '';
}

// Dates are free text in the CMS; only a real YYYY-MM-DD may reach feeds, sitemap and JSON-LD.
function isoDay(v) {
  const m = /^\d{4}-\d{2}-\d{2}/.exec(String(v || ''));
  return m && !Number.isNaN(Date.parse(m[0])) ? m[0] : '';
}

// With Arabic off, an item without English text has no public page (injectDetailMeta answers 404).
function hasPage(item, arabicEnabled) {
  return arabicEnabled || !!((item.title && item.title.en) || (item.slug && item.slug.en));
}

function loadSettings(dataDir) {
  return readJsonCached(path.join(dataDir, 'site-settings.json'), {});
}

function loadCollections(dataDir) {
  const store = readJsonCached(path.join(dataDir, 'store.json'), {});
  return (store && store.collections) || {};
}

function loadSeo(dataDir) {
  return readJsonCached(path.join(dataDir, 'seo.json'), {});
}

function validBaseUrl(cfg) {
  return (cfg && baseUrlOk(cfg.base_url)) ? cfg.base_url.replace(/\/$/, '') : '';
}

function render404(root, arabicEnabled = true) {
  let html = '';
  const fname = arabicEnabled ? '404.html' : '404-en.html';
  try { html = fs.readFileSync(path.join(root, fname), 'utf8'); } catch {
    try { html = fs.readFileSync(path.join(root, '404.html'), 'utf8'); } catch { return 'Not found'; }
  }
  if (!/name=["']robots["']/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, '<head$1>\n<meta name="robots" content="noindex"/>');
  }
  return html;
}

function stripArabicFromHtml(html) {
  return html
    .replace(/<a\b[^>]*class=["'][^"']*pill-lang[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/<a\b[^>]*href=["'][^"']*-ar\.html[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/<link\b[^>]*hreflang=["']ar["'][^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*href=["'][^"']*feed-ar\.xml["'][^>]*>\s*/gi, '')
    .replace(/<meta\b[^>]*property=["']og:locale["'][^>]*>\s*/gi, '<meta property="og:locale" content="en_US"/>\n')
    .replace(/(https:\/\/fonts\.googleapis\.com\/css2\?[^"']+)/gi, (u) =>
      u.replace(/(?:&amp;|&)family=(?:Aref\+Ruqaa|IBM\+Plex\+Sans\+Arabic|Tajawal)[^&"]*/gi, '')
       .replace(/family=(?:Aref\+Ruqaa|IBM\+Plex\+Sans\+Arabic|Tajawal)[^&"]*(?:&amp;|&)/gi, '')
    );
}

function injectDetailMeta(html, pathname, url, root, dataDir, arabicEnabled = true) {
  const m = /^\/(article|challenge|investigation)-(ar|en)\.html$/.exec(pathname);
  if (!m) return { status: 200, html };

  const pageType = m[1];
  const lang = m[2];
  const colKey = pageType + 's';
  const idParam = url.searchParams.get('id') || url.searchParams.get('c') || url.searchParams.get('a') || '';
  if (!idParam) return { status: 200, html: arabicEnabled ? html : stripArabicFromHtml(html) };

  const pubCols = visibility.publicCollections(loadCollections(dataDir));
  const list = pubCols[colKey] || [];
  const item = list.find(x => x.id === idParam || (x.slug && (x.slug[lang] === idParam || x.slug.ar === idParam || x.slug.en === idParam)));
  if (!item || !hasPage(item, arabicEnabled)) {
    return { status: 404, html: render404(root, arabicEnabled) };
  }

  const cfg = loadSettings(dataDir);
  const baseUrl = validBaseUrl(cfg);
  const siteName = lang === 'ar' ? (cfg.name_ar || 'مينا مكس') : (cfg.name_en || 'Mina Max');
  const rawTitle = loc(item.seo_title, lang, arabicEnabled) || loc(item.title, lang, arabicEnabled) || item.id;
  const fullTitle = rawTitle + ' · ' + siteName;
  const desc = plainText(loc(item.meta_description, lang, arabicEnabled) || loc(item.excerpt, lang, arabicEnabled) || loc(item.summary, lang, arabicEnabled) || loc(item.description, lang, arabicEnabled), 160);

  let out = markEmptySections(html, dataDir, arabicEnabled)
    .replace(/<title>[\s\S]*?<\/title>/i, () => '<title>' + escHtml(fullTitle) + '</title>')   // function form: "$" in a title is literal
    .replace(/<meta\s+name=["']description["'][^>]*>\s*/gi, '');

  const tags = [];
  if (desc) tags.push('<meta name="description" content="' + escHtml(desc) + '"/>');

  if (baseUrl) {
    const slugAr = (item.slug && item.slug.ar) || item.id;
    const slugEn = (item.slug && item.slug.en) || item.id;
    const urlAr = baseUrl + '/' + pageType + '-ar.html?id=' + encodeURIComponent(slugAr);
    const urlEn = baseUrl + '/' + pageType + '-en.html?id=' + encodeURIComponent(slugEn);
    const curUrl = lang === 'ar' ? urlAr : urlEn;
    const imgPath = publicImgOk(item.image) ? item.image : 'assets/share.png';
    const imgUrl = baseUrl + '/' + imgPath;
    const ogType = pageType === 'article' ? 'article' : 'website';

    tags.push('<link rel="canonical" href="' + escHtml(curUrl) + '"/>');
    if (arabicEnabled) tags.push('<link rel="alternate" hreflang="ar" href="' + escHtml(urlAr) + '"/>');
    tags.push('<link rel="alternate" hreflang="en" href="' + escHtml(urlEn) + '"/>');
    tags.push('<link rel="alternate" hreflang="x-default" href="' + escHtml(urlEn) + '"/>');
    tags.push('<meta property="og:title" content="' + escHtml(fullTitle) + '"/>');
    if (desc) tags.push('<meta property="og:description" content="' + escHtml(desc) + '"/>');
    tags.push('<meta property="og:type" content="' + ogType + '"/>');
    tags.push('<meta property="og:url" content="' + escHtml(curUrl) + '"/>');
    tags.push('<meta property="og:image" content="' + escHtml(imgUrl) + '"/>');
    tags.push('<meta property="og:locale" content="' + (lang === 'ar' ? 'ar_EG' : 'en_US') + '"/>');
    tags.push('<meta name="twitter:card" content="summary_large_image"/>');
    tags.push('<meta name="twitter:title" content="' + escHtml(fullTitle) + '"/>');
    if (desc) tags.push('<meta name="twitter:description" content="' + escHtml(desc) + '"/>');
    tags.push('<meta name="twitter:image" content="' + escHtml(imgUrl) + '"/>');
  }

  const ld = {
    '@context': 'https://schema.org',
    '@type': pageType === 'article' ? 'Article' : (pageType === 'challenge' ? 'LearningResource' : 'CreativeWork'),
    headline: rawTitle,
    inLanguage: lang === 'ar' ? 'ar' : 'en',
    author: { '@type': 'Person', name: 'Mina Max' }
  };
  if (desc) ld.description = desc;
  const isoDate = isoDay(item.date);
  if (isoDate) { ld.datePublished = isoDate; ld.dateModified = isoDate; }
  if (Array.isArray(item.attack) && item.attack.length) ld.keywords = item.attack.join(', ');
  tags.push('<script type="application/ld+json">' + safeJsonLd(ld) + '</script>');

  out = out.replace('</head>', () => tags.join('\n') + '\n</head>');
  if (!arabicEnabled) out = stripArabicFromHtml(out);
  return { status: 200, html: out };
}

// Marks <body> with the sections that have nothing published, so menus never lead to an empty room.
// The marks disappear by themselves with the first published record.
function markEmptySections(html, dataDir, arabicEnabled) {
  const cols = visibility.publicCollections(loadCollections(dataDir));
  const empty = ['challenges', 'investigations', 'articles'].filter(k => !(cols[k] || []).some(x => hasPage(x, arabicEnabled)));
  if (!empty.length) return html;
  if (empty.length === 3) empty.push('all');
  return html.replace(/<body\b/i, () => '<body data-empty="' + empty.join(' ') + '"');
}

function injectStaticMeta(html, dataDir, arabicEnabled = true, pathname = '') {
  const cfg = loadSettings(dataDir);
  const baseUrl = validBaseUrl(cfg);
  let out = baseUrl
    ? html.replace(/https:\/\/mina-max\.website/g, baseUrl)
    : html
      .replace(/<link\s+rel=["']canonical["'][^>]*>\s*/gi, '')
      .replace(/<link\s+rel=["']alternate["'][^>]*hreflang=[^>]*>\s*/gi, '')
      .replace(/<meta\s+(?:property|name)=["'](?:og:url|og:image|twitter:image)["'][^>]*>\s*/gi, '');
  out = out.replace(/\n?<!-- seo:start -->[\s\S]*?<!-- seo:end -->/g, '');
  out = markEmptySections(out, dataDir, arabicEnabled);
  const seoCfg = loadSeo(dataDir);
  const lang = (arabicEnabled && /-ar\.html$/.test(pathname)) ? 'ar' : 'en';
  const d = (seoCfg && seoCfg[lang]) || {};
  if (d.description) {
    const escDesc = escHtml(String(d.description).replace(/\n/g, ' '));
    out = out
      .replace(/<meta\s+name=["']description["'][^>]*>\s*/gi, '')
      .replace(/<meta\s+property=["']og:description["'][^>]*>\s*/gi, '')
      .replace(/(<meta[^>]*name=["']viewport["'][^>]*\/?>)/i, m => m + '\n<meta name="description" content="' + escDesc + '"/>\n<meta property="og:description" content="' + escDesc + '"/>');
  }
  if (d.keywords) {
    const escKw = escHtml(String(d.keywords).replace(/\n/g, ' '));
    out = out
      .replace(/<meta\s+name=["']keywords["'][^>]*>\s*/gi, '')
      .replace(/(<meta[^>]*name=["']viewport["'][^>]*\/?>)/i, m => m + '\n<meta name="keywords" content="' + escKw + '"/>');
  }
  if (!arabicEnabled) out = stripArabicFromHtml(out);
  return out;
}

function renderSitemap(dataDir, arabicEnabled = true) {
  const baseUrl = validBaseUrl(loadSettings(dataDir));
  if (!baseUrl) return null;

  const visible = visibility.publicCollections(loadCollections(dataDir));
  const entries = [];
  const staticBases = ['index', 'challenges', 'investigations', 'articles', 'about'];
  const langs = arabicEnabled ? ['ar', 'en'] : ['en'];

  for (const b of staticBases) {
    for (const l of langs) {
      entries.push({
        loc: `${baseUrl}/${b}-${l}.html`,
        ar: arabicEnabled ? `${baseUrl}/${b}-ar.html` : '',
        en: `${baseUrl}/${b}-en.html`,
        lastmod: ''
      });
    }
  }
  for (const [key, page] of [['articles', 'article'], ['challenges', 'challenge'], ['investigations', 'investigation']]) {
    for (const item of visible[key] || []) {
      if (!hasPage(item, arabicEnabled)) continue;
      const slugAr = (item.slug && item.slug.ar) || item.id;
      const slugEn = (item.slug && item.slug.en) || item.id;
      const uAr = `${baseUrl}/${page}-ar.html?id=${encodeURIComponent(slugAr)}`;
      const uEn = `${baseUrl}/${page}-en.html?id=${encodeURIComponent(slugEn)}`;
      const lm = isoDay(item.date);
      if (arabicEnabled) entries.push({ loc: uAr, ar: uAr, en: uEn, lastmod: lm });
      entries.push({ loc: uEn, ar: arabicEnabled ? uAr : '', en: uEn, lastmod: lm });
    }
  }

  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    entries.map(e =>
      '<url><loc>' + escHtml(e.loc) + '</loc>' +
      (e.lastmod ? '<lastmod>' + escHtml(e.lastmod) + '</lastmod>' : '') +
      (e.ar ? '<xhtml:link rel="alternate" hreflang="ar" href="' + escHtml(e.ar) + '"/>' : '') +
      '<xhtml:link rel="alternate" hreflang="en" href="' + escHtml(e.en) + '"/>' +
      '<xhtml:link rel="alternate" hreflang="x-default" href="' + escHtml(e.en) + '"/>' +
      '</url>'
    ).join('\n') +
    '\n</urlset>';
}

function renderFeed(lang, dataDir, arabicEnabled = true) {
  const cfg = loadSettings(dataDir);
  const baseUrl = validBaseUrl(cfg);
  if (!baseUrl) return null;

  const visible = visibility.publicCollections(loadCollections(dataDir));
  const articles = (visible.articles || []).filter(a => hasPage(a, arabicEnabled));
  const isAr = lang === 'ar';
  const siteName = isAr ? (cfg.name_ar || 'مينا مكس') : (cfg.name_en || 'Mina Max');
  const feedUrl = `${baseUrl}/${isAr ? 'feed-ar.xml' : 'feed.xml'}`;
  const updated = (articles.map(a => isoDay(a.date)).filter(Boolean).sort().pop() || '2026-01-01') + 'T00:00:00Z';

  const itemsXml = articles.map(a => {
    const slug = (a.slug && a.slug[lang]) || a.id;
    const link = `${baseUrl}/article-${lang}.html?id=${encodeURIComponent(slug)}`;
    const title = loc(a.title, lang, arabicEnabled) || a.id;
    const summary = plainText(loc(a.excerpt, lang, arabicEnabled) || '', 300);
    const upd = (isoDay(a.date) || '2026-01-01') + 'T00:00:00Z';
    return `<entry><title>${escHtml(title)}</title><link href="${escHtml(link)}"/><id>${escHtml(link)}</id><updated>${escHtml(upd)}</updated><summary>${escHtml(summary)}</summary></entry>`;
  }).join('\n');

  return '<?xml version="1.0" encoding="utf-8"?>\n' +
    '<feed xmlns="http://www.w3.org/2005/Atom">\n' +
    `<title>${escHtml(siteName)}</title>\n` +
    `<link href="${escHtml(feedUrl)}" rel="self"/>\n` +
    `<link href="${escHtml(baseUrl + '/articles-' + lang + '.html')}"/>\n` +
    `<id>${escHtml(feedUrl)}</id>\n` +
    `<updated>${escHtml(updated)}</updated>\n` +
    itemsXml + '\n</feed>';
}

function renderRobots(dataDir) {
  const baseUrl = validBaseUrl(loadSettings(dataDir));
  const lines = ['User-agent: *', 'Allow: /', 'Disallow: /admin/', 'Disallow: /api/'];
  if (baseUrl) lines.push('Sitemap: ' + baseUrl + '/sitemap.xml');
  return lines.join('\n') + '\n';
}

module.exports = { escHtml, safeJsonLd, render404, injectDetailMeta, injectStaticMeta, renderSitemap, renderFeed, renderRobots, loadSettings, loadCollections };
