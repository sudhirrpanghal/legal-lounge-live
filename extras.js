(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var params = new URLSearchParams(location.search);

  function listFilter(o) {
    var input = $(o.input), group = $(o.group), items = $$(o.items), empty = $(o.empty), count = $(o.count);
    if (!input || !group || !items.length) return;
    var active = 'All';
    function apply() {
      var q = input.value.trim().toLowerCase(), n = 0;
      items.forEach(function (el) {
        var okF = active === 'All' || el.getAttribute(o.attr) === active;
        var okT = !q || el.textContent.toLowerCase().indexOf(q) !== -1;
        el.hidden = !(okF && okT); if (okF && okT) n++;
      });
      if (empty) empty.hidden = n !== 0;
      if (count) count.textContent = n + ' of ' + items.length + ' shown';
    }
    $$('.filter', group).forEach(function (b) { b.addEventListener('click', function () { active = b.getAttribute('data-filter'); apply(); }); });
    input.addEventListener('input', apply); apply();
  }
  listFilter({ input: '#conInput', group: '#conFilters', items: '#conBody tr', empty: '#conEmpty', count: '#conCount', attr: 'data-group' });

  // Prefill from ?q=
  var q = params.get('q');
  if (q) ['#finderSearch', '#conInput', '#caseSearch', '#glossarySearch', '#siteQuery'].forEach(function (sel) {
    var el = $(sel); if (el) { el.value = q; el.dispatchEvent(new Event('input')); }
  });
  var sub = params.get('subject');
  if (sub) { var b = $('#caseFilters .filter[data-filter="' + sub.replace(/"/g, '') + '"]'); if (b) b.click(); }
  var quiz = params.get('quiz');
  if (quiz) { var card = $('.subject-card[data-subject="' + quiz.replace(/"/g, '') + '"]'); if (card) card.click(); }

  // Open a <details> element named in the URL hash
  function openHash() {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var el = document.getElementById(id);
    if (el && el.tagName === 'DETAILS') {
      el.hidden = false; el.open = true;
      setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    }
  }
  openHash(); window.addEventListener('hashchange', openHash);

  // Citation generator
  function v(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function out(id, lines) {
    var box = document.getElementById(id); box.innerHTML = '';
    lines.forEach(function (l) {
      var row = document.createElement('div'); row.className = 'cite-line';
      var lab = document.createElement('b'); lab.textContent = l[0];
      var txt = document.createElement('p'); txt.textContent = l[1];
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'text-link'; btn.textContent = 'Copy';
      btn.addEventListener('click', function () {
        var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy'; }, 1500); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(l[1]).then(done, done);
        else { var t = document.createElement('textarea'); t.value = l[1]; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(t); done(); }
      });
      row.appendChild(lab); row.appendChild(txt); row.appendChild(btn); box.appendChild(row);
    });
  }
  var go = $('#citeGo');
  if (go) go.addEventListener('click', function () {
    var name = v('cName'), year = v('cYear'), rep = $('#cReporter').value, vol = v('cVol'), page = v('cPage'), court = v('cCourt'), pin = v('cPin');
    if (!name || !year || !page || ((rep === 'SCC' || rep === 'SCR') && !vol) || ((rep === 'AIR' || rep === 'SCCOL') && !court)) {
      out('citeOut', [['Missing details', 'Please fill in the case name, year, reporter details and, for AIR or SCC OnLine, the court code.']]); return;
    }
    var ref, bb;
    if (rep === 'SCC') { ref = '(' + year + ') ' + vol + ' SCC ' + page; bb = '(' + year + ') ' + vol + ' S.C.C. ' + page; }
    else if (rep === 'SCR') { ref = '(' + year + ') ' + vol + ' SCR ' + page; bb = '(' + year + ') ' + vol + ' S.C.R. ' + page; }
    else if (rep === 'AIR') { ref = 'AIR ' + year + ' ' + court + ' ' + page; bb = 'A.I.R. ' + year + ' ' + (court.toUpperCase() === 'SC' ? 'S.C.' : court + '.') + ' ' + page; }
    else if (rep === 'INSC') { ref = year + ' INSC ' + page; bb = ref; }
    else { ref = year + ' SCC OnLine ' + court + ' ' + page; bb = ref; }
    var p = pin ? ', ' + pin : '';
    var plain = name.replace(/\s+v\.?\s+/i, ' v. '), os = name.replace(/\s+v\.?\s+/i, ' v ');
    out('citeOut', [['Common Indian style (also the Indian Bluebook format)', plain + ', ' + ref + p + '.'], ['OSCOLA style', os + ' ' + ref + p], ['Bluebook style', plain + ', ' + bb + p + ' (India)']]);
  });
  var sgo = $('#statuteGo');
  if (sgo) sgo.addEventListener('click', function () {
    var n = v('sName'), y = v('sYear'), s = v('sSec'), no = v('sNo');
    if (!n || !y || !s) { out('statuteOut', [['Missing details', 'Please fill in the Act name, year and section.']]); return; }
    out('statuteOut', [['Common Indian style', 'Section ' + s + ', ' + n + ', ' + y + (no ? ' (Act ' + no + ' of ' + y + ')' : '') + '.'], ['OSCOLA style', n + ' ' + y + ', s ' + s], ['Bluebook style', n + ', ' + y + ', § ' + s + ' (India)'], ['Bluebook (Indian law school format)', n + ', ' + y + ', § ' + s + (no ? ', No. ' + no + ', Acts of Parliament, ' + y : '') + ' (India).']]);
  });

  // Site search
  var box = $('#searchResults');
  if (box && window.SEARCH_INDEX) {
    var input = $('#siteQuery'), count = $('#searchCount'), empty = $('#searchEmpty');
    var run = function () {
      var raw = input.value.trim().toLowerCase(); box.innerHTML = ''; empty.hidden = true;
      if (!raw) { count.textContent = 'Type a word, section number or case name.'; return; }
      var terms = raw.split(/\s+/).filter(Boolean);
      var res = [];
      window.SEARCH_INDEX.forEach(function (it) {
        var t = it.t.toLowerCase(), d = (it.d || '').toLowerCase(), score = 0, all = true;
        terms.forEach(function (w) {
          var inT = t.indexOf(w) !== -1, inD = d.indexOf(w) !== -1;
          if (inT) score += (t.indexOf(raw) === 0 ? 6 : 3); else if (inD) score += 1; else all = false;
        });
        if (all) res.push({ it: it, s: score });
      });
      res.sort(function (a, b) { return b.s - a.s; });
      count.textContent = res.length + ' result' + (res.length === 1 ? '' : 's');
      if (!res.length) { empty.hidden = false; return; }
      res.slice(0, 40).forEach(function (r) {
        var a = document.createElement('a'); a.className = 'result'; a.href = r.it.u;
        var k = document.createElement('span'); k.textContent = r.it.k.toUpperCase();
        var h = document.createElement('b'); h.textContent = r.it.t;
        var p = document.createElement('p'); p.textContent = (r.it.d || '').slice(0, 170);
        a.appendChild(k); a.appendChild(h); a.appendChild(p); box.appendChild(a);
      });
    };
    input.addEventListener('input', run); run();
  }
})();


// Spotlight Global Search Module (Cmd+K / Ctrl+K)
(function () {
  'use strict';

  // Inject Spotlight HTML into body
  var modalHtml = `
    <div id="llSpotlightModal" class="spotlight-overlay" hidden aria-modal="true" role="dialog" aria-label="Quick Search">
      <div class="spotlight-dialog">
        <div class="spotlight-input-wrap">
          <span class="spotlight-icon">⌕</span>
          <input type="search" id="spotlightInput" class="spotlight-input" placeholder="Search 1,300+ Articles, Sections, Judgments & Maxims (e.g. 21, 420, bail, Kesavananda)…" autocomplete="off" spellcheck="false">
          <kbd class="spotlight-esc">ESC</kbd>
        </div>
        <div class="spotlight-results" id="spotlightResults">
          <div class="spotlight-hint">Type a keyword, section number, or landmark case name…</div>
        </div>
        <div class="spotlight-footer">
          <span><kbd>↑</kbd> <kbd>↓</kbd> to navigate</span>
          <span><kbd>↵</kbd> to select</span>
          <span><kbd>ESC</kbd> to dismiss</span>
        </div>
      </div>
    </div>
  `;

  var div = document.createElement('div');
  div.innerHTML = modalHtml;
  document.body.appendChild(div.firstElementChild);

  var overlay = document.getElementById('llSpotlightModal');
  var input = document.getElementById('spotlightInput');
  var resultsBox = document.getElementById('spotlightResults');
  var activeIdx = -1;
  var cachedIndex = null;

  var basePrefix = /\/(bare-acts|exam-portal)(\/|$)/i.test(window.location.pathname) ? '../' : '';

  function loadIndex(cb) {
    if (cachedIndex) { cb(cachedIndex); return; }
    if (window.SEARCH_INDEX && window.SEARCH_INDEX.length) {
      cachedIndex = window.SEARCH_INDEX;
      cb(cachedIndex);
      return;
    }
    // Dynamically fetch search-index.js
    var s = document.createElement('script');
    s.src = basePrefix + 'search-index.js?v=20261208';
    s.onload = function () {
      cachedIndex = window.SEARCH_INDEX || [];
      cb(cachedIndex);
    };
    s.onerror = function () { cb([]); };
    document.head.appendChild(s);
  }

  function openSpotlight() {
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    input.value = '';
    activeIdx = -1;
    input.focus();
    loadIndex(function () {});
  }

  function closeSpotlight() {
    overlay.hidden = true;
    document.body.style.overflow = '';
  }

  function renderResults(hits) {
    if (!hits.length) {
      resultsBox.innerHTML = '<div class="spotlight-hint">No matching laws, cases or articles found. Try a section number or topic.</div>';
      activeIdx = -1;
      return;
    }
    var html = '';
    hits.slice(0, 10).forEach(function (h, i) {
      var kClass = 'badge-' + (h.k || 'other').toLowerCase().replace(/\s+/g, '-');
      var targetUrl = /^(https?:|\/|\.\.|#)/i.test(h.u || '') ? h.u : (basePrefix + h.u);
      html += '<a href="' + targetUrl + '" class="spotlight-item ' + (i === 0 ? 'selected' : '') + '" data-idx="' + i + '">' +
        '<div class="spotlight-item-head">' +
        '<span class="spotlight-badge ' + kClass + '">' + (h.k || 'LAW') + '</span>' +
        '<span class="spotlight-item-title">' + (h.t || '') + '</span>' +
        '</div>' +
        (h.d ? '<p class="spotlight-item-desc">' + h.d + '</p>' : '') +
        '</a>';
    });
    resultsBox.innerHTML = html;
    activeIdx = 0;
  }

  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) {
      resultsBox.innerHTML = '<div class="spotlight-hint">Type a keyword, section number, or landmark case name…</div>';
      activeIdx = -1;
      return;
    }
    loadIndex(function (idx) {
      var words = q.split(/\s+/).filter(Boolean);
      var hits = idx.filter(function (item) {
        var hay = ((item.t || '') + ' ' + (item.d || '') + ' ' + (item.k || '')).toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) !== -1; });
      });
      renderResults(hits);
    });
  }

  input.addEventListener('input', function () {
    search(input.value);
  });

  input.addEventListener('keydown', function (e) {
    var items = resultsBox.querySelectorAll('.spotlight-item');
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!items.length) return;
      activeIdx = (activeIdx + 1) % items.length;
      items.forEach(function (el, i) { el.classList.toggle('selected', i === activeIdx); });
      items[activeIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      activeIdx = (activeIdx - 1 + items.length) % items.length;
      items.forEach(function (el, i) { el.classList.toggle('selected', i === activeIdx); });
      items[activeIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      if (items.length && activeIdx > -1 && items[activeIdx]) {
        e.preventDefault();
        window.location.href = items[activeIdx].href;
      }
    } else if (e.key === 'Escape') {
      closeSpotlight();
    }
  });

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeSpotlight();
  });

  // Global keyboard shortcut: Ctrl+K or Cmd+K
  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay.hidden) openSpotlight();
      else closeSpotlight();
    }
  });

  // Expose global open method
  window.LLSpotlight = { open: openSpotlight, close: closeSpotlight };
})();


// Reader Customization (Dark Mode & Font Sizing) + Citation Generator Modal + Clean A4 Print
(function () {
  'use strict';

  // 1. Dark Mode / Theme Engine
  var savedTheme = localStorage.getItem('ll_theme') || localStorage.getItem('ba_theme') || 'light';
  function applyThemeState(isDark) {
    document.documentElement.classList.toggle('dark-mode', isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    localStorage.setItem('ll_theme', isDark ? 'dark' : 'light');
    localStorage.setItem('ba_theme', isDark ? 'dark' : 'light');
  }
  applyThemeState(savedTheme === 'dark');

  // Inject Floating Reader Controls Toolbar on desktop & mobile
  var bar = document.createElement('div');
  bar.className = 'reader-toolbar';
  bar.innerHTML = 
    '<button type="button" class="reader-tool-btn" id="btnToggleDark" title="Toggle Dark/Light Mode">' + (savedTheme === 'dark' ? '☀️' : '🌙') + '</button>' +
    '<button type="button" class="reader-tool-btn" id="btnFontDec" title="Decrease font size">A-</button>' +
    '<button type="button" class="reader-tool-btn" id="btnFontInc" title="Increase font size">A+</button>' +
    '<button type="button" class="reader-tool-btn" id="btnPrintA4" title="Print Clean A4 Legal Brief">🖨️</button>';
  document.body.appendChild(bar);

  var btnDark = document.getElementById('btnToggleDark');
  if (btnDark) {
    btnDark.addEventListener('click', function () {
      var isDark = !document.documentElement.classList.contains('dark-mode');
      applyThemeState(isDark);
      btnDark.textContent = isDark ? '☀️' : '🌙';
    });
  }
  var baThemeBtn = document.getElementById('theme');
  if (baThemeBtn) {
    baThemeBtn.addEventListener('click', function () {
      setTimeout(function () {
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        applyThemeState(isDark);
        if (btnDark) btnDark.textContent = isDark ? '☀️' : '🌙';
      }, 0);
    });
  }

  var currentScale = parseFloat(localStorage.getItem('ll_font_scale') || '1');
  function applyScale(s) {
    currentScale = Math.min(1.3, Math.max(0.85, s));
    document.documentElement.style.setProperty('--font-scale', currentScale);
    localStorage.setItem('ll_font_scale', currentScale);
  }
  if (currentScale !== 1) applyScale(currentScale);

  var btnInc = document.getElementById('btnFontInc');
  if (btnInc) btnInc.addEventListener('click', function () { applyScale(currentScale + 0.05); });
  var btnDec = document.getElementById('btnFontDec');
  if (btnDec) btnDec.addEventListener('click', function () { applyScale(currentScale - 0.05); });

  var btnPrint = document.getElementById('btnPrintA4');
  if (btnPrint) btnPrint.addEventListener('click', function () { window.print(); });

  // 2. Citation Generator Modal
  var citeModal = document.createElement('div');
  citeModal.className = 'cite-modal-overlay';
  citeModal.hidden = true;
  citeModal.innerHTML = 
    '<div class="cite-modal-dialog">' +
      '<div class="cite-modal-header">' +
        '<h3>Cite this Legal Reference</h3>' +
        '<button type="button" class="cite-close-btn" id="closeCiteModal">×</button>' +
      '</div>' +
      '<div class="cite-modal-body">' +
        '<label>Standard Indian Bluebook Citation:</label>' +
        '<div class="cite-box"><span id="citeBluebook"></span><button type="button" class="btn-copy-cite" data-target="citeBluebook">Copy</button></div>' +
        '<label>OSCOLA (4th Edition) Academic Citation:</label>' +
        '<div class="cite-box"><span id="citeOscola"></span><button type="button" class="btn-copy-cite" data-target="citeOscola">Copy</button></div>' +
        '<label>Digital Web Permadash Citation:</label>' +
        '<div class="cite-box"><span id="citeWeb"></span><button type="button" class="btn-copy-cite" data-target="citeWeb">Copy</button></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(citeModal);

  var closeBtn = document.getElementById('closeCiteModal');
  if (closeBtn) closeBtn.addEventListener('click', function () { citeModal.hidden = true; });
  citeModal.addEventListener('click', function (e) { if (e.target === citeModal) citeModal.hidden = true; });

  document.querySelectorAll('.btn-copy-cite').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-target');
      var text = document.getElementById(targetId).textContent;
      navigator.clipboard.writeText(text).then(function () {
        var old = btn.textContent;
        btn.textContent = '✓ Copied!';
        setTimeout(function () { btn.textContent = old; }, 2000);
      });
    });
  });

  window.LLCite = function (title, reporter, year) {
    var t = title || document.title.split('|')[0].trim();
    var y = year || new Date().getFullYear();
    var rep = reporter || (y + ' SCC OnLine LL 101');
    var url = window.location.href.split('#')[0];

    document.getElementById('citeBluebook').textContent = t + ', ' + rep + '.';
    document.getElementById('citeOscola').textContent = t + ' [' + y + '] ' + rep + '.';
    document.getElementById('citeWeb').textContent = "'" + t + "', Legal Lounge Live Archive (" + y + "), available at: <" + url + ">.";
    citeModal.hidden = false;
  };

  // 3. Register Service Worker (PWA offline caching)
  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
    var swPath = /\/(bare-acts|exam-portal)(\/|$)/i.test(window.location.pathname) ? '../sw.js' : 'sw.js';
    navigator.serviceWorker.register(swPath).catch(function () {});
  }
})();



  // Automatically attach "Cite this Case" button + Estimated Reading Time to all 232 Landmark Judgments
  if (document.getElementById('caseList')) {
    var caseDetails = document.querySelectorAll('#caseList details');
    caseDetails.forEach(function (d) {
      var spanTitle = d.querySelector('summary span');
      var title = spanTitle ? spanTitle.textContent.trim() : '';
      var small = d.querySelector('summary small');
      var cit = small && small.textContent.includes('·') ? small.textContent.split('·')[1].trim() : '';
      var detailBox = d.querySelector('.case-detail');
      if (detailBox) {
        if (!detailBox.querySelector('.read-time-pill')) {
          var cWords = (detailBox.textContent || '').trim().match(/\S+/g);
          var cCount = cWords ? cWords.length : 0;
          if (cCount > 10) {
            var cMins = Math.max(1, Math.ceil(cCount / 220));
            var cPill = document.createElement('span');
            cPill.className = 'spotlight-badge badge-article read-time-pill';
            cPill.style.marginBottom = '12px';
            cPill.textContent = '⏱ ' + cMins + ' min read • ' + cCount.toLocaleString() + ' words';
            var courtEl = detailBox.querySelector('.case-court');
            if (courtEl && courtEl.nextSibling) {
              detailBox.insertBefore(cPill, courtEl.nextSibling);
            } else {
              detailBox.insertBefore(cPill, detailBox.firstChild);
            }
          }
        }
        if (!detailBox.querySelector('.btn-cite-case')) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn-action btn-cite-case';
          btn.style.marginTop = '16px';
          btn.innerHTML = '<span>📜</span> Cite this Judgment (Bluebook / OSCOLA)';
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (window.LLCite) window.LLCite(title, cit);
          });
          detailBox.appendChild(btn);
        }
      }
    });
  }

  // Attach reading time pill to research paper cards if missing
  document.querySelectorAll('.research-card').forEach(function (card) {
    if (card.querySelector('.read-time-pill')) return;
    var tag = card.querySelector('.tag');
    if (tag) {
      var rp = document.createElement('span');
      rp.className = 'spotlight-badge badge-article read-time-pill';
      rp.style.marginLeft = '8px';
      rp.textContent = '⏱ FULL PAPER';
      tag.appendChild(rp);
    }
  });



  // Automatically calculate estimated reading time for all articles, blogs & guides
  function attachReadingTimeBadge() {
    var articleBody = document.querySelector('.article-body, .read-body, .page-content');
    if (!articleBody) return;
    var text = (articleBody.textContent || '').trim();
    var wordList = text.match(/\S+/g);
    if (!wordList || wordList.length < 30) return;

    var mins = Math.max(1, Math.ceil(wordList.length / 220));
    var label = '⏱ ' + mins + ' min read • ' + wordList.length.toLocaleString() + ' words';
    var existing = document.querySelector('.read-time-pill');
    if (existing) {
      existing.textContent = label;
      return;
    }

    var pill = document.createElement('span');
    pill.className = 'spotlight-badge badge-article read-time-pill';
    pill.textContent = label;

    var target = document.querySelector('.article-byline') ||
                 document.querySelector('.read-meta') ||
                 document.querySelector('.page-intro');
    if (target) {
      if (target.classList.contains('page-intro')) pill.style.marginTop = '12px';
      target.appendChild(pill);
    } else if (articleBody.parentNode) {
      pill.style.marginBottom = '16px';
      articleBody.parentNode.insertBefore(pill, articleBody);
    }
  }
  attachReadingTimeBadge();

  var readBodyNode = document.querySelector('[data-r="body"]');
  if (readBodyNode && window.MutationObserver) {
    var obs = new MutationObserver(function () {
      attachReadingTimeBadge();
      buildAutoToc();
      injectSeoSchema();
    });
    obs.observe(readBodyNode, { childList: true, subtree: true });
  }

  // Auto-Generated "On This Page" Table of Contents
  function buildAutoToc() {
    var container = document.querySelector('.article-body, .read-body, .page-content');
    if (!container) return;
    var headings = Array.prototype.slice.call(container.querySelectorAll('h2, h3')).filter(function (h) {
      return (h.textContent || '').trim().length > 0;
    });
    var existing = document.querySelector('.ll-toc');
    if (existing) existing.parentNode.removeChild(existing);
    if (headings.length < 2) return;

    var usedIds = {};
    var items = [];
    headings.forEach(function (h, idx) {
      if (!h.id) {
        var slug = (h.textContent || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || ('section-' + (idx + 1));
        var unique = slug;
        var n = 2;
        while (usedIds[unique] || document.getElementById(unique)) { unique = slug + '-' + (n++); }
        h.id = unique;
      }
      usedIds[h.id] = true;
      items.push({ id: h.id, text: h.textContent.trim(), sub: h.tagName === 'H3', el: h });
    });

    var toc = document.createElement('nav');
    toc.className = 'll-toc';
    toc.setAttribute('aria-label', 'On this page');
    toc.innerHTML =
      '<div class="ll-toc-head">' +
        '<p class="ll-toc-title">ON THIS PAGE (' + items.length + ' SECTIONS)</p>' +
        '<button type="button" class="ll-toc-toggle" aria-expanded="true">Hide</button>' +
      '</div>' +
      '<ol class="ll-toc-list"></ol>';

    var list = toc.querySelector('.ll-toc-list');
    items.forEach(function (it, i) {
      var li = document.createElement('li');
      if (it.sub) li.className = 'is-sub';
      var a = document.createElement('a');
      a.href = '#' + it.id;
      a.textContent = it.text;
      if (i === 0) a.className = 'is-active';
      li.appendChild(a);
      list.appendChild(li);
    });

    var toggleBtn = toc.querySelector('.ll-toc-toggle');
    toggleBtn.addEventListener('click', function () {
      var collapsed = toc.classList.toggle('is-collapsed');
      toggleBtn.textContent = collapsed ? 'Show' : 'Hide';
      toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    });

    container.parentNode.insertBefore(toc, container);

    // Highlight active heading on scroll
    var links = Array.prototype.slice.call(list.querySelectorAll('a'));
    function updateActiveToc() {
      var active = 0;
      for (var i = 0; i < items.length; i++) {
        if (items[i].el.getBoundingClientRect().top <= 145) active = i;
      }
      links.forEach(function (lnk, idx) { lnk.classList.toggle('is-active', idx === active); });
    }
    window.addEventListener('scroll', updateActiveToc, { passive: true });
    updateActiveToc();
  }
  buildAutoToc();

  // Dynamic Schema.org JSON-LD (BreadcrumbList + Article) for SEO
  function injectSeoSchema() {
    var existingDynamic = document.getElementById('llDynamicSchema');
    if (existingDynamic) existingDynamic.parentNode.removeChild(existingDynamic);
    if (document.querySelector('script[type="application/ld+json"]') && !document.querySelector('[data-live-reader]')) return;

    var pageTitle = (document.title || 'Legal Lounge Live').split('|')[0].trim();
    var descMeta = document.querySelector('meta[name="description"]');
    var desc = descMeta ? descMeta.getAttribute('content') : '';
    var canonical = document.querySelector('link[rel="canonical"]');
    var pageUrl = canonical ? canonical.getAttribute('href') : window.location.href;

    var graph = [{
      '@type': 'BreadcrumbList',
      'itemListElement': [
        { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': 'https://legallounge.live/' },
        { '@type': 'ListItem', 'position': 2, 'name': pageTitle, 'item': pageUrl }
      ]
    }];

    var articleEl = document.querySelector('.article-detail, [data-live-reader]');
    if (articleEl) {
      var h1 = articleEl.querySelector('h1');
      var headline = h1 && h1.textContent.trim() && h1.textContent.trim() !== 'Loading…' ? h1.textContent.trim() : pageTitle;
      graph.push({
        '@type': 'Article',
        'headline': headline,
        'description': desc,
        'url': pageUrl,
        'publisher': {
          '@type': 'Organization',
          'name': 'Legal Lounge Live',
          'url': 'https://legallounge.live/'
        }
      });
    }

    var ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.id = 'llDynamicSchema';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
    document.head.appendChild(ld);
  }
  injectSeoSchema();

  // Global Professional Scrolling Components (all pages)
  (function () {
    // 1. Global top scroll progress bar
    var progressBar = document.createElement('div');
    progressBar.className = 'll-scroll-progress';
    progressBar.id = 'llScrollProgress';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progressBar);

    // 2. Floating Back-to-Top button
    var topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'll-scroll-top';
    topBtn.id = 'llScrollTopBtn';
    topBtn.setAttribute('aria-label', 'Scroll back to top');
    topBtn.title = 'Back to top';
    topBtn.innerHTML = '↑';
    document.body.appendChild(topBtn);

    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    var header = document.querySelector('.site-header');
    function onScroll() {
      var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressBar.style.width = pct + '%';

      if (header) header.classList.toggle('is-scrolled', scrollTop > 20);
      topBtn.classList.toggle('is-visible', scrollTop > 320);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 3. Smooth scroll-reveal for cards & sections
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion && 'IntersectionObserver' in window) {
      var revealTargets = document.querySelectorAll(
        '.article-card, .learn-card, .trust-grid > div, .trust-grid > a, ' +
        '.case-note, .team-card, .board-card, .policy-section, .flow-card, ' +
        '.calc-card, .social-card, .subject-card, .sc-record-card, .finder-tile'
      );
      if (revealTargets.length) {
        var revealObs = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              revealObs.unobserve(entry.target);
            }
          });
        }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

        revealTargets.forEach(function (el) {
          var rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.95) {
            el.classList.add('is-revealed');
          } else {
            el.classList.add('ll-reveal');
            revealObs.observe(el);
          }
        });
      }
    }

    // 4. Interactive Tile Motion, Pointer Glow & Click-Switch Spring Feedback
    if (!reduceMotion) {
      var interactiveTiles = document.querySelectorAll(
        '.article-card, .learn-card, .trust-grid > a, .social-card, .subject-card, .finder-tile'
      );
      interactiveTiles.forEach(function (tile, idx) {
        tile.style.setProperty('--ss-index', idx % 3);
        tile.addEventListener('pointermove', function (e) {
          var rect = tile.getBoundingClientRect();
          tile.style.setProperty('--mx', Math.round(e.clientX - rect.left) + 'px');
          tile.style.setProperty('--my', Math.round(e.clientY - rect.top) + 'px');
        });
      });

      document.addEventListener('click', function (e) {
        var target = e.target.closest(
          '.article-card, .learn-card, .trust-grid > a, .social-card, .subject-card, .finder-tile, .filters .filter, .quiz-options button, .scenario-options button'
        );
        if (!target) return;
        target.classList.remove('ll-tile-pop');
        void target.offsetWidth;
        target.classList.add('ll-tile-pop');

        if (target.matches('.filters .filter')) {
          var visible = Array.prototype.slice.call(document.querySelectorAll('#articleGrid .article-card:not([hidden])'));
          visible.forEach(function (card, idx) {
            card.style.setProperty('--ss-index', idx % 3);
            card.classList.remove('ll-tile-stagger');
            void card.offsetWidth;
            card.classList.add('ll-tile-stagger');
          });
        }
      });
    }
  })();
