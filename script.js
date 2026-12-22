(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Footer year
  var year = $('#year'); if (year) year.textContent = new Date().getFullYear();

  // Mobile menu
  var menuToggle = $('#menuToggle'), mainNav = $('#mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', function () {
      var open = mainNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.textContent = open ? '×' : '☰';
    });
    $$('a', mainNav).forEach(function (a) {
      a.addEventListener('click', function () {
        mainNav.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.textContent = '☰';
      });
    });
  }

  // Current page in navigation (supports both extensionless and .html URLs)
  var pathLower = location.pathname.toLowerCase();
  var file = (pathLower.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
  if (/\/exam-portal(\/|$)/.test(pathLower)) file = 'learning';
  // Some pages belong under another menu item.
  var BELONGS_TO = {
    'blogs': ['write-blog', 'articles', 'read'],
    'journal': ['research-papers', 'legal-articles', 'case-notes', 'case-law', 'sample-paper-legal-compliance', 'sample-article-state-exemptions', 'editorial-board'],
    'bare-acts': ['bns-guide', 'bnss-guide', 'bsa-guide', 'criminal-codes']
  };
  if (file.indexOf('article-') === 0) file = 'blogs';
  Object.keys(BELONGS_TO).forEach(function (item) {
    if (BELONGS_TO[item].indexOf(file) > -1) file = item;
  });
  $$('.main-nav a').forEach(function (a) {
    var href = (a.getAttribute('href') || '').toLowerCase().replace(/\.html$/, '');
    if (href === './' || href === '/') href = 'index';
    if (href === file) {
      a.setAttribute('aria-current', 'page');
    }
  });

  // Article search and filters
  var search = $('#articleSearch'), cards = $$('.article-card'), empty = $('#emptyState'), active = 'All';
  var filters = $$('.filter');
  function filterArticles() {
    var q = (search && search.value || '').trim().toLowerCase(), visible = 0;
    cards.forEach(function (card) {
      var cat = card.dataset.category || '';
      var text = ((card.dataset.search || '') + ' ' + card.textContent).toLowerCase();
      var show = (active === 'All' || cat === active) && (!q || text.indexOf(q) !== -1);
      card.hidden = !show; if (show) visible++;
    });
    if (empty) empty.hidden = visible !== 0;
  }
  filters.forEach(function (btn) {
    btn.setAttribute('aria-pressed', btn.classList.contains('active') ? 'true' : 'false');
    btn.addEventListener('click', function () {
      active = btn.dataset.filter;
      filters.forEach(function (b) {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      filterArticles();
    });
  });
  if (search) search.addEventListener('input', filterArticles);

  // Glossary search
  var gSearch = $('#glossarySearch');
  if (gSearch) {
    gSearch.addEventListener('input', function () {
      var q = gSearch.value.trim().toLowerCase(), n = 0;
      $$('#glossaryList details').forEach(function (d) {
        var show = !q || d.textContent.toLowerCase().indexOf(q) !== -1;
        d.hidden = !show; if (show) n++;
      });
      var ge = $('#glossaryEmpty'); if (ge) ge.hidden = n !== 0;
    });
  }

  
  // Quiz (Judiciary Exam Question Bank)
  var allQuizQuestions = window.JUDICIARY_QUIZ || [
    { q: 'Which Article of the Constitution of India guarantees equality before the law and equal protection of the laws?', o: ['Article 19', 'Article 14', 'Article 21', 'Article 32'], a: 1, e: 'Article 14 guarantees equality before the law and equal protection of the laws.' }
  ];

  function getShuffledQuiz(num) {
    var copy = allQuizQuestions.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = copy[i]; copy[i] = copy[j]; copy[j] = temp;
    }
    return copy.slice(0, Math.min(num || 10, copy.length));
  }

  var quiz = getShuffledQuiz(10);
  var quizPanel = $('#quizPanel'), qi = 0, score = 0;
  function renderQuestion() {
    var item = quiz[qi], opts = $('#quizOptions');
    $('#quizCount').textContent = 'QUESTION ' + (qi + 1) + ' OF ' + quiz.length + ' (From ' + allQuizQuestions.length + '+ Judiciary Questions)';
    $('#quizQuestion').textContent = item.q;
    var fb = $('#quizFeedback');
    fb.innerHTML = '';
    fb.className = 'quiz-feedback';
    $('#nextQuiz').hidden = true;
    opts.innerHTML = '';
    
    var allQzButtons = [];
    item.o.forEach(function (text, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      allQzButtons.push(b);
      b.addEventListener('click', function () {
        // Disable all option buttons
        allQzButtons.forEach(function (btn, idx) {
          btn.disabled = true;
          if (idx === item.a) {
            btn.classList.add('correct');
          } else if (idx === i) {
            btn.classList.add('incorrect');
          }
        });
        
        var isCorrect = (i === item.a);
        if (isCorrect) score++;
        
        var correctText = item.o[item.a];
        fb.innerHTML = '<div class="scenario-result-badge ' + (isCorrect ? 'is-correct' : 'is-incorrect') + '">' +
          (isCorrect ? '✓ CORRECT ANSWER' : '✗ INCORRECT (Correct: ' + correctText + ')') +
          '</div><p style="margin:8px 0 0;line-height:1.65;font-size:13.5px;color:#2d3748;">' + (item.e || '') + '</p>';
        fb.className = 'quiz-feedback ' + (isCorrect ? 'is-correct' : 'is-incorrect');
        
        var next = $('#nextQuiz');
        next.textContent = qi === quiz.length - 1 ? 'See your score →' : 'Next question →';
        next.hidden = false;
      });
      opts.appendChild(b);
    });
  }

  function finishQuiz() {
    $('#quizCount').textContent = 'QUIZ COMPLETE';
    $('#quizQuestion').textContent = 'You scored ' + score + ' out of ' + quiz.length + '.';
    $('#quizOptions').innerHTML = '';
    var fb = $('#quizFeedback');
    fb.className = 'quiz-feedback is-correct';
    fb.innerHTML = '<div class="scenario-result-badge is-correct">QUIZ FINISHED</div><p style="margin:8px 0 0;font-size:14px;color:#1b5e20;">' + (score >= 8 ? 'Outstanding score! Your judicial exam concepts are sharp.' : 'Good effort! Review landmark judgments, then try another fresh practice set.') + '</p>';
    var next = $('#nextQuiz');
    next.textContent = 'Take another 10 questions ↺';
    next.hidden = false;
    next.dataset.restart = '1';
  }

  if (quizPanel) {
    var start = $('#startQuiz');
    if (start) start.addEventListener('click', function () {
      quiz = getShuffledQuiz(10);
      qi = 0; score = 0;
      var nxt = $('#nextQuiz');
      if (nxt) nxt.dataset.restart = '';
      renderQuestion();
      quizPanel.hidden = false;
      quizPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    var close = $('#closeQuiz');
    if (close) close.addEventListener('click', function () { quizPanel.hidden = true; });
    var next = $('#nextQuiz');
    if (next) next.addEventListener('click', function () {
      if (next.dataset.restart === '1') {
        quiz = getShuffledQuiz(10);
        qi = 0; score = 0;
        next.dataset.restart = '';
        renderQuestion();
      } else if (qi === quiz.length - 1) {
        finishQuiz();
      } else {
        qi++;
        renderQuestion();
      }
    });
  }

  // Decision Room scenarios
  var scenarios = window.DECISION_SCENARIOS || [
    { type: 'EMPLOYMENT', title: 'An employee is terminated without notice.', text: 'Review contract and law.', q: 'What to examine?', o: [{ t: 'Review contract', ok: true, f: 'Good.' }] }
  ];
  var optsBox = $('#scenarioOptions');
  if (optsBox) {
    var si = 0, letters = ['A', 'B', 'C', 'D'];
    var resBox = $('#scenarioResult'), resetBtn = $('#resetScenario');
    var renderScenario = function () {
      var s = scenarios[si];
      var displayNum = (si + 1) < 10 ? '0' + (si + 1) : (si + 1);
      var scNum = $('#scenarioNum'); if (scNum) scNum.textContent = 'SCENARIO ' + displayNum + ' OF ' + scenarios.length;
      var scType = $('#scenarioType'); if (scType) scType.textContent = s.type;
      var scTitle = $('#scenarioTitle'); if (scTitle) scTitle.textContent = s.title;
      var scText = $('#scenarioText'); if (scText) scText.textContent = s.text;
      var scQ = $('#scenarioQuestion'); if (scQ) scQ.textContent = s.q;
      
      resBox.innerHTML = '';
      resBox.className = 'scenario-result';
      resetBtn.hidden = true;
      optsBox.innerHTML = '';
      
      var allButtons = [];
      s.o.forEach(function (opt, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = letters[i] + ' <span></span><b>→</b>';
        b.querySelector('span').textContent = opt.t;
        allButtons.push(b);
        
        b.addEventListener('click', function () {
          // Disable all buttons to prevent re-clicks
          allButtons.forEach(function (btn) {
            btn.disabled = true;
            btn.classList.remove('selected');
          });
          
          // Reveal the correct option in green
          s.o.forEach(function (op2, j) {
            if (op2.ok && allButtons[j]) {
              allButtons[j].classList.add('correct');
            }
          });
          
          // If clicked option was wrong, highlight it in red
          if (!opt.ok) {
            b.classList.add('incorrect');
          }
          b.classList.add('selected');
          
          // Display clear, high-contrast result badge and explanation
          var isOk = !!opt.ok;
          resBox.innerHTML = '<div class="scenario-result-badge ' + (isOk ? 'is-correct' : 'is-incorrect') + '">' +
            (isOk ? '✓ CORRECT LEGAL DECISION' : '✗ INCORRECT / RISKY LEGAL CHOICE') +
            '</div><p class="scenario-result-text">' + (opt.f || '') + '</p>';
          resBox.className = 'scenario-result ' + (isOk ? 'is-correct-result' : 'is-incorrect-result');
          resetBtn.hidden = false;
        });
        
        optsBox.appendChild(b);
      });
    };
    
    resetBtn.addEventListener('click', renderScenario);
    var nextBtn = $('#nextScenario');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        si = (si + 1) % scenarios.length;
        renderScenario();
      });
    }
    renderScenario();
  }

  // Reading progress on articles
  var bar = $('#readProgress'), body = $('.article-body');
  if (bar && body) {
    var update = function () {
      var r = body.getBoundingClientRect(), total = r.height - window.innerHeight * 0.5;
      var pct = total > 0 ? Math.min(100, Math.max(0, (-r.top / total) * 100)) : 0;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', update, { passive: true }); update();
  }
})();
