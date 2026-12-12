/* ============================================================
   Practica Kit · G-Academy — actividades evaluables (DEMO)
   Auto-inicializa por selectores. Declarativo por JSON:
     <div class="pk-quiz" data-quiz data-pass="80" data-next-url="...">
       <script type="application/json">{ "title":"", "questions":[
         { "q":"", "opts":["","","",""], "correct":0 } ] }</script>
     </div>
     <div class="pk-dnd" data-dnd data-pass="80" data-next-url="...">
       <script type="application/json">{ "hint":"",
         "zones":[{"id":"","title":""}],
         "items":[{"text":"","cat":""}] }</script>
     </div>
   ============================================================ */
(function(){
  "use strict";

  function shuffle(a){ for (var j=a.length-1;j>0;j--){ var k=Math.floor(Math.random()*(j+1)); var t=a[j]; a[j]=a[k]; a[k]=t; } return a; }
  function cfgOf(box){ var s = box.querySelector('script[type="application/json"]'); return s ? JSON.parse(s.textContent) : {}; }
  function passOf(box){ return parseInt(box.dataset.pass || '80', 10); }
  function nextUrlOf(box){ return box.dataset.nextUrl || 'panel.html'; }

  var MARK = '<span class="pk-opt__mark">' +
    '<svg class="ic-ok" viewBox="0 0 20 20"><path d="M4 10.5 8.5 15 16 5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '<svg class="ic-no" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15" stroke-linecap="round"/></svg>' +
    '</span>';
  var TMARK = '<span class="pk-token__mark">' +
    '<svg class="ic-ok" viewBox="0 0 20 20"><path d="M4 10.5 8.5 15 16 5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '<svg class="ic-no" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15" stroke-linecap="round"/></svg>' +
    '</span>';

  function polar(r, pct){ var t = Math.PI * (1 - pct / 100); return { x: 100 + r * Math.cos(t), y: 100 - r * Math.sin(t) }; }

  /* ── Reportador de calificación (puente de runtime) ───────────
     Activa por elemento con data-report="scorm" (o "none", por defecto).
     - SCORM: localiza la API del LMS (1.2 o 2004) y registra
       score + estado de aprobación/completado. Moodle guarda la nota.
     - Siempre emite el evento DOM 'ga:activity-result' para otras
       integraciones (LTI, xAPI, host propio).
     - Fuera de un LMS (demo/Pages): no hace nada. */
  function findSCORM(win){
    var w = win, n = 0;
    while (w && n < 12){
      try { if (w.API_1484_11) return { v: '2004', api: w.API_1484_11 }; if (w.API) return { v: '1.2', api: w.API }; } catch (e) {}
      if (w.parent === w) break; w = w.parent; n++;
    }
    try { if (win.opener) return findSCORM(win.opener); } catch (e) {}
    return null;
  }
  function reportResult(box, r){
    try { box.dispatchEvent(new CustomEvent('ga:activity-result', { bubbles: true, detail: r })); } catch (e) {}
    var mode = (box.dataset.report || 'none').toLowerCase();
    if (mode.indexOf('scorm') === -1) return;
    var s = findSCORM(window); if (!s) return;
    var api = s.api, scaled = r.max ? (r.score / r.max) : 0;
    try {
      if (s.v === '2004'){
        api.SetValue('cmi.score.raw', String(r.score));
        api.SetValue('cmi.score.min', '0');
        api.SetValue('cmi.score.max', String(r.max));
        api.SetValue('cmi.score.scaled', scaled.toFixed(4));
        api.SetValue('cmi.success_status', r.passed ? 'passed' : 'failed');
        api.SetValue('cmi.completion_status', 'completed');
        api.Commit('');
      } else {
        api.LMSSetValue('cmi.core.score.raw', String(r.score));
        api.LMSSetValue('cmi.core.score.min', '0');
        api.LMSSetValue('cmi.core.score.max', String(r.max));
        api.LMSSetValue('cmi.core.lesson_status', r.passed ? 'passed' : 'failed');
        api.LMSCommit('');
      }
    } catch (e) {}
  }

  /* ── QUIZ con tacómetro ───────────────────────────────────── */
  function initQuiz(box){
    var cfg = cfgOf(box), PASS = passOf(box), NEXT = nextUrlOf(box);
    var SRC = cfg.questions || [];
    box.innerHTML =
      '<div class="pk-quiz__head"><span class="pk-quiz__tag">Quiz</span>' +
      '<span class="pk-quiz__title">' + (cfg.title || 'Elige una opción') + '</span>' +
      '<span class="pk-quiz__count" data-count></span></div>' +
      '<div class="pk-quiz__body" data-body></div>' +
      '<div class="pk-quiz__foot"><span class="pk-fb" data-fb></span>' +
      '<button class="pk-btn" data-next disabled>Siguiente</button></div>';

    var body = box.querySelector('[data-body]'), count = box.querySelector('[data-count]');
    var fb = box.querySelector('[data-fb]'), next = box.querySelector('[data-next]');
    var deck = [], i = 0, score = 0, answered = false;

    function build(){
      return shuffle(SRC.map(function(item){
        var order = shuffle(item.opts.map(function(_, n){ return n; }));
        return { q:item.q, opts:order.map(function(k){ return item.opts[k]; }), correct:order.indexOf(item.correct) };
      }));
    }
    function renderQuestion(){
      answered = false; var item = deck[i];
      count.textContent = (i + 1) + ' / ' + deck.length;
      fb.textContent = ''; fb.className = 'pk-fb';
      next.disabled = true; next.textContent = (i === deck.length - 1) ? 'Ver resultado' : 'Siguiente';
      body.innerHTML = '<p class="pk-quiz__q">' + item.q + '</p>' +
        item.opts.map(function(opt, n){ return '<button class="pk-opt" data-i="' + n + '">' + MARK + '<span>' + opt + '</span></button>'; }).join('');
      body.querySelectorAll('.pk-opt').forEach(function(btn){ btn.addEventListener('click', function(){ choose(parseInt(btn.dataset.i, 10)); }); });
    }
    function choose(chosen){
      if (answered) return; answered = true;
      var item = deck[i], opts = body.querySelectorAll('.pk-opt');
      opts.forEach(function(b){ b.disabled = true; });
      opts[item.correct].classList.add('is-correct');
      if (chosen === item.correct){ score++; fb.textContent = '¡Correcto!'; fb.className = 'pk-fb ok'; }
      else { opts[chosen].classList.add('is-wrong'); fb.textContent = 'Incorrecto. La respuesta correcta está en verde.'; fb.className = 'pk-fb no'; }
      next.disabled = false;
    }
    next.addEventListener('click', function(){
      if (!answered) return;
      if (i < deck.length - 1){ i++; renderQuestion(); } else { renderResult(); }
    });

    function renderResult(){
      var total = deck.length, pct = Math.round(score / total * 100), passed = pct >= PASS;
      var minN = Math.ceil(PASS / 100 * total), color = passed ? '#2f7d4f' : '#c0392b';
      reportResult(box, { id: 'quiz', score: score, max: total, pct: pct, passed: passed });
      var ARC = Math.PI * 80, tick = polar(88, PASS), tickIn = polar(72, PASS), tickLab = polar(101, PASS), n0 = polar(66, 0);
      box.querySelector('.pk-quiz__head').style.display = 'none';
      box.querySelector('.pk-quiz__foot').style.display = 'none';
      body.innerHTML =
        '<div class="pk-result">' +
          '<svg class="pk-gauge" viewBox="0 0 200 116" role="img" aria-label="Resultado ' + pct + '%">' +
            '<path class="pk-gauge__track" d="M20 100 A80 80 0 0 1 180 100"/>' +
            '<path class="pk-gauge__val" d="M20 100 A80 80 0 0 1 180 100" style="stroke:' + color + ';stroke-dasharray:0 1000"/>' +
            '<line class="pk-gauge__tick" x1="' + tick.x.toFixed(1) + '" y1="' + tick.y.toFixed(1) + '" x2="' + tickIn.x.toFixed(1) + '" y2="' + tickIn.y.toFixed(1) + '"/>' +
            '<text class="pk-gauge__cap" x="' + tickLab.x.toFixed(1) + '" y="' + tickLab.y.toFixed(1) + '" text-anchor="middle">' + PASS + '%</text>' +
            '<text class="pk-gauge__num" x="100" y="86" text-anchor="middle" style="fill:' + color + '">0%</text>' +
            '<line class="pk-gauge__needle" x1="100" y1="100" x2="' + n0.x.toFixed(1) + '" y2="' + n0.y.toFixed(1) + '"/>' +
            '<circle class="pk-gauge__hub" cx="100" cy="100" r="6"/>' +
          '</svg>' +
          '<p class="pk-verdict ' + (passed ? 'ok' : 'no') + '">' + (passed ? 'Aprobado' : 'No alcanzado') + '</p>' +
          '<p class="pk-sub">' + score + ' de ' + total + ' correctas. ' +
            (passed ? 'Superaste el mínimo del ' + PASS + '%. Puedes avanzar a la siguiente lección.'
                    : 'Necesitas al menos ' + PASS + '% (' + minN + ' de ' + total + ') para avanzar. Repasa y vuelve a intentarlo.') + '</p>' +
          '<div class="pk-result__btns">' +
            (passed ? '<button class="pk-btn" data-continue>Siguiente lección →</button><button class="pk-btn pk-btn--ghost" data-retry>Repetir</button>'
                    : '<button class="pk-btn" data-retry>Reintentar</button>') +
          '</div></div>';

      var valPath = body.querySelector('.pk-gauge__val'), needle = body.querySelector('.pk-gauge__needle'), num = body.querySelector('.pk-gauge__num');
      var start = null, dur = 1100;
      function step(ts){
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / dur), e = 1 - Math.pow(1 - p, 3), v = pct * e;
        valPath.style.strokeDasharray = ((v / 100) * ARC).toFixed(1) + ' 1000';
        var nd = polar(66, v); needle.setAttribute('x2', nd.x.toFixed(1)); needle.setAttribute('y2', nd.y.toFixed(1));
        num.textContent = Math.round(v) + '%';
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      var retry = body.querySelector('[data-retry]'); if (retry) retry.addEventListener('click', reset);
      var cont = body.querySelector('[data-continue]'); if (cont) cont.addEventListener('click', function(){ location.href = NEXT; });
    }
    function reset(){
      i = 0; score = 0; deck = build();
      box.querySelector('.pk-quiz__head').style.display = '';
      box.querySelector('.pk-quiz__foot').style.display = '';
      renderQuestion();
    }
    deck = build(); renderQuestion();
  }

  /* ── DRAG & DROP · clasificar ─────────────────────────────── */
  function initDnd(box){
    var cfg = cfgOf(box), PASS = passOf(box), NEXT = nextUrlOf(box);
    var zones = cfg.zones || [], items = cfg.items || [];
    box.innerHTML =
      '<div class="pk-dnd__head"><span class="pk-dnd__tag">Clasificar</span>' +
      '<span class="pk-dnd__hint">' + (cfg.hint || 'Arrastra cada ficha a su categoría. En táctil: toca la ficha y luego la zona.') + '</span></div>' +
      '<div class="pk-pool" data-drop data-cat=""></div>' +
      '<div class="pk-zones">' + zones.map(function(z){
        return '<div class="pk-zone" data-cat="' + z.id + '"><div class="pk-zone__title">' + z.title + '</div><div class="pk-zone__drop" data-drop data-cat="' + z.id + '"></div></div>';
      }).join('') + '</div>' +
      '<div class="pk-dnd__foot"><span class="pk-fb" data-fb></span><button class="pk-btn" data-check disabled>Comprobar</button></div>';

    var pool = box.querySelector('.pk-pool');
    var drops = Array.prototype.slice.call(box.querySelectorAll('[data-drop]'));
    var foot = box.querySelector('.pk-dnd__foot');
    var dragged = null, selected = null, checked = false;

    function allTokens(){ return Array.prototype.slice.call(box.querySelectorAll('.pk-token')); }
    function footHTML(){ return '<span class="pk-fb" data-fb></span><button class="pk-btn" data-check disabled>Comprobar</button>'; }
    function updateCheck(){ var c = foot.querySelector('[data-check]'); if (c) c.disabled = pool.querySelectorAll('.pk-token').length > 0; }
    function place(token, dropEl){ dropEl.appendChild(token); updateCheck(); }

    function makeToken(item){
      var t = document.createElement('div');
      t.className = 'pk-token'; t.draggable = true; t.dataset.cat = item.cat;
      t.innerHTML = TMARK + '<span>' + item.text + '</span>';
      t.addEventListener('dragstart', function(e){ if (checked) return; dragged = t; t.classList.add('is-dragging'); e.dataTransfer.effectAllowed = 'move'; });
      t.addEventListener('dragend', function(){ t.classList.remove('is-dragging'); dragged = null; });
      t.addEventListener('click', function(e){
        if (checked) return; e.stopPropagation();
        if (selected === t){ t.classList.remove('is-selected'); selected = null; }
        else { if (selected) selected.classList.remove('is-selected'); selected = t; t.classList.add('is-selected'); }
      });
      return t;
    }
    drops.forEach(function(d){
      d.addEventListener('dragover', function(e){ if (checked) return; e.preventDefault(); d.classList.add('is-over'); });
      d.addEventListener('dragleave', function(){ d.classList.remove('is-over'); });
      d.addEventListener('drop', function(e){ if (checked) return; e.preventDefault(); d.classList.remove('is-over'); if (dragged) place(dragged, d); });
      d.addEventListener('click', function(){ if (checked || !selected) return; var s = selected; s.classList.remove('is-selected'); selected = null; place(s, d); });
    });
    foot.addEventListener('click', function(e){
      var el = e.target.closest('button'); if (!el) return;
      if (el.hasAttribute('data-check') && !el.disabled) runCheck();
      else if (el.hasAttribute('data-retry')) reset();
      else if (el.hasAttribute('data-continue')) location.href = NEXT;
    });
    function runCheck(){
      if (checked) return; checked = true;
      var tokens = allTokens(), score = 0, total = tokens.length;
      tokens.forEach(function(t){
        t.draggable = false; var zone = t.closest('.pk-zone'); var cat = zone ? zone.dataset.cat : '';
        if (cat === t.dataset.cat){ t.classList.add('is-correct'); score++; } else { t.classList.add('is-wrong'); }
      });
      var pct = Math.round(score / total * 100), passed = pct >= PASS;
      reportResult(box, { id: 'dnd', score: score, max: total, pct: pct, passed: passed });
      foot.innerHTML =
        '<span class="pk-fb ' + (passed ? 'ok' : 'no') + '">' + (passed ? '✓ Aprobado · ' : '✗ No alcanzado · ') + score + ' de ' + total + ' (' + pct + '%)</span>' +
        '<span style="margin-left:auto;display:flex;gap:10px">' +
          (passed ? '<button class="pk-btn" data-continue>Siguiente lección →</button><button class="pk-btn pk-btn--ghost" data-retry>Repetir</button>'
                  : '<button class="pk-btn" data-retry>Reintentar</button>') + '</span>';
    }
    function reset(){
      checked = false; selected = null; dragged = null;
      drops.forEach(function(d){ d.innerHTML = ''; });
      foot.innerHTML = footHTML(); build();
    }
    function build(){ shuffle(items.slice()).forEach(function(item){ pool.appendChild(makeToken(item)); }); updateCheck(); }
    document.addEventListener('click', function(){ if (selected){ selected.classList.remove('is-selected'); selected = null; } });
    build();
  }

  function boot(){
    document.querySelectorAll('[data-quiz]').forEach(initQuiz);
    document.querySelectorAll('[data-dnd]').forEach(initDnd);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
