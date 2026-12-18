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
  // Goes through a normal link click so the wave transition runs when it is on.
  function go(href) {
    var a = document.createElement('a');
    a.href = href; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
  }
  function say(t) {
    var n = $('#say'); if (!n) return;
    n.textContent = ''; setTimeout(function () { n.textContent = t; }, 60);
  }

  /* ---------- the side menu (both pages) ---------- */
  (function () {
    var btn = $('.mb'), x = $('.rail .x'), shell = $('.shell'), scrim = $('.scrim');
    var wide = window.matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)');
    function set(open, back) {
      document.body.classList.toggle('nav-open', open);
      if (shell) shell.toggleAttribute('inert', open);
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && x) x.focus(); else if (back && btn && !wide.matches) btn.focus();
    }
    if (btn) btn.addEventListener('click', function () { set(true); });
    if (x) x.addEventListener('click', function () { set(false, true); });
    if (scrim) scrim.addEventListener('click', function () { set(false, true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) set(false, true);
    });
    var drop = function (e) { if (e.matches) set(false); };
    if (wide.addEventListener) wide.addEventListener('change', drop); else wide.addListener(drop);
  })();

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
      go('search/?q=' + encodeURIComponent(v) + (DEMO ? '&demo' : ''));
    });
    if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
      var focusIt = function () { inp.focus(); };
      if (window.__rtWait) window.__rtWait(focusIt); else focusIt();
    }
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
  function newTab(a) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  function hint() { var s = el('span', 'sr', ' (opens in a new tab)'); return s; }

  function showWeb(list) {
    clear(); out.setAttribute('aria-busy', 'false');
    if (!list.length) return message('No results for \u201C' + q + '\u201D', 'Check the spelling or try different words.');
    var wrap = el('div', 'list');
    list.forEach(function (r) {
      var card = el('article', 'r');
      card.appendChild(el('p', 'u', hostOf(r.url)));
      var h = el('h2'); var a = el('a', null, r.title); a.href = r.url; newTab(a); a.appendChild(hint()); h.appendChild(a);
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
      var li = el('li'); var a = el('a', 'pic'); a.href = r.url; newTab(a);
      var ph = el('span', 'ph'); var img = new Image();
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; img.src = r.thumb;
      img.addEventListener('error', function () { li.remove(); });
      ph.appendChild(img); a.appendChild(ph);
      a.appendChild(el('span', 't', r.title || hostOf(r.url)));
      a.appendChild(el('span', 'h', new URL(r.url).hostname.replace(/^www\./, '')));
      a.appendChild(hint());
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
    var key = 'rs:' + tab + ':' + q, hit = cacheGet(key);
    if (hit) return Promise.resolve(hit);
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 12000);
    return fetch(API + '/search?q=' + encodeURIComponent(q) + '&type=' + tab, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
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
  bindBar(form, function (v) {
    q = v; history.pushState(null, '', href(q, tab)); load();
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
