/* Sats402 — presentation-only script.
   Marquee, header shrink, theme, search, reveals, FAQ, copy buttons,
   service filters, mobile menu, and the home payment console, which
   replays the recorded run. No dependencies. Touches no product behaviour. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Marquee: duplicate items for a seamless loop ---------- */
  var track = $('#marqueeTrack');
  if (track) { track.innerHTML += track.innerHTML; }

  /* ---------- Header pill shrinks on scroll ---------- */
  var wrap = $('#headerWrap');
  if (wrap) {
    var onScroll = function () {
      if (window.scrollY > 50) { wrap.classList.add('scrolled'); }
      else { wrap.classList.remove('scrolled'); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Theme (dark mode, persisted) ---------- */
  var root = document.documentElement;
  var themeBtn = $('#themeBtn');
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    var dark = theme === 'dark';
    if (themeBtn) {
      var moon = themeBtn.querySelector('.ic-moon');
      var sun = themeBtn.querySelector('.ic-sun');
      if (moon) moon.style.display = dark ? 'none' : 'block';
      if (sun) sun.style.display = dark ? 'block' : 'none';
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem('sats402-theme'); } catch (e) {}
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('sats402-theme', next); } catch (e) {}
      applyTheme(next);
    });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menuBtn');
  var mobileMenu = $('#mobileMenu');
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () {
      var open = mobileMenu.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', mobileMenu).forEach(function (a) {
      a.addEventListener('click', function () {
        mobileMenu.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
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

  /* ---------- FAQ accordion, one open at a time ---------- */
  var faqItems = $$('.faq-item');
  function openFaq(index) {
    faqItems.forEach(function (other, i) {
      var open = i === index;
      other.classList.toggle('open', open);
      var q = $('.faq-q', other);
      if (q) q.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  faqItems.forEach(function (item, i) {
    var q = $('.faq-q', item);
    if (!q) return;
    q.addEventListener('click', function () {
      var wasOpen = item.classList.contains('open');
      faqItems.forEach(function (other) {
        other.classList.remove('open');
        var oq = $('.faq-q', other);
        if (oq) oq.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('open');
        q.setAttribute('aria-expanded', 'true');
      }
    });
  });
  /* Open a specific FAQ when search on another page asked for it. */
  try {
    var pendingFaq = sessionStorage.getItem('sats402-open-faq');
    if (pendingFaq !== null && faqItems.length) {
      sessionStorage.removeItem('sats402-open-faq');
      openFaq(parseInt(pendingFaq, 10) || 0);
    }
  } catch (e) {}

  /* ---------- Service filters ---------- */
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

  /* ---------- Payment console (home): replays the recorded run ---------- */
  var traceEl = $('#consoleTrace');
  if (traceEl) {
    var roundTripEl = $('#consoleRoundTrip');
    var payBtn = $('#consolePay');
    var resetBtn = $('#consoleReset');
    var TRACE = [
      { cls: 'cmd', text: '$ agent \u2192 POST /api/services/inference' },
      { cls: 'req', text: '\u2190 402 PAYMENT-REQUIRED \u00b7 50 sats \u00b7 payee 6267b312\u2026a7702338f' },
      { cls: 'ok',  text: '\u2713 policy: per-call cap 50 \u00b7 session budget 500 \u00b7 payee allowlisted' },
      { cls: 'req', text: '\u2192 tachi_tx broadcast \u00b7 50 sats \u2192 inference service' },
      { cls: 'ok',  text: '\u2713 committed \u00b7 ec663777\u2026ecd920a \u00b7 epoch 1256790' },
      { cls: 'req', text: '\u2192 inference service buys the fact \u00b7 5 sats' },
      { cls: 'ok',  text: '\u2713 committed \u00b7 2404dcce\u2026f4ea5 \u00b7 epoch 1256791' },
      { cls: 'req', text: '\u2190 200 OK \u00b7 PAYMENT-RESPONSE \u00b7 answer delivered, grounded in the paid fact' }
    ];
    var ROUNDTRIP = 'p50 round-trip: 5,476 ms \u00b7 20/20 settled \u00b7 buyer spent 171 sats in the run';
    var replayTimer = null;
    var lineHTML = function (text) {
      return text
        .replace(/([0-9a-f]{6,}\u2026[0-9a-f]{4,})/g, '<span class="dim">$1</span>')
        .replace(/(epoch \d+)/g, '<span class="dim">$1</span>');
    };
    var renderLines = function (lines) {
      traceEl.innerHTML = '';
      lines.forEach(function (line) {
        var div = document.createElement('div');
        div.className = 'line ' + line.cls;
        div.innerHTML = lineHTML(line.text);
        traceEl.appendChild(div);
      });
    };
    var fillConsole = function () {
      if (replayTimer) { clearTimeout(replayTimer); replayTimer = null; }
      renderLines(TRACE);
      if (roundTripEl) roundTripEl.textContent = ROUNDTRIP;
      if (payBtn) { payBtn.textContent = 'Replay the payment \u00b7 50 sats'; payBtn.classList.remove('paid'); }
    };
    var replay = function () {
      if (replayTimer) { clearTimeout(replayTimer); }
      renderLines([]);
      if (roundTripEl) roundTripEl.textContent = 'p50 round-trip: \u2014';
      if (payBtn) { payBtn.textContent = 'Replaying\u2026'; payBtn.classList.remove('paid'); }
      var i = 0;
      (function step() {
        if (i < TRACE.length) {
          var div = document.createElement('div');
          div.className = 'line ' + TRACE[i].cls;
          div.innerHTML = lineHTML(TRACE[i].text);
          traceEl.appendChild(div);
          i++;
          replayTimer = setTimeout(step, 420);
        } else {
          if (roundTripEl) roundTripEl.textContent = ROUNDTRIP;
          if (payBtn) { payBtn.textContent = 'Paid \u00b7 50 sats'; payBtn.classList.add('paid'); }
          replayTimer = null;
        }
      })();
    };
    if (payBtn) payBtn.addEventListener('click', replay);
    if (resetBtn) resetBtn.addEventListener('click', fillConsole);
    fillConsole();
  }

  /* ---------- Search (Ctrl-K) ---------- */
  var HOME_INDEX = [
    { title: 'What it does', kind: 'Section', target: '#what' },
    { title: 'The numbers so far', kind: 'Section', target: '#numbers' },
    { title: 'Watch the run', kind: 'Section', target: '#run' },
    { title: 'Live services', kind: 'Section', target: '#services' },
    { title: 'Example proofs', kind: 'Section', target: '#proofs' },
    { title: 'For builders', kind: 'Section', target: '#builders' },
    { title: 'FAQ', kind: 'Section', target: '#faq' },
    { title: 'BTC market price feed \u00b7 5 sats', kind: 'Service \u00b7 GET /api/services/price', target: '#services' },
    { title: 'Bitcoin fee estimates \u00b7 5 sats', kind: 'Service \u00b7 GET /api/services/fees', target: '#services' },
    { title: 'Tachi network state \u00b7 5 sats', kind: 'Service \u00b7 GET /api/services/network', target: '#services' },
    { title: 'Grounded AI completion \u00b7 50 sats', kind: 'Service \u00b7 POST /api/services/inference', target: '#services' },
    { title: 'What is Sats402?', kind: 'Question', target: '#faq', faq: 0 },
    { title: 'How does a payment work?', kind: 'Question', target: '#faq', faq: 1 },
    { title: 'How much does a call cost?', kind: 'Question', target: '#faq', faq: 2 },
    { title: 'How do I verify a settlement?', kind: 'Question', target: '#faq', faq: 3 },
    { title: 'What happens if I pay the wrong amount?', kind: 'Question', target: '#faq', faq: 4 },
    { title: 'What does the agent check before paying?', kind: 'Question', target: '#faq', faq: 5 },
    { title: 'Spend policy in the SDK', kind: 'What it does \u00b7 S', target: '#what' },
    { title: 'Agent signs its own transaction', kind: 'What it does \u00b7 A', target: '#what' },
    { title: 'Three requests, that\u2019s the protocol', kind: 'What it does \u00b7 T', target: '#what' },
    { title: 'Settlement committed on-chain', kind: 'What it does \u00b7 S', target: '#what' },
    { title: '402 pay-per-request', kind: 'What it does \u00b7 402', target: '#what' },
    { title: '50 sats \u00b7 buy the answer', kind: 'Proof \u00b7 epoch 1256790', target: '#proofs' },
    { title: '5 sats \u00b7 buy the fact', kind: 'Proof \u00b7 epoch 1256791', target: '#proofs' },
    { title: '20/20 settled', kind: 'Proof \u00b7 burst', target: '#proofs' },
    { title: 'Run a real payment', kind: 'Action', target: '#services' },
    { title: 'Verify a settlement', kind: 'Action', target: '#proofs' }
  ];
  var PAGE_INDEX = [
    { title: 'Home', kind: 'Page', target: '/' },
    { title: 'Requirements', kind: 'Page \u00b7 Bounty #6', target: '/requirements' },
    { title: 'Try it \u2014 live services', kind: 'Page \u00b7 run a real payment', target: '/services' },
    { title: 'Verify a settlement', kind: 'Page \u00b7 read-only daemon lookup', target: '/verify' },
    { title: 'Docs \u2014 how Sats402 works', kind: 'Page \u00b7 protocol, end to end', target: '/docs' },
    { title: 'BTC market price feed', kind: 'Service \u00b7 5 sats / call', target: '/services#price' },
    { title: 'Bitcoin fee estimates', kind: 'Service \u00b7 5 sats / call', target: '/services#fees' },
    { title: 'Tachi network state', kind: 'Service \u00b7 5 sats / call', target: '/services#network' },
    { title: 'Grounded AI completion', kind: 'Service \u00b7 50 sats / call', target: '/services#inference' },
    { title: 'Run a real payment', kind: 'Demo', target: '/services#run-demo' },
    { title: 'The recorded run', kind: 'Evidence \u00b7 20 / 20 \u00b7 5,476 ms p50', target: '/services#run' },
    { title: 'The flow \u2014 ask, 402, pay, prove', kind: 'Docs', target: '/docs' },
    { title: 'Wire format', kind: 'Docs \u00b7 three x402 v2 headers', target: '/docs' },
    { title: 'Payment scheme \u2014 exact on Tachi', kind: 'Docs \u00b7 sat strings, exact match', target: '/docs' },
    { title: 'Settlement', kind: 'Docs \u00b7 client signs tachi_tx', target: '/docs' },
    { title: 'Replay protection', kind: 'Docs \u00b7 consumed once', target: '/docs' },
    { title: 'Verifying a settlement', kind: 'Docs \u00b7 web, CLI, library', target: '/docs' },
    { title: 'Errors', kind: 'Docs \u00b7 402 and 500 codes', target: '/docs' },
    { title: 'Quickstart', kind: 'Docs \u00b7 paywall and agent code', target: '/docs' },
    { title: 'SDK for agent payments', kind: 'Requirement \u00b7 agent-to-agent and agent-to-service', target: '/requirements#req-1' },
    { title: 'Standard x402 protocol support', kind: 'Requirement \u00b7 exact scheme, OpenAPI 3.1', target: '/requirements#req-2' },
    { title: 'Native sats settlement on Tachi', kind: 'Requirement \u00b7 tachi_tx, keyless verify', target: '/requirements#req-3' },
    { title: 'Example application', kind: 'Requirement \u00b7 cold-start demo, 20-call burst', target: '/requirements#req-4' },
    { title: 'Verify a full payment payload', kind: 'Verify \u00b7 signature and settlement checks', target: '/verify' },
    { title: 'From the command line', kind: 'Verify \u00b7 sats402 verify <txid>', target: '/verify' }
  ];
  var onHome = !!document.querySelector('#what');
  var INDEX = onHome ? HOME_INDEX.concat(PAGE_INDEX) : PAGE_INDEX;
  var overlay = $('#searchOverlay');
  var input = $('#searchInput');
  var resultsEl = $('#searchResults');
  var activeIndex = -1;
  var currentResults = [];
  var closeSearch = function () {
    if (overlay) overlay.classList.remove('open');
    if (input) input.value = '';
    activeIndex = -1;
  };
  var goTo = function (entry) {
    closeSearch();
    if (typeof entry.faq === 'number') {
      if (faqItems.length) {
        openFaq(entry.faq);
        var faqEl = document.querySelector(entry.target);
        if (faqEl) faqEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      try { sessionStorage.setItem('sats402-open-faq', String(entry.faq)); } catch (e) {}
      window.location.href = '/#faq';
      return;
    }
    var target = entry.target;
    if (target.charAt(0) === '#') {
      var el = document.querySelector(target);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      window.location.href = '/' + target;
      return;
    }
    window.location.href = target;
  };
  var markActive = function () {
    if (!resultsEl) return;
    $$('.search-result', resultsEl).forEach(function (r, i) {
      r.classList.toggle('active', i === activeIndex);
    });
  };
  var renderResults = function (q) {
    if (!resultsEl) return;
    var query = (q || '').trim().toLowerCase();
    currentResults = query ? INDEX.filter(function (e) {
      return (e.title + ' ' + e.kind).toLowerCase().indexOf(query) !== -1;
    }) : INDEX.slice(0, 8);
    activeIndex = currentResults.length ? 0 : -1;
    resultsEl.innerHTML = '';
    if (!currentResults.length) {
      var empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = 'Nothing matches "' + q + '".';
      resultsEl.appendChild(empty);
      return;
    }
    currentResults.forEach(function (entry, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-result' + (i === activeIndex ? ' active' : '');
      var t = document.createElement('span');
      t.textContent = entry.title;
      var k = document.createElement('span');
      k.className = 'kind';
      k.textContent = entry.kind;
      btn.appendChild(t);
      btn.appendChild(k);
      btn.addEventListener('click', function () { goTo(entry); });
      btn.addEventListener('mousemove', function () {
        activeIndex = i;
        markActive();
      });
      resultsEl.appendChild(btn);
    });
  };
  var openSearch = function () {
    if (!overlay) return;
    overlay.classList.add('open');
    renderResults('');
    if (input) input.focus();
  };
  var searchBtn = $('#searchBtn');
  if (searchBtn) searchBtn.addEventListener('click', openSearch);
  if (overlay) overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSearch(); });
  if (input) {
    input.addEventListener('input', function () { renderResults(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && currentResults.length) {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % currentResults.length;
        markActive();
      } else if (e.key === 'ArrowUp' && currentResults.length) {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + currentResults.length) % currentResults.length;
        markActive();
      } else if (e.key === 'Enter' && activeIndex >= 0 && currentResults[activeIndex]) {
        e.preventDefault();
        goTo(currentResults[activeIndex]);
      } else if (e.key === 'Escape') {
        closeSearch();
      }
    });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay && overlay.classList.contains('open')) { closeSearch(); } else { openSearch(); }
    } else if (e.key === 'Escape' && overlay && overlay.classList.contains('open')) {
      closeSearch();
    }
  });
})();
