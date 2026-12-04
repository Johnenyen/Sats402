/* Sats402 — presentation-only script.
   Theme, nav, payment console, latency, technique cards, dial, FAQ,
   code tabs, search, stats and reveals. No dependencies.
   The console replays the recorded run; it moves no sats. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- theme ---------- */
  var root = document.documentElement;
  function setTheme(t) { root.setAttribute('data-theme', t); try { localStorage.setItem('sats402-theme', t); } catch (e) {} }
  try { var saved = localStorage.getItem('sats402-theme'); if (saved) setTheme(saved); } catch (e) {}
  function toggleTheme() { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }
  ['themeToggle', 'themeToggleM'].forEach(function (id) { var b = document.getElementById(id); if (b) b.addEventListener('click', toggleTheme); });

  /* ---------- nav: scrolled + progress + menu ---------- */
  var nav = $('#topNav'), progress = $('#navProgress');
  function onScroll() {
    var y = window.scrollY || 0;
    if (nav) nav.classList.toggle('scrolled', y > 8);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var navMenu = $('#navMenu');
  if (navMenu && nav) navMenu.addEventListener('click', function () { nav.classList.toggle('open'); });
  if (nav) $$('.nav-links a', nav).forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); }); });

  /* ---------- payment console (home): replays the recorded run ---------- */
  var traceEl = $('#consoleTrace');
  if (traceEl) {
    var roundEl = $('#consoleRoundTrip'), frameEl = $('#frameCounter');
    var TRACE = [
      { cls: 'cmd', text: '$ agent \u2192 POST /api/services/inference' },
      { cls: '402', text: '\u2190 402 PAYMENT-REQUIRED \u00b7 50 sats \u00b7 payee 6267b312\u2026a7702338f' },
      { cls: 'ok',  text: '\u2713 policy: per-call cap 50 \u00b7 session budget 500 \u00b7 payee allowlisted' },
      { cls: '402', text: '\u2192 tachi_tx broadcast \u00b7 50 sats \u2192 inference service' },
      { cls: 'ok',  text: '\u2713 committed \u00b7 ec663777\u2026ecd920a \u00b7 epoch 1256790' },
      { cls: '402', text: '\u2192 inference service buys the fact \u00b7 5 sats' },
      { cls: 'ok',  text: '\u2713 committed \u00b7 2404dcce\u2026f4ea5 \u00b7 epoch 1256791' },
      { cls: '200', text: '\u2190 200 OK \u00b7 PAYMENT-RESPONSE \u00b7 answer delivered, grounded in the paid fact' }
    ];
    var ROUNDTRIP = 'p50 round-trip: 5,476 ms \u00b7 20/20 settled \u00b7 buyer spent 171 sats in the run';
    var traceTimer = null;
    /* Dim the hashes and epochs, as in the console redesign. */
    var lineHTML = function (text) {
      return text
        .replace(/([0-9a-f]{6,}\u2026[0-9a-f]{4,})/g, '<span class="t-dim">$1</span>')
        .replace(/(epoch \d+)/g, '<span class="t-dim">$1</span>');
    };
    var lineDiv = function (line, shown) {
      var div = document.createElement('div');
      div.className = 't-line' + (shown ? ' in' : '');
      div.innerHTML = '<span class="t-' + line.cls + '">' + lineHTML(line.text) + '</span>';
      return div;
    };
    function fillTrace() {
      if (traceTimer) { clearInterval(traceTimer); traceTimer = null; }
      traceEl.innerHTML = '';
      TRACE.forEach(function (line) { traceEl.appendChild(lineDiv(line, true)); });
      if (roundEl) roundEl.textContent = ROUNDTRIP;
      if (frameEl) frameEl.textContent = '002 / 002';
    }
    function playTrace(done) {
      if (traceTimer) { clearInterval(traceTimer); traceTimer = null; }
      traceEl.innerHTML = '';
      if (roundEl) roundEl.textContent = ROUNDTRIP;
      if (frameEl) frameEl.textContent = '001 / 002';
      var i = 0;
      traceTimer = setInterval(function () {
        if (i >= TRACE.length) {
          clearInterval(traceTimer); traceTimer = null;
          if (frameEl) frameEl.textContent = '002 / 002';
          if (done) done();
          return;
        }
        var div = lineDiv(TRACE[i], false);
        traceEl.appendChild(div);
        requestAnimationFrame(function () { div.classList.add('in'); });
        if (i === 4 && frameEl) frameEl.textContent = '001 / 002';
        if (i === 6 && frameEl) frameEl.textContent = '002 / 002';
        i++;
      }, 260);
    }
    function replay() { playTrace(function () { if (roundEl) roundEl.textContent = 'Paid \u00b7 50 sats'; }); }
    fillTrace();
    ['consoleReplayTop', 'consoleReplayFoot', 'consolePay'].forEach(function (id) {
      var b = document.getElementById(id); if (b) b.addEventListener('click', replay);
    });
    var resetBtn = $('#consoleReset');
    if (resetBtn) resetBtn.addEventListener('click', fillTrace);
  }

  /* ---------- latency curve + tape waveform (real burst latencies) ---------- */
  var LAT = [3114, 4197, 4204, 4207, 4209, 4216, 5471, 5471, 5476, 5476, 5481, 5496, 5501, 5503, 5506, 5510, 5514, 5549, 5682, 5699];
  var path = $('#latencyPath');
  if (path) {
    var pts = LAT.map(function (v, i) {
      var x = (i / 19) * 320;
      var y = 160 - ((v - 3000) / 2800) * 140;
      return (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    path.setAttribute('d', pts);
  }
  var wave = $('#tapeWave');
  if (wave) {
    var NS = 'http://www.w3.org/2000/svg';
    LAT.forEach(function (v, i) {
      var x = 8 + i * 32;
      var h = 14 + ((v - 3000) / 2800) * 112;
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', x); r.setAttribute('y', (140 - h).toFixed(1));
      r.setAttribute('width', 18); r.setAttribute('height', h.toFixed(1));
      r.setAttribute('rx', 3);
      r.setAttribute('fill', v === 5476 ? '#FA4B00' : 'currentColor');
      r.setAttribute('opacity', v === 5476 ? '1' : '0.85');
      wave.appendChild(r);
    });
    var lbl = document.createElementNS(NS, 'text');
    lbl.setAttribute('x', 8); lbl.setAttribute('y', 14);
    lbl.setAttribute('fill', '#FA4B00'); lbl.setAttribute('font-size', '11');
    lbl.setAttribute('font-family', 'Geist Mono, monospace');
    lbl.textContent = 'BURST · 20 CALLS · p50 5,476 ms';
    wave.appendChild(lbl);
  }
  var LAT_STATS = {
    p50: 'Timing · p50 round-trip 5,476 ms',
    p95: 'Timing · p95 round-trip 5,682 ms',
    max: 'Timing · max round-trip 5,699 ms'
  };
  $$('#latencyPills .chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      $$('#latencyPills .chip').forEach(function (c) { c.classList.remove('on'); });
      chip.classList.add('on');
      var label = $('#latencyLabel');
      if (label) label.textContent = LAT_STATS[chip.getAttribute('data-stat')];
    });
  });

  /* ---------- technique cards (receipts) ---------- */
  var CARDS = [
    { title: '<b>50 sats</b> · buy the answer', body: 'A model completion, committed on-chain. The inference service bought the fact first, then answered from it.', use: 'buy the answer', principle: 'exact amount', seen: '2 receipts' },
    { title: '<b>5 sats</b> · buy the fact', body: 'A live daemon read. The fact the answer was grounded in, bought by the inference service from its own funds.', use: 'buy the fact', principle: 'payee allowlist', seen: '2 receipts' }
  ];
  var cardIdx = 0, tcEl = $('#techCard');
  function showCard(i) {
    if (!tcEl) return;
    cardIdx = i % CARDS.length;
    var c = CARDS[cardIdx];
    tcEl.style.transform = 'rotateX(8deg)'; tcEl.style.opacity = '0';
    setTimeout(function () {
      $('#tcTitle').innerHTML = c.title;
      $('#tcBody').textContent = c.body;
      $('#tcUse').textContent = c.use;
      $('#tcPrinciple').textContent = c.principle;
      $('#tcSeen').textContent = c.seen;
      tcEl.style.transform = ''; tcEl.style.opacity = '1';
    }, 220);
  }
  var techNext = $('#techNext');
  if (techNext) techNext.addEventListener('click', function () { showCard(cardIdx + 1); });
  var techDeck = $('#techDeck');
  if (techDeck) techDeck.addEventListener('click', function () { showCard(cardIdx + 1); });

  /* ---------- dial (three requests) ---------- */
  var DIAL = [
    { title: 'Call', line: 'The agent asks for a resource. The service answers 402 with a challenge: price in sats, payee key, network, validity window.', count: 'Challenge: 50 sats · payee 6267b312…a7702338f', angle: -120 },
    { title: 'Pay', line: 'The agent signs and broadcasts its own tachi_tx for exactly the price. No custodian moves the funds.', count: 'Committed: ec663777…ecd920a · epoch 1256790', angle: 0 },
    { title: 'Retry', line: 'It retries with the settlement proof. The service re-fetches the transaction from the daemon, sees committed funds, and serves the resource with a PAYMENT-RESPONSE receipt.', count: 'Delivered: 200 OK · PAYMENT-RESPONSE', angle: 120 }
  ];
  var dialIdx = 0;
  var ticksEl = $('#dialTicks');
  if (ticksEl) {
    for (var t = 0; t < 36; t++) {
      var a = (t / 36) * Math.PI * 2 - Math.PI / 2;
      var r1 = t % 9 === 0 ? 150 : 156, r2 = 164;
      var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', 170 + Math.cos(a) * r1); line.setAttribute('y1', 170 + Math.sin(a) * r1);
      line.setAttribute('x2', 170 + Math.cos(a) * r2); line.setAttribute('y2', 170 + Math.sin(a) * r2);
      if (t % 9 === 0) line.setAttribute('class', 'major');
      ticksEl.appendChild(line);
    }
  }
  function showDial(i) {
    dialIdx = ((i % 3) + 3) % 3;
    var d = DIAL[dialIdx];
    var read = $('#dialRead');
    if (!read) return;
    read.classList.add('swap');
    setTimeout(function () {
      $('#dialTitle').textContent = d.title;
      $('#dialLine').textContent = d.line;
      $('#dialCount').textContent = d.count;
      $('#dialNum').textContent = '0' + (dialIdx + 1);
      $('#dialBar').style.width = ((dialIdx + 1) / 3 * 100) + '%';
      $('#dialKnob').style.transform = 'rotate(' + d.angle + 'deg)';
      read.classList.remove('swap');
    }, 200);
  }
  var dialKnob = $('#dialKnob');
  if (dialKnob) dialKnob.style.transform = 'rotate(' + DIAL[0].angle + 'deg)';
  var dialNext = $('#dialNext'), dialPrev = $('#dialPrev'), dial = $('#dial');
  if (dialNext) dialNext.addEventListener('click', function () { showDial(dialIdx + 1); });
  if (dialPrev) dialPrev.addEventListener('click', function () { showDial(dialIdx - 1); });
  if (dial) {
    dial.addEventListener('click', function () { showDial(dialIdx + 1); });
    dial.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showDial(dialIdx + 1); } });
  }

  /* ---------- FAQ: one open at a time ---------- */
  var faqItems = $$('.faq-item');
  function setFaq(item, open) {
    var a = $('.faq-a', item), q = $('.faq-q', item);
    item.classList.toggle('open', open);
    if (a) a.style.maxHeight = open ? a.scrollHeight + 'px' : '0';
    if (q) q.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function openFaq(index) {
    faqItems.forEach(function (other, i) { setFaq(other, i === index); });
  }
  faqItems.forEach(function (item) {
    var q = $('.faq-q', item);
    if (!q) return;
    q.addEventListener('click', function () {
      var wasOpen = item.classList.contains('open');
      faqItems.forEach(function (other) { setFaq(other, false); });
      if (!wasOpen) setFaq(item, true);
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

  /* ---------- code tabs + copy ---------- */
  var CODE_TABS = {
    cli: '<span class="c"># verify any settlement from a checkout</span>\n<span class="k">$</span> <span class="p">node</span> packages/cli/bin/sats402.mjs verify <span class="r">ec6637778dba7b5a51cdf90d1f0417d60fdb72f0ad75f6d99bfcc3573ecd920a</span>\n<span class="c"># → committed · epoch 1256790 · 50 sats</span>\n<span class="k">$</span> <span class="p">git clone</span> https://github.com/Johnenyen/Sats402',
    sdk: '<span class="c"># @sats402/agent — pay per call, no custodian</span>\n<span class="k">import</span> { <span class="p">pay</span> } <span class="k">from</span> <span class="p">"@sats402/agent"</span>;\n<span class="k">const</span> res = <span class="k">await</span> <span class="p">pay</span>(\n  <span class="p">"https://sats402.vercel.app/api/services/inference"</span>,\n  { <span class="p">cap</span>: <span class="r">50</span>, <span class="p">budget</span>: <span class="r">500</span> }\n);',
    api: '<span class="c"># three requests, exact amount</span>\n<span class="k">POST</span> /api/services/inference\n<span class="c"># ← 402 · price 50 sats · payee 6267b312…a7702338f</span>\n<span class="k">POST</span> /api/services/inference <span class="c"># + tachi_tx proof</span>\n<span class="c"># → 200 · PAYMENT-RESPONSE · receipt ec663777…ecd920a</span>'
  };
  $$('.code-tabs .chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      $$('.code-tabs .chip').forEach(function (c) { c.classList.remove('on'); });
      chip.classList.add('on');
      $('#codeBody').innerHTML = CODE_TABS[chip.getAttribute('data-tab')];
    });
  });
  var copyBtn = $('#copyCli');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var txt = 'node packages/cli/bin/sats402.mjs verify ec6637778dba7b5a51cdf90d1f0417d60fdb72f0ad75f6d99bfcc3573ecd920a';
    function done(ok) { copyBtn.textContent = ok ? 'Copied' : 'Copy'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); }
    else { done(false); }
  });

  /* ---------- search (Ctrl-K) ---------- */
  var HOME_INDEX = [
    { t: 'BTC market price feed', s: '5 sats · GET /api/services/price', a: '#services' },
    { t: 'Bitcoin fee estimates', s: '5 sats · GET /api/services/fees', a: '#services' },
    { t: 'Tachi network state', s: '5 sats · GET /api/services/network', a: '#services' },
    { t: 'Grounded AI completion', s: '50 sats · POST /api/services/inference', a: '#services' },
    { t: 'Payment console', s: 'Recorded run · 8 lines', a: '#tariff' },
    { t: 'The recorded run', s: 'One question, two settlements', a: '#tariff' },
    { t: 'One protocol / Every call', s: '402 challenge, pay, retry', a: '#protocol' },
    { t: 'Open source / Bring a proof', s: 'Fork, run, verify, open a PR', a: '#builders' },
    { t: 'Receipt · 50 sats, buy the answer', s: 'ec663777…ecd920a · epoch 1256790', a: '#receipts' },
    { t: 'Receipt · 5 sats, buy the fact', s: '2404dcce…f4ea5 · epoch 1256791', a: '#receipts' },
    { t: 'Three requests', s: 'Call · Pay · Retry', a: '#run' },
    { t: 'How does a payment work?', s: 'FAQ · three requests', a: '#faq', faq: 1 },
    { t: 'How much does a call cost?', s: 'FAQ · 5 / 50 sats', a: '#faq', faq: 2 },
    { t: 'How do I verify a settlement?', s: 'FAQ · CLI verify', a: '#faq', faq: 3 },
    { t: 'What happens if I pay the wrong amount?', s: 'FAQ · 49-sat rejection', a: '#faq', faq: 4 },
    { t: 'Run it yourself', s: 'Choose how to start', a: '#verify' },
    { t: 'Have a settlement verified', s: 'Choose how to start', a: '#verify' }
  ];
  var PAGE_INDEX = [
    { t: 'Home', s: 'Page', a: '/' },
    { t: 'Requirements', s: 'Page · Bounty #6', a: '/requirements' },
    { t: 'Try it — live services', s: 'Page · run a real payment', a: '/services' },
    { t: 'Verify a settlement', s: 'Page · read-only daemon lookup', a: '/verify' },
    { t: 'Docs — how Sats402 works', s: 'Page · protocol, end to end', a: '/docs' },
    { t: 'BTC market price feed', s: 'Service · 5 sats / call', a: '/services#price' },
    { t: 'Bitcoin fee estimates', s: 'Service · 5 sats / call', a: '/services#fees' },
    { t: 'Tachi network state', s: 'Service · 5 sats / call', a: '/services#network' },
    { t: 'Grounded AI completion', s: 'Service · 50 sats / call', a: '/services#inference' },
    { t: 'Run a real payment', s: 'Demo', a: '/services#run-demo' },
    { t: 'The recorded run', s: 'Evidence · 20 / 20 · 5,476 ms p50', a: '/services#run' },
    { t: 'The flow — ask, 402, pay, prove', s: 'Docs', a: '/docs' },
    { t: 'Wire format', s: 'Docs · three x402 v2 headers', a: '/docs' },
    { t: 'Payment scheme — exact on Tachi', s: 'Docs · sat strings, exact match', a: '/docs' },
    { t: 'Settlement', s: 'Docs · client signs tachi_tx', a: '/docs' },
    { t: 'Replay protection', s: 'Docs · consumed once', a: '/docs' },
    { t: 'Verifying a settlement', s: 'Docs · web, CLI, library', a: '/docs' },
    { t: 'Errors', s: 'Docs · 402 and 500 codes', a: '/docs' },
    { t: 'Quickstart', s: 'Docs · paywall and agent code', a: '/docs' },
    { t: 'SDK for agent payments', s: 'Requirement · agent-to-agent and agent-to-service', a: '/requirements#req-1' },
    { t: 'Standard x402 protocol support', s: 'Requirement · exact scheme, OpenAPI 3.1', a: '/requirements#req-2' },
    { t: 'Native sats settlement on Tachi', s: 'Requirement · tachi_tx, keyless verify', a: '/requirements#req-3' },
    { t: 'Example application', s: 'Requirement · cold-start demo, 20-call burst', a: '/requirements#req-4' },
    { t: 'Verify a full payment payload', s: 'Verify · signature and settlement checks', a: '/verify' },
    { t: 'From the command line', s: 'Verify · sats402 verify <txid>', a: '/verify' }
  ];
  var onHome = !!document.querySelector('#tariff');
  var INDEX = onHome ? HOME_INDEX.concat(PAGE_INDEX) : PAGE_INDEX;
  var overlay = $('#searchOverlay'), input = $('#searchInput'), resultsEl = $('#searchResults');
  var activeIndex = -1, currentResults = [];
  function closeSearch() {
    if (overlay) overlay.classList.remove('open');
    if (input) input.value = '';
    activeIndex = -1;
  }
  function goTo(entry) {
    closeSearch();
    if (typeof entry.faq === 'number') {
      if (faqItems.length) {
        openFaq(entry.faq);
        var faqEl = document.querySelector(entry.a);
        if (faqEl) faqEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      try { sessionStorage.setItem('sats402-open-faq', String(entry.faq)); } catch (e) {}
      window.location.href = '/#faq';
      return;
    }
    var target = entry.a;
    if (target.charAt(0) === '#') {
      var el = document.querySelector(target);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      window.location.href = '/' + target;
      return;
    }
    window.location.href = target;
  }
  function markActive() {
    if (!resultsEl) return;
    $$('.search-result', resultsEl).forEach(function (r, i) {
      r.classList.toggle('sel', i === activeIndex);
    });
  }
  function renderSearch(q) {
    if (!resultsEl) return;
    var query = (q || '').trim().toLowerCase();
    currentResults = query ? INDEX.filter(function (it) {
      return (it.t + ' ' + it.s).toLowerCase().indexOf(query) !== -1;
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
      btn.className = 'search-result' + (i === activeIndex ? ' sel' : '');
      var t = document.createElement('span');
      t.textContent = entry.t;
      var k = document.createElement('span');
      k.className = 'mono';
      k.textContent = entry.s;
      btn.appendChild(t);
      btn.appendChild(k);
      btn.addEventListener('click', function () { goTo(entry); });
      btn.addEventListener('mousemove', function () { activeIndex = i; markActive(); });
      resultsEl.appendChild(btn);
    });
  }
  function openSearch() {
    if (!overlay) return;
    overlay.classList.add('open');
    renderSearch('');
    if (input) { input.value = ''; setTimeout(function () { input.focus(); }, 30); }
  }
  var searchBtn = $('#searchBtn');
  if (searchBtn) searchBtn.addEventListener('click', openSearch);
  if (overlay) overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSearch(); });
  if (input) {
    input.addEventListener('input', function () { renderSearch(input.value); });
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

  /* ---------- stats count-up + reveal ---------- */
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10), t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / 900, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var statsEl = $('.stats');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target.classList.contains('stats')) $$('dt[data-count]', en.target).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
    if (statsEl) io.observe(statsEl);
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
    if (statsEl) $$('dt[data-count]', statsEl).forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
  }

  /* ---------- live BTC price (CoinGecko, free public API) ---------- */
  /* Home page only: the services page fetches its own price inline. */
  (function () {
    var heroPrice = $('#heroLivePrice'), homePrice = $('#homeBtcPrice');
    if (!heroPrice && !homePrice) return;
    function fmt(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
    function apply(price, change) {
      var chg = (change >= 0 ? '+' : '') + change.toFixed(2) + '% · 24h';
      if (heroPrice) heroPrice.textContent = fmt(price);
      var hc = $('#heroLiveChange'); if (hc) hc.textContent = chg;
      if (homePrice) homePrice.textContent = fmt(price);
      var tag = $('#homeBtcLiveTag'); if (tag) { tag.textContent = 'live'; tag.classList.add('live'); }
    }
    async function fetchPrice() {
      try {
        var res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true');
        if (!res.ok) throw new Error('coingecko ' + res.status);
        var j = await res.json();
        if (j && j.bitcoin && typeof j.bitcoin.usd === 'number') apply(j.bitcoin.usd, j.bitcoin.usd_24h_change || 0);
      } catch (e) { /* recorded values stay, labelled as recorded */ }
    }
    fetchPrice();
    setInterval(fetchPrice, 60000);
  })();
})();
