/* ============================================================
   Aula Kit · G-Academy — comportamiento de elementos (DEMO)
   Auto-inicializa por selectores. Incluir una sola vez por página:
     <script src="recursos/aula-kit.js" defer></script>
   Elementos:
     [data-tabs]         · pestañas
     .ga-flashcard       · voltear para revelar
     .ga-console[data-interactive] · terminal guiada (pasos en JSON)
     [data-course]       · curso por interacciones (lienzos) + pager
   ============================================================ */
(function(){
  "use strict";

  /* ── Pestañas ─────────────────────────────────────────────── */
  function initTabs(box){
    var tabs = box.querySelectorAll('.ga-tabs__tab');
    var panels = box.querySelectorAll('.ga-tabs__panel');
    tabs.forEach(function(tab){
      tab.addEventListener('click', function(){
        tabs.forEach(function(t){ t.classList.remove('is-active'); });
        panels.forEach(function(p){ p.classList.remove('is-active'); });
        tab.classList.add('is-active');
        var panel = box.querySelector('[data-panel="' + tab.dataset.tab + '"]');
        if (panel) panel.classList.add('is-active');
      });
    });
  }

  /* ── Flashcards ───────────────────────────────────────────── */
  function initFlashcard(card){
    card.addEventListener('click', function(){ card.classList.toggle('is-flipped'); });
  }

  /* ── Terminal guiada ──────────────────────────────────────── */
  function initConsole(con){
    var screen = con.querySelector('.ga-console__screen');
    var dataEl = con.querySelector('.ga-console__steps');
    if (!screen || !dataEl) return;
    var steps = JSON.parse(dataEl.textContent);
    var idx = 0;

    function norm(s){ return s.trim().replace(/\s+/g, ' ').replace(/;$/, '').toLowerCase(); }
    function lineIn(prompt, cmd){
      var el = document.createElement('div'); el.className = 'ga-console__in';
      var p = document.createElement('span'); p.className = 'ga-console__prompt'; p.textContent = prompt;
      el.appendChild(p); el.appendChild(document.createTextNode(cmd)); return el;
    }
    function lineOut(text){
      var el = document.createElement('div'); el.className = 'ga-console__out'; el.textContent = text; return el;
    }
    function commit(typed){
      var step = steps[idx];
      screen.appendChild(lineIn(step.prompt, typed));
      if (step.out && step.out.trim() !== '') screen.appendChild(lineOut(step.out));
      idx++; renderActive();
    }
    function renderActive(){
      var old = con.querySelector('.ga-console__active'); if (old) old.remove();
      if (idx >= steps.length){
        var done = document.createElement('div'); done.className = 'ga-console__done';
        done.textContent = '✓ Secuencia completa'; screen.appendChild(done); return;
      }
      var step = steps[idx];
      var wrap = document.createElement('div'); wrap.className = 'ga-console__active';
      var form = document.createElement('form'); form.className = 'ga-console__form';
      var p = document.createElement('span'); p.className = 'ga-console__prompt'; p.textContent = step.prompt;
      var input = document.createElement('input');
      input.className = 'ga-console__input'; input.type = 'text';
      input.autocomplete = 'off'; input.spellcheck = false;
      input.placeholder = 'escribe el comando y pulsa Enter…';
      form.appendChild(p); form.appendChild(input);

      var tools = document.createElement('div'); tools.className = 'ga-console__tools';
      var bHint = document.createElement('button'); bHint.type = 'button'; bHint.className = 'ga-console__btn'; bHint.textContent = 'Pista';
      var bAuto = document.createElement('button'); bAuto.type = 'button'; bAuto.className = 'ga-console__btn'; bAuto.textContent = 'Autoescribir';
      var msg = document.createElement('span'); msg.className = 'ga-console__msg';
      tools.appendChild(bHint); tools.appendChild(bAuto); tools.appendChild(msg);

      wrap.appendChild(form); wrap.appendChild(tools);
      screen.appendChild(wrap); input.focus();

      form.addEventListener('submit', function(e){
        e.preventDefault();
        var v = input.value; if (!v.trim()) return;
        if (norm(v) === norm(step.cmd)){ commit(v.trim()); }
        else { msg.textContent = 'Ese comando no es el esperado aquí. Prueba de nuevo o usa Pista.'; msg.className = 'ga-console__msg bad'; }
      });
      bHint.addEventListener('click', function(){ msg.textContent = 'Escribe:  ' + step.cmd; msg.className = 'ga-console__msg'; input.focus(); });
      bAuto.addEventListener('click', function(){
        input.value = ''; input.disabled = true; bAuto.disabled = true; bHint.disabled = true;
        var i = 0, cmd = step.cmd;
        var timer = setInterval(function(){
          input.value = cmd.slice(0, ++i);
          if (i >= cmd.length){ clearInterval(timer); setTimeout(function(){ commit(cmd.trim()); }, 260); }
        }, 38);
      });
    }
    renderActive();
  }

  /* ── Curso por interacciones (lienzos) + pager ───────────────
     Avisa a practica-kit cuando se entra/sale del lienzo activo,
     por si contiene una actividad (evento 'ga:canvas'). ───────── */
  function initCourse(root){
    var canvases = Array.prototype.slice.call(root.querySelectorAll('.canvas'));
    var segs     = Array.prototype.slice.call(root.querySelectorAll('.progress__seg'));
    var count    = root.querySelector('.progress__count');
    var prev     = root.querySelector('[data-prev]');
    var next     = root.querySelector('[data-next]');
    var endUrl   = root.dataset.end || 'panel.html';
    if (!canvases.length || !prev || !next) return;
    var total = canvases.length, i = 0;

    function render(){
      canvases.forEach(function(c, n){ c.classList.toggle('is-active', n === i); });
      segs.forEach(function(s, n){ s.classList.toggle('is-done', n < i); s.classList.toggle('is-current', n === i); });
      if (count) count.textContent = (i + 1) + ' / ' + total;
      prev.classList.toggle('is-disabled', i === 0);
      next.textContent = (i === total - 1) ? 'Terminar' : 'Siguiente →';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function go(n){ i = Math.max(0, Math.min(total - 1, n)); render(); }

    prev.addEventListener('click', function(e){ e.preventDefault(); if (i > 0) go(i - 1); });
    next.addEventListener('click', function(e){
      e.preventDefault();
      if (i === total - 1){ location.href = endUrl; return; }
      go(i + 1);
    });
    document.addEventListener('keydown', function(e){
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') next.click();
      if (e.key === 'ArrowLeft' && i > 0) go(i - 1);
    });
    render();
  }

  function boot(){
    document.querySelectorAll('[data-tabs]').forEach(initTabs);
    document.querySelectorAll('.ga-flashcard').forEach(initFlashcard);
    document.querySelectorAll('.ga-console[data-interactive]').forEach(initConsole);
    document.querySelectorAll('[data-course]').forEach(initCourse);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
