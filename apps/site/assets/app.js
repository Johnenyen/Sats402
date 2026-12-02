/* Sats402 — presentation-only script.
   Theme, search, reveals, FAQ, copy buttons, service filters, mobile menu,
   and the home payment console, which replays the recorded run.
   No dependencies. Touches no product behaviour. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Theme (dark mode, persisted) ---------- */
  var root = document.documentElement;
  var themeBtn = $('#theme-toggle');
  function setTheme(t) {
    if (t === 'dark') { root.setAttribute('data-theme', 'dark'); }
    else { root.removeAttribute('data-theme'); }
    try { localStorage.setItem('sats402-theme', t); } catch (e) {}
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      var moon = themeBtn.querySelector('.ic-moon');
      var sun = themeBtn.querySelector('.ic-sun');
      if (moon) moon.style.display = t === 'dark' ? 'none' : '';
      if (sun) sun.style.display = t === 'dark' ? '' : 'none';
    }
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem('sats402-theme'); } catch (e) {}
  setTheme(savedTheme === 'dark' ? 'dark' : 'light');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menu-toggle');
  var nav = $('.nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- Scroll reveals ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Copy buttons ---------- */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var done = function () {
        var old = btn.textContent;
        btn.textContent = 'copied!';
        setTimeout(function () { btn.textContent = old; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else { done(); }
    });
  });

  /* ---------- FAQ accordion ---------- */
  $$('.faq-item').forEach(function (item) {
    var q = $('.faq-q', item);
    if (!q) return;
    q.addEventListener('click', function () {
      var wasOpen = item.classList.contains('open');
      $$('.faq-item.open').forEach(function (o) { o.classList.remove('open'); });
      if (!wasOpen) item.classList.add('open');
      q.setAttribute('aria-expanded', wasOpen ? 'false' : 'true');
    });
  });

  /* ---------- Service filters (home) ---------- */
  $$('.filter-pill').forEach(function (pill) {
    pill.addEventListener('click', function () {
      $$('.filter-pill').forEach(function (p) { p.classList.remove('on'); });
      pill.classList.add('on');
      var f = pill.getAttribute('data-filter');
      $$('.service-card').forEach(function (card) {
        var show = f === 'all' || card.getAttribute('data-category') === f;
        card.classList.toggle('hidden', !show);
      });
    });
  });

  /* ---------- Search (Ctrl-K) ---------- */
  var INDEX = [
    { t: 'Home', k: 'page', u: '/', m: 'pay per call' },
    { t: 'Requirements', k: 'page', u: '/requirements', m: 'Bounty #6 · 4 / 4 met' },
    { t: 'Try it — live services', k: 'page', u: '/services', m: 'run a real payment' },
    { t: 'Verify a settlement', k: 'page', u: '/verify', m: 'read-only daemon lookup' },
    { t: 'Docs — how Sats402 works', k: 'page', u: '/docs', m: 'protocol, end to end' },
    { t: 'BTC market price feed', k: 'service', u: '/services#price', m: '5 sats / call' },
    { t: 'Bitcoin fee estimates', k: 'service', u: '/services#fees', m: '5 sats / call' },
    { t: 'Tachi network state', k: 'service', u: '/services#network', m: '5 sats / call' },
    { t: 'Grounded AI completion', k: 'service', u: '/services#inference', m: '50 sats / call' },
    { t: 'Run a real payment', k: 'demo', u: '/services#run-demo', m: 'one real settlement' },
    { t: 'The recorded run', k: 'evidence', u: '/services#run', m: '20 / 20 · 5,492 ms p50' },
    { t: 'The flow — ask, 402, pay, prove', k: 'docs', u: '/docs', m: 'four steps' },
    { t: 'Wire format', k: 'docs', u: '/docs', m: 'three x402 v2 headers' },
    { t: 'Payment scheme — exact on Tachi', k: 'docs', u: '/docs', m: 'sat strings, exact match' },
    { t: 'Settlement', k: 'docs', u: '/docs', m: 'client signs tachi_tx' },
    { t: 'Replay protection', k: 'docs', u: '/docs', m: 'consumed once' },
    { t: 'Verifying a settlement', k: 'docs', u: '/docs', m: 'web, CLI, library' },
    { t: 'Errors', k: 'docs', u: '/docs', m: '402 and 500 codes' },
    { t: 'Quickstart', k: 'docs', u: '/docs', m: 'paywall and agent code' },
    { t: 'SDK for agent payments', k: 'requirement', u: '/requirements#req-1', m: 'agent-to-agent and agent-to-service' },
    { t: 'Standard x402 protocol support', k: 'requirement', u: '/requirements#req-2', m: 'exact scheme, OpenAPI 3.1' },
    { t: 'Native sats settlement on Tachi', k: 'requirement', u: '/requirements#req-3', m: 'tachi_tx, keyless verify' },
    { t: 'Example application', k: 'requirement', u: '/requirements#req-4', m: 'cold-start demo, 20-call burst' },
    { t: 'Verify a full payment payload', k: 'verify', u: '/verify', m: 'signature and settlement checks' },
    { t: 'From the command line', k: 'verify', u: '/verify', m: 'sats402 verify <txid>' }
  ];
  var overlay = $('#search-overlay');
  var input = $('#search-input');
  var results = $('#search-results');
  var sel = -1;
  function closeSearch() {
    if (overlay) overlay.classList.remove('open');
    sel = -1;
  }
  function openSearch() {
    if (!overlay) return;
    overlay.classList.add('open');
    if (input) { input.value = ''; renderSearch(''); input.focus(); }
  }
  function renderSearch(q) {
    if (!results) return;
    var query = (q || '').trim().toLowerCase();
    var hits = INDEX.filter(function (it) {
      return !query || (it.t + ' ' + it.k + ' ' + it.m).toLowerCase().indexOf(query) !== -1;
    }).slice(0, 8);
    sel = -1;
    if (!hits.length) {
      results.innerHTML = '<div class="search-empty">Nothing on the site matches that.</div>';
      return;
    }
    results.innerHTML = hits.map(function (it, i) {
      return '<button type="button" class="search-hit" data-i="' + i + '" data-u="' + it.u + '">' +
        '<span class="kind">' + it.k + '</span><span>' + it.t + '</span>' +
        '<span class="meta">' + it.m + '</span></button>';
    }).join('');
    $$('.search-hit', results).forEach(function (b) {
      b.addEventListener('click', function () { window.location.href = b.getAttribute('data-u'); });
    });
  }
  function moveSel(d) {
    var items = $$('.search-hit', results);
    if (!items.length) return;
    sel = (sel + d + items.length) % items.length;
    items.forEach(function (b, i) { b.classList.toggle('sel', i === sel); });
    if (items[sel]) items[sel].scrollIntoView({ block: 'nearest' });
  }
  if (overlay && input && results) {
    input.addEventListener('input', function () { renderSearch(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
      else if (e.key === 'Enter') {
        var items = $$('.search-hit', results);
        var target = sel >= 0 ? items[sel] : items[0];
        if (target) window.location.href = target.getAttribute('data-u');
      }
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSearch(); });
  }
  $$('[data-open-search]').forEach(function (b) {
    b.addEventListener('click', openSearch);
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    else if (e.key === 'Escape') { closeSearch(); }
  });

  /* ---------- Payment console (home): replays the recorded run ---------- */
  var consoleEl = $('#pay-console');
  if (consoleEl) {
    var payBtn = $('#console-pay');
    var resetBtn = $('#console-reset');
    var trace = $('#console-trace');
    var finalityEl = $('#console-finality');
    var lines = [
      { h: '<span class="dim">$ agent &rarr; POST /api/services/inference</span>' },
      { h: '&larr; <span class="amt">402 PAYMENT-REQUIRED</span> &middot; 50 sats &middot; payee 6267b312&hellip;a7702338f' },
      { h: '<span class="ok">&#10003; policy:</span> per-call cap 60 &middot; session budget 400 &middot; payee allowlisted' },
      { h: '&rarr; <span class="amt">tachi_tx</span> broadcast &middot; 50 sats &rarr; inference service' },
      { h: '<span class="ok">&#10003; committed</span> &middot; ec663777&hellip;ecd920a &middot; epoch 1256790' },
      { h: '&rarr; inference service buys the fact &middot; 5 sats' },
      { h: '<span class="ok">&#10003; committed</span> &middot; 2404dcce&hellip;f4ea5 &middot; epoch 1256791' },
      { h: '&larr; <span class="ok">200 OK &middot; PAYMENT-RESPONSE</span> &middot; answer delivered, grounded in the paid fact' }
    ];
    var timers = [];
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function resetConsole() {
      clearTimers();
      trace.innerHTML = '<div class="console-line on"><span class="dim">Recorded run &middot; Oct 16, 2026 &middot; tachi-signet-1</span></div>' +
        '<div class="console-line on"><span class="dim">Press "Replay the payment" to walk the run.</span></div>';
      if (finalityEl) finalityEl.textContent = 'finality: —';
      if (payBtn) { payBtn.disabled = false; payBtn.classList.remove('paid'); payBtn.textContent = 'Replay the payment · 50 sats'; }
      if (resetBtn) resetBtn.style.display = 'none';
    }
    if (payBtn) {
      payBtn.addEventListener('click', function () {
        clearTimers();
        payBtn.disabled = true;
        payBtn.textContent = 'Replaying the recorded run…';
        trace.innerHTML = '';
        lines.forEach(function (ln, i) {
          timers.push(setTimeout(function () {
            var div = document.createElement('div');
            div.className = 'console-line on';
            div.innerHTML = ln.h;
            trace.appendChild(div);
            if (i === lines.length - 1) {
              if (finalityEl) finalityEl.textContent = 'finality: 5,492 ms · 20/20 settled';
              payBtn.classList.add('paid');
              payBtn.textContent = 'Paid · 50 sats';
              if (resetBtn) resetBtn.style.display = '';
            }
          }, 650 * (i + 1)));
        });
      });
    }
    if (resetBtn) resetBtn.addEventListener('click', resetConsole);
    resetConsole();
  }
})();
