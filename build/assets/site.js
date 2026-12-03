// Classic script (no modules: file:// pages cannot load ES modules). Search + term popovers.
(function (window, document) {
  'use strict';

  /** Case-insensitive substring search over title, id, aliases, summary. Title/alias/id hits rank first. */
  function searchIndex(index, query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    var hits = [];
    (index || []).forEach(function (e, i) {
      var title = (e.title + ' ' + e.id).toLowerCase();
      var aliases = (e.aliases || []).join(' ').toLowerCase();
      var rank = title.indexOf(q) >= 0 ? 0 : aliases.indexOf(q) >= 0 ? 1
        : String(e.summary || '').toLowerCase().indexOf(q) >= 0 ? 2 : -1;
      if (rank >= 0) hits.push({ e: e, rank: rank, i: i });
    });
    hits.sort(function (a, b) { return a.rank - b.rank || a.i - b.i; });
    return hits.map(function (h) { return h.e; });
  }

  window.KB = { searchIndex: searchIndex };
  if (!document) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---------- search ----------
  function initSearch() {
    var input = document.querySelector('.search-input');
    var list = document.querySelector('.search-results');
    if (!input || !list) return;
    var active = -1;

    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; }
    function items() { return list.querySelectorAll('a'); }
    function setActive(i) {
      var a = items();
      if (!a.length) return;
      active = (i + a.length) % a.length;
      for (var k = 0; k < a.length; k++) a[k].setAttribute('aria-selected', k === active ? 'true' : 'false');
      a[active].scrollIntoView({ block: 'nearest' });
    }
    function render() {
      var results = searchIndex(window.SEARCH_INDEX, input.value).slice(0, 30);
      list.innerHTML = '';
      active = -1;
      if (!input.value.trim()) return close();
      if (!results.length) {
        list.appendChild(el('li', 'search-empty', '没有找到相关页面'));
      }
      results.forEach(function (e) {
        var li = el('li');
        var a = el('a', 'search-hit');
        a.href = encodeURIComponent(e.id) + '.html';
        a.setAttribute('role', 'option');
        var top = el('span', 'search-hit-top');
        top.appendChild(el('span', 'search-hit-title', e.title));
        top.appendChild(el('span', 'chip chip-' + e.type, e.label || e.type));
        a.appendChild(top);
        a.appendChild(el('span', 'search-hit-summary', e.summary));
        li.appendChild(a);
        list.appendChild(li);
      });
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }

    input.addEventListener('input', render);
    input.addEventListener('focus', function () { if (input.value.trim()) render(); });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (list.hidden) render(); setActive(active + 1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActive(active - 1); }
      else if (ev.key === 'Enter') {
        var a = items();
        var target = a[active >= 0 ? active : 0];
        if (target) { ev.preventDefault(); window.location.href = target.getAttribute('href'); }
      } else if (ev.key === 'Escape') { close(); }
    });
    list.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { close(); input.focus(); } });
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest || !ev.target.closest('.search')) close();
    });
  }

  // ---------- term popover ----------
  function initTerms() {
    var terms = document.querySelectorAll('.term[data-def]');
    if (!terms.length) return;
    var pop = el('div', 'term-pop');
    pop.id = 'term-pop';
    pop.setAttribute('role', 'tooltip');
    pop.hidden = true;
    document.body.appendChild(pop);
    var current = null;
    var lastPointer = null; // 'mouse' | 'touch' | 'pen' | null (keyboard)

    function place(term) {
      var margin = 8;
      var vw = document.documentElement.clientWidth;
      var vh = document.documentElement.clientHeight;
      pop.style.maxWidth = Math.min(320, vw - margin * 2) + 'px';
      pop.style.left = '0px';
      pop.style.top = '0px';
      var r = term.getBoundingClientRect();
      var w = pop.offsetWidth, h = pop.offsetHeight;
      var left = Math.max(margin, Math.min(r.left + r.width / 2 - w / 2, vw - w - margin));
      var top = r.bottom + 6;
      if (top + h > vh - margin && r.top - 6 - h >= margin) top = r.top - 6 - h;
      top = Math.max(margin, Math.min(top, vh - h - margin));
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    }
    function show(term) {
      if (current && current !== term) current.removeAttribute('aria-describedby');
      current = term;
      pop.textContent = term.getAttribute('data-def');
      pop.hidden = false;
      term.setAttribute('aria-describedby', 'term-pop');
      place(term);
    }
    function hide() {
      pop.hidden = true;
      if (current) current.removeAttribute('aria-describedby');
      current = null;
    }

    document.addEventListener('pointerdown', function (ev) {
      lastPointer = ev.pointerType || 'mouse';
      if (current && !current.contains(ev.target) && !pop.contains(ev.target)) hide();
    }, true);
    document.addEventListener('keydown', function (ev) {
      lastPointer = null;
      if (ev.key === 'Escape' && current) hide();
    }, true);

    Array.prototype.forEach.call(terms, function (term) {
      term.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') show(term); });
      term.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && current === term) hide(); });
      term.addEventListener('focus', function () { if (lastPointer === null) show(term); });
      term.addEventListener('blur', function () { if (current === term) hide(); });
      term.addEventListener('click', function (ev) {
        if (lastPointer !== 'touch' && lastPointer !== 'pen') return;
        // Tap: first tap shows the definition (and blocks a wrapped link); second tap hides or follows the link.
        if (current !== term) { ev.preventDefault(); show(term); }
        else if (!ev.target.closest('a')) hide();
      });
      term.addEventListener('keydown', function (ev) {
        if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === term) {
          ev.preventDefault();
          if (current === term) hide(); else show(term);
        }
      });
    });
    window.addEventListener('scroll', function () { if (current) place(current); }, { passive: true });
    window.addEventListener('resize', function () { if (current) place(current); });
  }

  // ---------- diagram scroll overlay ----------
  // A transparent button over each embedded diagram so wheel/touch scrolling moves the page, not the diagram.
  // Activating it (click / Enter / Space) lets the iframe take input until the mouse leaves the diagram or the
  // reader clicks or tabs elsewhere on the page. Rendered hidden, so without JS the iframe works as before.
  function initDiagramOverlays() {
    var overlays = document.querySelectorAll('.diagram-overlay');
    Array.prototype.forEach.call(overlays, function (btn) {
      var stage = btn.parentNode;
      var frame = stage.querySelector('iframe');
      function arm() { btn.hidden = false; }
      btn.hidden = false;
      btn.addEventListener('click', function () {
        btn.hidden = true;
        if (frame) frame.focus();
      });
      stage.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && btn.hidden) arm(); });
      document.addEventListener('pointerdown', function (ev) { if (btn.hidden && !stage.contains(ev.target)) arm(); }, true);
      document.addEventListener('focusin', function (ev) { if (btn.hidden && !stage.contains(ev.target)) arm(); });
    });
  }

  // ---------- full field list (table pages) ----------
  // Text filter + "only key / picked fields" toggle; a #af-<FIELD> link opens the collapsed list first.
  function initFieldFilters() {
    Array.prototype.forEach.call(document.querySelectorAll('details.all-fields'), function (box) {
      var input = box.querySelector('.field-filter');
      var only = box.querySelector('.field-only-picked');
      var count = box.querySelector('.field-count');
      var rows = box.querySelectorAll('tbody tr');
      function apply() {
        var q = (input.value || '').trim().toLowerCase();
        var shown = 0;
        Array.prototype.forEach.call(rows, function (tr) {
          var ok = (!q || tr.textContent.toLowerCase().indexOf(q) >= 0)
            && (!only.checked || tr.classList.contains('is-picked') || !!tr.querySelector('.chip-key'));
          tr.hidden = !ok;
          if (ok) shown++;
        });
        count.textContent = shown === rows.length ? '' : '显示 ' + shown + ' / ' + rows.length;
      }
      input.addEventListener('input', apply);
      only.addEventListener('change', apply);
    });
    function openTarget() {
      var id = location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch (e) { /* malformed %-escape: use the raw hash */ }
      var t = id && document.getElementById(id);
      var box = t && t.closest && t.closest('details.all-fields');
      if (box && !box.open) { box.open = true; t.scrollIntoView(); }
    }
    window.addEventListener('hashchange', openTarget);
    openTarget();
  }

  function init() { initSearch(); initTerms(); initDiagramOverlays(); initFieldFilters(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window, typeof document === 'undefined' ? undefined : document);
