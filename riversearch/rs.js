(function () {
  'use strict';
  var page = document.body.getAttribute('data-page');
  var qs = new URLSearchParams(location.search);
  var DEMO = qs.has('demo');
  var API = String(window.RS_API || '').replace(/\/+$/, '');

  function $(s, r) { return (r || document).querySelector(s); }
  function isUrl(v) {
    try { var u = new URL(v); return u.protocol === 'http:' || u.protocol === 'https:'; } catch (e) { return false; }
  }
  function safeUrl(v) {
    try { var u = new URL(v); return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : ''; } catch (e) { return ''; }
  }
  function str(v, n) { return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n || 400) : ''; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function say(t) {
    var n = $('#say'); if (!n) return;
    n.textContent = ''; setTimeout(function () { n.textContent = t; }, 60);
  }

  /* ---------- settings and recent searches (this device only) ---------- */
  var REGIONS = { '': null, 'gb-en': ['gb', 'en'], 'us-en': ['us', 'en'], 'ca-en': ['ca', 'en'], 'ca-fr': ['ca', 'fr'], 'ie-en': ['ie', 'en'], 'au-en': ['au', 'en'], 'nz-en': ['nz', 'en'] };
  var S = readSettings();
  function readSettings() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem('rs.settings') || '{}') || {}; } catch (e) {}
    return {
      save: s.save !== false,
      newtab: s.newtab === true,
      region: Object.prototype.hasOwnProperty.call(REGIONS, s.region) ? s.region : '',
      size: s.size === 'large' ? 'large' : 'normal'
    };
  }
  function writeSettings() { try { localStorage.setItem('rs.settings', JSON.stringify(S)); } catch (e) {} }
  function readRecent() {
    try {
      var a = JSON.parse(localStorage.getItem('rs.recent') || '[]');
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 20) : [];
    } catch (e) { return []; }
  }
  function writeRecent(a) { try { localStorage.setItem('rs.recent', JSON.stringify(a)); } catch (e) {} }
  var BASE = page === 'home' ? 'search/' : './';
  var listEl = $('#recent'), noneEl = $('#rec-none'), countEl = $('#st-count'), clearBtn = $('#st-clear');
  function renderRecent() {
    var a = readRecent();
    listEl.textContent = '';
    if (S.save) a.forEach(function (t) {
      var li = el('li'), l = el('a', 'rr', t);
      l.href = BASE + '?q=' + encodeURIComponent(t) + (DEMO ? '&demo' : '');
      li.appendChild(l); listEl.appendChild(li);
    });
    noneEl.hidden = S.save && a.length > 0;
    noneEl.textContent = !S.save ? 'Recent searches are off.' : (a.length ? '' : 'Your searches show here.');
    countEl.textContent = a.length ? a.length + ' saved on this device' : 'None saved';
    clearBtn.disabled = !a.length;
  }
  function remember(v) {
    if (!S.save || !v) return;
    var a = readRecent().filter(function (x) { return x.toLowerCase() !== v.toLowerCase(); });
    a.unshift(v); writeRecent(a.slice(0, 20)); renderRecent();
  }
  function applySize() {
    if (S.size === 'large') document.documentElement.setAttribute('data-ts', 'large');
    else document.documentElement.removeAttribute('data-ts');
  }
  function region() {
    var r = REGIONS[S.region];
    return r ? '&gl=' + r[0] + '&hl=' + r[1] : '';
  }

  /* ---------- the sidebar (both pages) ---------- */
  var root = document.documentElement, rail = $('#rail'), tg = $('.tg', rail), mb = $('.mb');
  var shell = $('.shell'), scrim = $('.scrim');
  var wide = window.matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)');
  function isOpen() { return wide.matches ? root.classList.contains('ro') : document.body.classList.contains('nav-open'); }
  function paint() {
    var open = isOpen();
    tg.setAttribute('aria-expanded', open ? 'true' : 'false');
    tg.setAttribute('aria-label', open ? 'Close sidebar' : 'Open sidebar');
    if (mb) mb.setAttribute('aria-expanded', open && !wide.matches ? 'true' : 'false');
    if (shell) shell.toggleAttribute('inert', open && !wide.matches);
    // names show as tooltips only while the rail is narrow and shows icons alone
    [].forEach.call(rail.querySelectorAll('.ri[data-t]'), function (n) {
      if (wide.matches && !open) n.title = n.getAttribute('data-t'); else n.removeAttribute('title');
    });
    tg.title = open ? 'Close sidebar' : 'Open sidebar';
  }
  function setOpen(open, back) {
    if (wide.matches) {
      root.classList.toggle('ro', open);
      try { localStorage.setItem('rs.rail', open ? '1' : '0'); } catch (e) {}
    } else {
      document.body.classList.toggle('nav-open', open);
      paint();
      if (open) tg.focus(); else if (back && mb) mb.focus();
      return;
    }
    paint();
  }
  tg.addEventListener('click', function () { setOpen(!isOpen(), true); });
  if (mb) mb.addEventListener('click', function () { setOpen(true); });
  scrim.addEventListener('click', function () { setOpen(false, true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !wide.matches && document.body.classList.contains('nav-open') && !$('dialog[open]')) setOpen(false, true);
  });
  var swap = function () {
    document.body.classList.remove('nav-open');
    var on = false; try { on = localStorage.getItem('rs.rail') === '1'; } catch (e) {}
    root.classList.toggle('ro', wide.matches && on);
    paint();
  };
  if (wide.addEventListener) wide.addEventListener('change', swap); else wide.addListener(swap);

  /* ---------- panels: settings, privacy, credits ---------- */
  var opener = null;
  [].forEach.call(document.querySelectorAll('dialog.panel'), function (d) {
    $('.px', d).addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () {
      var back = opener && opener.offsetParent !== null && getComputedStyle(opener).visibility !== 'hidden' ? opener : (wide.matches ? tg : mb);
      opener = null; if (back) back.focus();
    });
  });
  [].forEach.call(rail.querySelectorAll('[data-panel]'), function (b) {
    b.addEventListener('click', function () {
      var d = $('#d-' + b.getAttribute('data-panel'));
      opener = b;
      if (!wide.matches) setOpen(false);
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    });
  });

  /* settings controls */
  [].forEach.call(document.querySelectorAll('.sw'), function (b) {
    var k = b.getAttribute('data-k');
    b.setAttribute('aria-checked', S[k] ? 'true' : 'false');
    b.addEventListener('click', function () {
      S[k] = !S[k]; b.setAttribute('aria-checked', S[k] ? 'true' : 'false'); writeSettings();
      if (k === 'save') renderRecent();
      if (k === 'newtab' && page === 'results') retarget();
    });
  });
  var regionSel = $('#st-region');
  regionSel.value = S.region;
  regionSel.addEventListener('change', function () {
    S.region = Object.prototype.hasOwnProperty.call(REGIONS, regionSel.value) ? regionSel.value : '';
    writeSettings(); if (page === 'results') load();
  });
  [].forEach.call(document.querySelectorAll('input[name=size]'), function (r) {
    r.checked = r.value === S.size;
    r.addEventListener('change', function () { if (r.checked) { S.size = r.value; writeSettings(); applySize(); } });
  });
  clearBtn.addEventListener('click', function () { writeRecent([]); renderRecent(); say('Recent searches cleared.'); });
  renderRecent(); paint();

  // on the home page "New search" just puts the cursor back in the search box
  var newBtn = $('#new');
  if (page === 'home' && newBtn) newBtn.addEventListener('click', function (e) {
    e.preventDefault(); if (!wide.matches) setOpen(false);
    var i = $('.bar input'); if (i) { i.focus(); i.select(); }
  });

  /* ---------- the search bar (both pages) ---------- */
  function bindBar(form, onSearch) {
    var input = $('input', form);
    function sync() { form.classList.toggle('url', isUrl(input.value.trim())); }
    input.addEventListener('input', sync);
    sync();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) {
        form.classList.remove('nudge'); void form.offsetWidth; form.classList.add('nudge');
        input.focus(); say('Type what you want to find, then press Search.');
        return;
      }
      if (isUrl(v)) { location.assign(v); return; }   // a typed web address opens that page
      onSearch(v);
    });
    return input;
  }

  /* ---------- home ---------- */
  if (page === 'home') {
    var f = $('.bar');
    var inp = bindBar(f, function (v) {
      location.assign('search/?q=' + encodeURIComponent(v) + (DEMO ? '&demo' : ''));
    });
    if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) inp.focus();
    return;
  }

  /* ---------- results ---------- */
  var out = $('#out'), form = $('.bar'), input = $('input', form);
  var tabWeb = $('#t-web'), tabImg = $('#t-img');
  var q = '', tab = 'web', token = 0;

  function readUrl() {
    var p = new URLSearchParams(location.search);
    q = str(p.get('q'), 300);
    tab = p.get('type') === 'images' ? 'images' : 'web';
  }
  function href(query, type) {
    return '?q=' + encodeURIComponent(query) + (type === 'images' ? '&type=images' : '') + (DEMO ? '&demo' : '');
  }
  function setTabs() {
    tabWeb.href = href(q, 'web'); tabImg.href = href(q, 'images');
    tabWeb.toggleAttribute('aria-current', tab === 'web'); tabImg.toggleAttribute('aria-current', tab === 'images');
    if (tab === 'web') tabWeb.setAttribute('aria-current', 'page'); else tabImg.setAttribute('aria-current', 'page');
  }
  function clear() { out.textContent = ''; }
  function wait() {
    clear(); out.setAttribute('aria-busy', 'true');
    var w = el('div', 'wait'); w.setAttribute('role', 'status');
    w.appendChild(el('span', null, 'Searching\u2026')); w.appendChild(el('i'));
    out.appendChild(w);
  }
  function message(title, text, retry) {
    clear(); out.setAttribute('aria-busy', 'false');
    var m = el('div', 'msg'); m.appendChild(el('h2', null, title)); m.appendChild(el('p', null, text));
    if (retry) {
      var b = el('button', 'btn', 'Try again'); b.type = 'button';
      b.addEventListener('click', function () { load(); });
      m.appendChild(b);
    }
    out.appendChild(m);
  }
  function hostOf(u) {
    var x = new URL(u);
    var path = x.pathname.split('/').filter(Boolean).slice(0, 2).join(' \u203A ');
    return x.hostname.replace(/^www\./, '') + (path ? ' \u203A ' + path : '');
  }
  // A result opens in the same tab, or in a new one when Settings says so.
  function mark(a) {
    var old = $('.nt', a); if (old) old.remove();
    if (S.newtab) {
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.appendChild(el('span', 'sr nt', ' (opens in a new tab)'));
    } else { a.removeAttribute('target'); a.rel = 'noopener noreferrer'; }
  }
  function retarget() { [].forEach.call(out.querySelectorAll('.r h2 a, a.pic'), mark); }

  function showWeb(list) {
    clear(); out.setAttribute('aria-busy', 'false');
    if (!list.length) return message('No results for \u201C' + q + '\u201D', 'Check the spelling or try different words.');
    var wrap = el('div', 'list');
    list.forEach(function (r) {
      var card = el('article', 'r');
      card.appendChild(el('p', 'u', hostOf(r.url)));
      var h = el('h2'); var a = el('a', null, r.title); a.href = r.url; mark(a); h.appendChild(a);
      card.appendChild(h);
      if (r.snippet) card.appendChild(el('p', 's', r.snippet));
      wrap.appendChild(card);
    });
    out.appendChild(wrap);
    say(list.length + ' results for ' + q);
  }
  function showImages(list) {
    clear(); out.setAttribute('aria-busy', 'false');
    if (!list.length) return message('No images for \u201C' + q + '\u201D', 'Check the spelling or try different words.');
    var ul = el('ul', 'pics');
    list.forEach(function (r) {
      var li = el('li'); var a = el('a', 'pic'); a.href = r.url;
      var ph = el('span', 'ph'); var img = new Image();
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; img.src = r.thumb;
      img.addEventListener('error', function () { li.remove(); });
      ph.appendChild(img); a.appendChild(ph);
      a.appendChild(el('span', 't', r.title || hostOf(r.url)));
      a.appendChild(el('span', 'h', new URL(r.url).hostname.replace(/^www\./, '')));
      mark(a);
      li.appendChild(a); ul.appendChild(li);
    });
    out.appendChild(ul);
    say(list.length + ' images for ' + q);
  }

  function normWeb(d) {
    return ((d && d.results) || []).map(function (r) {
      return { title: str(r.title, 200), url: safeUrl(r.url), snippet: str(r.snippet, 400) };
    }).filter(function (r) { return r.title && r.url; });
  }
  function normImg(d) {
    return ((d && d.images) || []).map(function (r) {
      return { title: str(r.title, 160), thumb: safeUrl(r.thumb), url: safeUrl(r.url) };
    }).filter(function (r) { return r.thumb && r.url; });
  }

  // Results are kept for this tab only (cleared when it closes) so Back does not search again.
  function cacheGet(k) {
    try { var v = JSON.parse(sessionStorage.getItem(k) || 'null'); return v && Date.now() - v.t < 600000 ? v.d : null; } catch (e) { return null; }
  }
  function cacheSet(k, d) { try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} }

  function fetchData() {
    if (DEMO) {
      return new Promise(function (ok, no) {
        var run = function () { setTimeout(function () { try { ok(window.RS_DEMO(q, tab)); } catch (x) { no(x); } }, 500); };
        if (window.RS_DEMO) return run();
        var s = document.createElement('script'); s.src = '../demo.js'; s.onload = run; s.onerror = no; document.head.appendChild(s);
      });
    }
    if (!API) return Promise.reject({ off: true });
    var key = 'rs:' + tab + ':' + S.region + ':' + q, hit = cacheGet(key);
    if (hit) return Promise.resolve(hit);
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 12000);
    return fetch(API + '/search?q=' + encodeURIComponent(q) + '&type=' + tab + region(), { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) {
        clearTimeout(timer);
        if (r.status === 429) throw { busy: true };
        if (!r.ok) throw new Error('bad');
        return r.json();
      })
      .then(function (d) { cacheSet(key, d); return d; })
      .catch(function (e) { clearTimeout(timer); throw e; });
  }

  function load() {
    var mine = ++token;
    document.title = q + ' \u2013 River Search';
    $('h1.sr').textContent = (tab === 'images' ? 'Image results for ' : 'Results for ') + q;
    setTabs(); wait();
    fetchData().then(function (d) {
      if (mine !== token) return;
      if (tab === 'images') showImages(normImg(d)); else showWeb(normWeb(d));
    }).catch(function (e) {
      if (mine !== token) return;
      if (e && e.off) message('Search is not available right now', 'Please try again later.');
      else if (e && e.busy) message('Too many searches', 'Wait a moment, then try again.', true);
      else message('Something went wrong', 'The results did not load.', true);
    });
  }

  readUrl();
  if (!q) { location.replace('../' + (DEMO ? '?demo' : '')); return; }
  input.value = q;
  remember(q);
  bindBar(form, function (v) {
    q = v; remember(q); history.pushState(null, '', href(q, tab)); load();
  });
  [tabWeb, tabImg].forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      var t = a === tabImg ? 'images' : 'web';
      if (t === tab) return;
      tab = t; history.pushState(null, '', href(q, tab)); load();
    });
  });
  addEventListener('popstate', function () { readUrl(); input.value = q; if (q) load(); });
  load();
})();
