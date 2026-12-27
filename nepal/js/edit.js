/* shikut.com — простой визуальный редактор страницы (editor-v1, 27.12.2026).
 * Включается только по ?edit=1 (загрузчик в <head> страницы подключает этот файл лениво).
 *  ?edit=1          → «студия»: панель + превью страницы в iframe нужной ширины (375 / 430 / 1440).
 *  ?edit=1&frame=1  → сама страница внутри iframe: правка текста, сдвиг/размер, порядок блоков.
 * Правки живут в localStorage (ключ по адресу страницы). «Готово» скачивает JSON для бота,
 * его применяет Spatial Experience/Система/рабочие/editor/apply_edits.py.
 */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  if (Q.get('edit') !== '1') return;
  var IN_FRAME = Q.get('frame') === '1' && window.parent !== window;
  var KEY = 'shikut-edit:v1:' + location.pathname;
  var UIKEY = 'shikut-edit:ui';
  var MQ = { mobile: '(max-width:899px)', desktop: '(min-width:900px)' };
  var BP_NAME = { mobile: 'телефон (до 899 px)', desktop: 'компьютер (от 900 px)', all: 'все экраны' };

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.ops) return s; } catch (e) {}
    return { hash: null, ops: [], redo: [] };
  }
  function save(S) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Не получилось сохранить правки в браузере: ' + e.message); } }
  function ui(k, v) {
    var o = {}; try { o = JSON.parse(localStorage.getItem(UIKEY)) || {}; } catch (e) {}
    if (v === undefined) return o[k];
    o[k] = v; try { localStorage.setItem(UIKEY, JSON.stringify(o)); } catch (e) {}
  }
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  function textOf(html) { var d = document.createElement('div'); d.innerHTML = html; return norm(d.textContent); }

  /* итоговые стили из списка правок: {sel: {mobile:{prop:val}, desktop:{...}, img, flex}} */
  function styleMap(ops) {
    var m = {};
    ops.forEach(function (o) {
      if (o.t !== 'style') return;
      var x = m[o.sel] || (m[o.sel] = { mobile: {}, desktop: {}, img: false, flex: false });
      if (o.img) x.img = true; if (o.flex) x.flex = true;
      if (o.after == null) delete x[o.bp][o.prop]; else x[o.bp][o.prop] = o.after;
    });
    return m;
  }
  function cssFrom(m) {
    var out = [];
    ['mobile', 'desktop'].forEach(function (bp) {
      var rules = [];
      Object.keys(m).forEach(function (sel) {
        var p = m[sel][bp], d = [];
        if (p.translate) d.push('translate:' + p.translate + '!important');
        if (p.width) {
          d.push('width:' + p.width + '!important', 'max-width:none!important');
          if (m[sel].img) d.push('height:auto!important');
          if (m[sel].flex) d.push('flex:0 0 auto!important');
        }
        if (d.length) rules.push('  ' + sel + ':not(#ed_){' + d.join(';') + '}');
      });
      if (rules.length) out.push('@media ' + MQ[bp] + '{\n' + rules.join('\n') + '\n}');
    });
    return out.join('\n');
  }

  if (IN_FRAME) canvas(); else studio();

  /* =========================== СТУДИЯ (верхнее окно) =========================== */
  function studio() {
    var D = document;
    function boot() {
      [].slice.call(D.querySelectorAll('plaintext')).forEach(function (n) { n.remove(); });
      [].slice.call(D.body.childNodes).forEach(function (n) { n.remove(); });
      var st = D.createElement('style');
      st.textContent = [
        'html,body{margin:0;height:100%;background:#202124;color:#eee;font:14px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%;overflow:hidden}',
        '#edbar{position:fixed;left:0;right:0;top:0;z-index:5;background:#2b2c2f;border-bottom:1px solid #444;padding:6px 6px 4px;display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center}',
        '#edbar .g{display:flex;gap:3px;align-items:center;flex-wrap:wrap}',
        '#edbar button{font:inherit;color:#eee;background:#3a3b3f;border:1px solid #555;border-radius:8px;padding:6px 9px;min-height:34px;min-width:34px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
        '#edbar button[aria-pressed=true]{background:#2f6fde;border-color:#5b93ff;color:#fff}',
        '#edbar button:disabled{opacity:.35;cursor:default}',
        '#edbar button.go{background:#C8161E;border-color:#e2464d;color:#fff;font-weight:600}',
        '#edbar .sep{width:1px;height:26px;background:#555;margin:0 2px}',
        '#edbar input[type=range]{width:110px;accent-color:#2f6fde}',
        '#edbar .val{min-width:44px;font-variant-numeric:tabular-nums;color:#bbb}',
        '#edctx{display:flex;flex-wrap:wrap;gap:3px 6px;align-items:center;width:100%}',
        '#edctx:empty{display:none}',
        '#edmsg{width:100%;font-size:12px;color:#aab;min-height:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '#edmsg b{color:#fff;font-weight:600}',
        '#edstage{position:fixed;left:0;right:0;bottom:0;overflow:hidden;display:flex;justify-content:center}',
        '#edwrap{position:relative;flex:none;overflow:hidden;box-shadow:0 0 0 1px #555,0 6px 30px rgba(0,0,0,.5);background:#fff}',
        '@media (max-width:520px){#edbar{padding:4px 4px 3px;gap:3px 4px;font-size:13px}#edbar button{padding:4px 7px;min-height:32px;min-width:32px}#edbar .sep{display:none}#edbar input[type=range]{width:90px}#edmsg{font-size:11px}}',
        '#edframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#0D1613}'
      ].join('\n');
      D.head.appendChild(st);
      D.title = '✎ ' + (D.title || 'Редактор');
      D.body.innerHTML =
        '<div id="edbar">' +
        '<div class="g" id="edw"><button data-w="375">📱 375</button><button data-w="430">📱 430</button><button data-w="1440">🖥 Комп.</button></div>' +
        '<span class="sep"></span>' +
        '<div class="g" id="edm"><button data-m="view" title="Обычный просмотр, ничего не правится">👁 Смотреть</button><button data-m="text" title="Нажми на текст и пиши">✎ Текст</button><button data-m="move" title="Сдвиг и размер блоков и картинок">✥ Двигать</button><button data-m="order" title="Поменять блоки местами">⇅ Порядок</button></div>' +
        '<span class="sep"></span>' +
        '<div class="g"><button id="edundo" title="Отменить (⌘Z)">↶</button><button id="edredo" title="Вернуть (⇧⌘Z)">↷</button><button id="edreset" title="Сбросить все правки">Сброс</button><button id="eddone" class="go" title="Скачать файл правок">Готово ⬇</button></div>' +
        '<div id="edctx"></div><div id="edmsg"></div></div>' +
        '<div id="edstage"><div id="edwrap"><iframe id="edframe" title="Превью страницы"></iframe></div></div>';
      var bar = D.getElementById('edbar'), stage = D.getElementById('edstage'), wrap = D.getElementById('edwrap'), fr = D.getElementById('edframe');
      var ctx = D.getElementById('edctx'), msg = D.getElementById('edmsg');
      var W = +ui('w') || (innerWidth < 700 ? 375 : 1440), MODE = ui('mode') || 'text', ST = {};
      bar.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); }); // не забирать фокус у текста в iframe
      function api() { try { return fr.contentWindow && fr.contentWindow.__ED; } catch (e) { return null; } }
      function cmd(n, a) { var A = api(); if (A) return A.cmd(n, a); }
      function layout() {
        var top = bar.getBoundingClientRect().height; stage.style.top = top + 'px';
        var aw = stage.clientWidth - (W >= 900 ? 16 : 0), ah = stage.clientHeight;
        var s = Math.min(1, aw / W);
        var fh = Math.round(ah / s);
        fr.style.width = W + 'px'; fr.style.height = fh + 'px'; fr.style.transform = s < 1 ? 'scale(' + s + ')' : '';
        wrap.style.width = Math.floor(W * s) + 'px'; wrap.style.height = ah + 'px';
      }
      function setW(w) {
        cmd('flush'); W = w; ui('w', w);
        [].forEach.call(D.querySelectorAll('#edw button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.w === W); });
        layout();
        fr.src = location.pathname + '?edit=1&frame=1&w=' + W;
      }
      function setMode(m) { MODE = m; ui('mode', m); cmd('mode', m); render(); }
      D.getElementById('edw').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setW(+b.dataset.w); });
      D.getElementById('edm').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setMode(b.dataset.m); });
      D.getElementById('edundo').onclick = function () { cmd('undo'); };
      D.getElementById('edredo').onclick = function () { cmd('redo'); };
      D.getElementById('edreset').onclick = function () {
        if (confirm('Сбросить ВСЕ правки этой страницы? Отменить будет нельзя.\n(Если файл правок уже скачан и отправлен — можно.)')) cmd('reset');
      };
      D.getElementById('eddone').onclick = function () { cmd('flush'); download(); };
      function b(label, c, a, title, pressed) {
        return '<button data-c="' + c + '"' + (a != null ? ' data-a="' + a + '"' : '') + (title ? ' title="' + title + '"' : '') + (pressed != null ? ' aria-pressed="' + pressed + '"' : '') + '>' + label + '</button>';
      }
      var STEP = +ui('step') || 1;
      function render() {
        [].forEach.call(D.querySelectorAll('#edm button'), function (x) { x.setAttribute('aria-pressed', x.dataset.m === MODE); });
        var h = '';
        if (MODE === 'text') {
          h = b('<b>Ж</b>', 'bold', null, 'Жирный (⌘B)') + b('<i>К</i>', 'italic', null, 'Курсив (⌘I)') + b('✓ Готово с этим текстом', 'finish');
        } else if (MODE === 'move') {
          h = b('←', 'nudge', 'l') + b('↑', 'nudge', 'u') + b('↓', 'nudge', 'd') + b('→', 'nudge', 'r') +
            b('шаг ' + STEP, 'step', null, 'Шаг стрелок: 1 / 5 / 20 px') +
            '<span class="sep"></span>ширина <input id="edsize" type="range" min="5" max="150" step="1"><span class="val" id="edsizev"></span>' +
            b('⬆ блок', 'parent', null, 'Выделить блок уровнем выше') + b('⟲ блок', 'clearstyle', null, 'Вернуть этот блок как было (на этом экране)');
        } else if (MODE === 'order') {
          h = b('▲ выше', 'swap', -1, 'Поменять местами с предыдущим') + b('▼ ниже', 'swap', 1, 'Поменять местами со следующим') + b('⬆ блок', 'parent', null, 'Выделить блок уровнем выше');
        }
        if (ctx.dataset.mode !== MODE || ctx.dataset.step != STEP) { ctx.innerHTML = h; ctx.dataset.mode = MODE; ctx.dataset.step = STEP; bindRange(); }
        var has = !!ST.hasSel;
        [].forEach.call(ctx.querySelectorAll('button'), function (x) {
          var c = x.dataset.c; x.disabled = !ST.ready || ((c === 'bold' || c === 'italic' || c === 'finish') ? !ST.editing : (c === 'step' ? false : !has));
        });
        var r = D.getElementById('edsize');
        if (r) { r.disabled = !has; if (has && ST.width != null && D.activeElement !== r) { r.value = ST.width; D.getElementById('edsizev').textContent = ST.width + '%'; } if (!has) D.getElementById('edsizev').textContent = ''; }
        D.getElementById('edundo').disabled = !ST.canUndo; D.getElementById('edredo').disabled = !ST.canRedo;
        D.getElementById('eddone').textContent = 'Готово ⬇' + (ST.count ? ' (' + ST.count + ')' : '');
        var bpTxt = '<b>' + (W >= 900 ? 'Компьютер' : 'Телефон ' + W) + '</b> — сдвиг и размер пишутся только для ' + (W >= 900 ? 'компьютера' : 'телефонов') + '. ';
        msg.innerHTML = (ST.msg ? ST.msg : bpTxt + (ST.label ? 'Выбрано: ' + ST.label : hint()));
      }
      function hint() {
        return { view: 'Обычный просмотр: ссылки и кнопки работают.', text: 'Нажми на текст, чтобы писать. Жирный/курсив — кнопками.', move: 'Нажми на блок или картинку, потом тяни её или угол (ручка ◢).', order: 'Нажми на блок, потом ▲▼ или перетащи его на место соседа.' }[MODE] || '';
      }
      function bindRange() {
        var r = D.getElementById('edsize'); if (!r) return;
        r.addEventListener('input', function () { D.getElementById('edsizev').textContent = r.value + '%'; cmd('size', +r.value); });
        r.addEventListener('change', function () { cmd('sizeend', +r.value); });
      }
      ctx.addEventListener('click', function (e) {
        var x = e.target.closest('button'); if (!x) return;
        if (x.dataset.c === 'step') { STEP = STEP === 1 ? 5 : STEP === 5 ? 20 : 1; ui('step', STEP); render(); return; }
        if (x.dataset.c === 'nudge') { var s = STEP, a = x.dataset.a; cmd('nudge', [a === 'l' ? -s : a === 'r' ? s : 0, a === 'u' ? -s : a === 'd' ? s : 0]); return; }
        cmd(x.dataset.c, x.dataset.a != null ? +x.dataset.a || x.dataset.a : undefined);
      });
      window.__EDS = {
        state: function (s) { ST = s || {}; render(); },
        mode: function () { return MODE; },
        key: function (e) { onKey(e); }
      };
      function onKey(e) {
        var m = e.metaKey || e.ctrlKey;
        if (m && (e.key === 'z' || e.key === 'Z' || e.key === 'я' || e.key === 'Я')) { if (ST.editing) return; e.preventDefault(); cmd(e.shiftKey ? 'redo' : 'undo'); }
      }
      D.addEventListener('keydown', onKey);
      fr.addEventListener('load', function () { ST = {}; render(); });
      addEventListener('resize', layout);
      if (window.visualViewport) visualViewport.addEventListener('resize', layout);
      render(); setW(W);
      setTimeout(layout, 50);
    }
    function download() {
      var S = load();
      if (!S.ops.length) { alert('Правок пока нет.'); return; }
      var lang = /\/en\//.test(location.pathname) ? 'en' : (document.documentElement.lang || 'ru');
      var edits = S.ops.map(function (o, i) {
        var n = i + 1;
        if (o.t === 'text') return { n: n, kind: 'text', bp: 'all', what: 'текст', sel: o.sel, src_sel: o.src, apply: o.src && o.ok ? 'html' : 'manual', before: o.before, after: o.after, before_text: o.before_text, after_text: textOf(o.after) };
        if (o.t === 'move') return { n: n, kind: 'move', bp: 'all', what: 'порядок блоков', parent_sel: o.parent, from: o.from, to: o.to, src_parent: o.src_parent, src_from: o.src_from, src_to: o.src_to, apply: o.src_parent ? 'html' : 'manual', item: { tag: o.tag, text: o.text } };
        return { n: n, kind: 'style', bp: o.bp, media: MQ[o.bp], what: o.prop, sel: o.sel, before: o.before, after: o.after, apply: 'css', img: !!o.img, flex: !!o.flex, item: { tag: o.tag, text: o.text } };
      });
      var now = new Date(), pad = function (x) { return ('0' + x).slice(-2); };
      var stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + '_' + pad(now.getHours()) + pad(now.getMinutes());
      var out = {
        format: 'shikut-edits/1', page: location.pathname, lang: lang, created: now.toISOString(),
        source_hash: S.hash, stale: !!S.stale, breakpoints: MQ,
        how_to_apply: 'python3 "Spatial Experience/Система/рабочие/editor/apply_edits.py" <этот файл>',
        edits: edits, css: cssFrom(styleMap(S.ops))
      };
      var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'pravki_' + (location.pathname.split('/').filter(Boolean).slice(-1)[0] || 'page') + '_' + lang + '_' + stamp + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  }

  /* =========================== ХОЛСТ (страница в iframe) =========================== */
  function canvas() {
    var D = document, W = window, P = W.parent;
    var S = load(), MODE = 'view';
    try { MODE = P.__EDS.mode(); } catch (e) {}
    var staticDoc = null, srcHash = null, ready = false, MSG = '';
    var sel = null, editing = null, editStart = '', editStatic = null, savedRange = null;
    var drag = null, justDragged = 0, box, handle, line, hover, cssEl;
    function bp() { return W.innerWidth <= 899 ? 'mobile' : 'desktop'; }
    function isUI(n) { return n && n.nodeType === 1 && /^X-ED/.test(n.tagName); }
    function kids(p) { return [].filter.call(p.children, function (k) { return !isUI(k) && k.tagName !== 'SCRIPT' && k.tagName !== 'STYLE'; }); }
    function sKids(p) { return [].filter.call(p.children, function (k) { return k.tagName !== 'SCRIPT' && k.tagName !== 'STYLE'; }); }
    function qs(s, doc) { try { return (doc || D).querySelector(s); } catch (e) { return null; } }
    function path(el, doc) {
      var parts = [], cur = el;
      while (cur && cur.nodeType === 1) {
        if (cur === doc.body) { parts.unshift('body'); break; }
        if (cur === doc.documentElement) { parts.unshift('html'); break; }
        if (cur.id && /^[A-Za-z][\w-]*$/.test(cur.id) && doc.querySelectorAll('#' + cur.id).length === 1) { parts.unshift('#' + cur.id); break; }
        var k = 1, p = cur.previousElementSibling;
        while (p) { if (p.tagName === cur.tagName) k++; p = p.previousElementSibling; }
        parts.unshift(cur.tagName.toLowerCase() + ':nth-of-type(' + k + ')');
        cur = cur.parentElement;
      }
      return parts.join(' > ');
    }
    function sig(e) { return e.tagName + '|' + (e.getAttribute('src') || e.getAttribute('href') || '') + '|' + norm(e.textContent).slice(0, 160); }
    function matchChild(aParent, aChild, bParent) {
      var t = aChild.tagName;
      var aS = kids(aParent).filter(function (k) { return k.tagName === t; });
      var bS = sKids(bParent).filter(function (k) { return k.tagName === t; });
      if (aChild.id) { for (var i = 0; i < bS.length; i++) if (bS[i].id === aChild.id) return bS[i]; }
      var g = sig(aChild), eq = bS.filter(function (k) { return sig(k) === g; });
      if (aS.length === bS.length) return bS[aS.indexOf(aChild)];
      if (eq.length === 1) return eq[0];
      return null;
    }
    function toStatic(r) {
      if (!staticDoc || !r) return null;
      var chain = [], cur = r;
      while (cur && cur !== D.documentElement && cur !== D.body) {
        if (cur.id && staticDoc.getElementById(cur.id) && staticDoc.getElementById(cur.id).tagName === cur.tagName) break;
        chain.unshift(cur); cur = cur.parentElement;
      }
      if (!cur) return null;
      var s = cur === D.documentElement ? staticDoc.documentElement : cur === D.body ? staticDoc.body : staticDoc.getElementById(cur.id), rp = cur;
      for (var i = 0; i < chain.length && s; i++) { s = matchChild(rp, chain[i], s); rp = chain[i]; }
      return s && s.tagName === r.tagName ? s : null;
    }
    function shape(e) { return [].map.call(e.querySelectorAll('*'), function (x) { return x.tagName; }).join(',') + '|' + norm(e.textContent); }
    function label(e) {
      if (!e) return '';
      var t = e.tagName.toLowerCase(), c = (typeof e.className === 'string' && e.className.trim()) ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
      var tx = norm(e.textContent).slice(0, 40);
      var nm = { img: 'картинка', picture: 'картинка', p: 'абзац', h1: 'заголовок', h2: 'заголовок', h3: 'заголовок', h4: 'заголовок', section: 'раздел', figure: 'фото', li: 'пункт', a: 'ссылка', button: 'кнопка', svg: 'рисунок' }[t] || 'блок';
      return '<b>' + nm + '</b> ' + t + (e.id ? '#' + e.id : '') + c + (tx ? ' «' + tx.replace(/</g, '&lt;') + (norm(e.textContent).length > 40 ? '…' : '') + '»' : '');
    }
    function preview(e) { return norm(e.textContent).slice(0, 80); }

    /* ---------- применение правок ---------- */
    function regenCSS() { cssEl.textContent = cssFrom(styleMap(S.ops)); }
    function doMove(p, from, to, isStatic) {
      var k = isStatic ? sKids(p) : kids(p), el = k[from]; if (!el) return false;
      var rest = k.filter(function (x) { return x !== el; });
      if (to < rest.length) p.insertBefore(el, rest[to]); else p.insertBefore(el, rest[rest.length - 1].nextSibling);
      return true;
    }
    function relinkStyles(fn) {
      var L = S.ops.filter(function (o) { return o.t === 'style'; }).map(function (o) { return { o: o, el: qs(o.sel) }; });
      var r = fn();
      L.forEach(function (x) { if (x.el && x.el.isConnected) x.o.sel = path(x.el, D); });
      return r;
    }
    function apply(o, dir) {
      if (o.t === 'text') {
        var el = qs(o.sel); if (!el) return false;
        el.innerHTML = dir > 0 ? o.after : o.rbefore;
        if (o.src && staticDoc) { var s = qs(o.src, staticDoc); if (s) s.innerHTML = dir > 0 ? o.after : o.before; }
        return true;
      }
      if (o.t === 'move') {
        var p = qs(o.parent); if (!p) return false;
        var ok = relinkStyles(function () { return dir > 0 ? doMove(p, o.from, o.to) : doMove(p, o.to, o.from); });
        if (o.src_parent && staticDoc) { var sp = qs(o.src_parent, staticDoc); if (sp) { if (dir > 0) doMove(sp, o.src_from, o.src_to, true); else doMove(sp, o.src_to, o.src_from, true); } }
        return ok;
      }
      regenCSS(); return true;
    }
    function push(o) { o.ts = Date.now(); S.ops.push(o); S.redo = []; S.hash = srcHash; S.stale = false; save(S); regenCSS(); state(); }
    function undo() {
      finishText(); var o = S.ops.pop(); if (!o) return;
      apply(o, -1); regenCSS(); S.redo.push(o); save(S); place(); state();
    }
    function redo() {
      finishText(); var o = S.redo.pop(); if (!o) return;
      apply(o, 1); regenCSS(); S.ops.push(o); save(S); place(); state();
    }

    /* ---------- состояние для панели ---------- */
    function curWidthPct() {
      if (!sel) return null;
      var w = sel.getBoundingClientRect().width, w100 = fullWidth(sel);
      return w100 ? Math.round(w / w100 * 100) : null;
    }
    function fullWidth(el) {
      var old = el.style.getPropertyValue('width'), pr = el.style.getPropertyPriority('width'), oldMax = el.style.getPropertyValue('max-width');
      el.style.setProperty('width', '100%', 'important'); el.style.setProperty('max-width', 'none', 'important');
      var w = el.getBoundingClientRect().width;
      el.style.removeProperty('width'); el.style.removeProperty('max-width');
      if (old) el.style.setProperty('width', old, pr); if (oldMax) el.style.setProperty('max-width', oldMax);
      return w;
    }
    function state() {
      var s = { ready: ready, mode: MODE, bp: bp(), hasSel: !!sel, editing: !!editing, canUndo: S.ops.length > 0 && !S.stale, canRedo: S.redo.length > 0 && !S.stale, count: S.ops.length,
        label: editing ? label(editing) + ' — пишешь' : sel ? label(sel) : '', width: MODE === 'move' ? curWidthPct() : null, msg: MSG };
      try { P.__EDS.state(s); } catch (e) {}
    }
    function say(m, ms) { MSG = m; state(); if (ms) setTimeout(function () { if (MSG === m) { MSG = ''; state(); } }, ms); }

    /* ---------- выделение и рамка ---------- */
    function mk(tag, css) { var e = D.createElement(tag); e.style.cssText = css; D.body.appendChild(e); return e; }
    function select(el) {
      if (sel) sel.removeAttribute('data-ed-sel');
      sel = el || null;
      if (sel) sel.setAttribute('data-ed-sel', '');
      place(); state();
    }
    function place() {
      if (sel && !sel.isConnected) sel = null;
      if (!sel || MODE === 'view' || MODE === 'text') { box.style.display = 'none'; handle.style.display = 'none'; return; }
      var r = sel.getBoundingClientRect();
      box.style.display = 'block';
      box.style.left = r.left - 2 + 'px'; box.style.top = r.top - 2 + 'px'; box.style.width = r.width + 4 + 'px'; box.style.height = r.height + 4 + 'px';
      handle.style.display = MODE === 'move' ? 'block' : 'none';
      handle.style.left = r.right - 14 + 'px'; handle.style.top = Math.min(r.bottom, innerHeight - 4) - 14 + 'px';
    }
    (function loop() { if (sel) place(); requestAnimationFrame(loop); })();

    /* ---------- текст ---------- */
    var INLINE = /^inline$/;
    var BAD = 'img,svg,video,canvas,iframe,input,select,textarea,script,picture,audio,object';
    function textTarget(t) {
      var el = t.nodeType === 1 ? t : t.parentElement;
      while (el && el !== D.body && el.parentElement && el.parentElement !== D.body && INLINE.test(getComputedStyle(el).display)) el = el.parentElement;
      if (!el || el === D.body || el === D.documentElement || isUI(el)) return null;
      if (el.closest('svg')) return null;
      if (!norm(el.textContent)) return null;
      if (el.querySelector(BAD)) {
        // внутри есть картинка — берём ближайший текстовый кусок поменьше
        var t2 = t.nodeType === 1 ? t : t.parentElement;
        if (t2 && t2 !== el && !t2.querySelector(BAD) && norm(t2.textContent)) return t2;
        return 'bad';
      }
      return el;
    }
    function startText(el, x, y) {
      if (editing === el) return;
      finishText();
      editing = el; editStart = el.innerHTML; editStatic = toStatic(el);
      var ok = editStatic && shape(editStatic) === shape(el);
      el.setAttribute('contenteditable', 'true'); el.setAttribute('data-ed-editing', ''); el.spellcheck = false;
      el.focus({ preventScroll: true });
      try {
        var r = D.caretRangeFromPoint ? D.caretRangeFromPoint(x, y) : null;
        if (!r && D.caretPositionFromPoint) { var cp = D.caretPositionFromPoint(x, y); if (cp) { r = D.createRange(); r.setStart(cp.offsetNode, cp.offset); } }
        if (r && el.contains(r.startContainer)) { var s = W.getSelection(); s.removeAllRanges(); s.addRange(r); }
      } catch (e) {}
      MSG = ok ? '' : '⚠ Этот текст собирает скрипт страницы — правку сохраню, но в файл её внесу вручную.';
      state();
    }
    function cleanHTML(el) {
      [].forEach.call(el.querySelectorAll('[contenteditable],[data-ed-editing],[data-ed-sel]'), function (x) { x.removeAttribute('contenteditable'); x.removeAttribute('data-ed-editing'); x.removeAttribute('data-ed-sel'); });
      return el.innerHTML.replace(/<br>$/, '');
    }
    function finishText() {
      if (!editing) return;
      var el = editing; editing = null;
      el.removeAttribute('contenteditable'); el.removeAttribute('data-ed-editing'); el.removeAttribute('spellcheck');
      var after = cleanHTML(el);
      if (after !== el.innerHTML) el.innerHTML = after;
      try { W.getSelection().removeAllRanges(); } catch (e) {}
      if (after !== editStart) {
        var s = editStatic, ok = !!(s && shape(s) === shapeOfHTML(editStart));
        push({ t: 'text', bp: 'all', sel: path(el, D), src: s ? path(s, staticDoc) : null, ok: ok, before: s ? s.innerHTML : editStart, before_text: textOf(editStart), after: after, rbefore: editStart, tag: el.tagName.toLowerCase(), text: preview(el) });
        if (s) s.innerHTML = after;
      }
      MSG = ''; state();
    }
    function shapeOfHTML(h) { var d = D.createElement('div'); d.innerHTML = h; return shape(d); }
    D.addEventListener('selectionchange', function () {
      if (!editing) return; var s = W.getSelection();
      if (s.rangeCount && editing.contains(s.getRangeAt(0).commonAncestorContainer)) savedRange = s.getRangeAt(0).cloneRange();
    });
    function fmt(c) {
      if (!editing) return;
      editing.focus({ preventScroll: true });
      if (savedRange) { var s = W.getSelection(); s.removeAllRanges(); s.addRange(savedRange); }
      try { D.execCommand('styleWithCSS', false, false); } catch (e) {}
      D.execCommand(c, false, null);
    }

    /* ---------- сдвиг и размер ---------- */
    function curTranslate(el) {
      var t = getComputedStyle(el).translate;
      if (!t || t === 'none') return [0, 0];
      var m = t.split(/\s+/).map(parseFloat); return [m[0] || 0, m[1] || 0];
    }
    function styleOp(prop, after, before, coalesce) {
      var b = bp(), sl = path(sel, D), last = S.ops[S.ops.length - 1];
      if (coalesce && last && last.t === 'style' && last.sel === sl && last.bp === b && last.prop === prop && Date.now() - last.ts < 1500) {
        last.after = after; last.ts = Date.now(); save(S); regenCSS(); state(); return;
      }
      var pf = sel.parentElement && /flex/.test(getComputedStyle(sel.parentElement).display);
      push({ t: 'style', bp: b, sel: sl, prop: prop, before: before, after: after, img: sel.tagName === 'IMG', flex: !!pf, tag: sel.tagName.toLowerCase(), text: preview(sel) });
    }
    function px(v) { return Math.round(v) + 'px'; }
    function nudge(d) {
      if (!sel) return; var t = curTranslate(sel), was = t[0] || t[1] ? px(t[0]) + ' ' + px(t[1]) : null;
      styleOp('translate', px(t[0] + d[0]) + ' ' + px(t[1] + d[1]), was, true); place();
    }
    var sizeStart = null;
    function size(pct, end) {
      if (!sel) return;
      if (!sizeStart) sizeStart = { el: sel, before: currentWidthValue(sel) };
      sel.style.setProperty('width', pct + '%', 'important'); sel.style.setProperty('max-width', 'none', 'important');
      if (sel.tagName === 'IMG') sel.style.setProperty('height', 'auto', 'important');
      place();
      if (end) {
        sel.style.removeProperty('width'); sel.style.removeProperty('max-width'); sel.style.removeProperty('height');
        styleOp('width', pct + '%', sizeStart.before, false); sizeStart = null; place();
      }
    }
    function currentWidthValue(el) {
      var m = styleMap(S.ops)[path(el, D)]; return m && m[bp()].width || null;
    }
    function clearStyle() {
      if (!sel) return; var m = styleMap(S.ops)[path(sel, D)], b = bp();
      if (!m || (!m[b].translate && !m[b].width)) { say('У этого блока на этом экране нет сдвига/размера из редактора.', 2500); return; }
      if (m[b].translate) styleOp('translate', null, m[b].translate, false);
      if (m[b].width) styleOp('width', null, m[b].width, false);
      place();
    }

    /* ---------- порядок ---------- */
    function blockOf(t) {
      var el = t.nodeType === 1 ? t : t.parentElement;
      while (el && el.parentElement && el.parentElement !== D.body && kids(el.parentElement).length < 2) el = el.parentElement;
      return el && el !== D.body && el !== D.documentElement && !isUI(el) ? el : null;
    }
    function moveTo(el, to) {
      var p = el.parentElement, k = kids(p), from = k.indexOf(el);
      if (from < 0 || to < 0 || to >= k.length || to === from) return;
      // соответствие исходнику считаем ДО перестановки
      var sp = toStatic(p), map = k.map(function (x) { if (!sp) return null; var c = toStatic(x); return c && c.parentElement === sp ? c : null; });
      var se = map[from], order = k.filter(function (x) { return x !== el; }); order.splice(to, 0, el);
      var o = { t: 'move', bp: 'all', parent: path(p, D), from: from, to: to, src_parent: null, src_from: null, src_to: null, tag: el.tagName.toLowerCase(), text: preview(el) };
      relinkStyles(function () { doMove(p, from, to); });
      if (se) {
        var sk = sKids(sp), sFrom = sk.indexOf(se), rest = sk.filter(function (x) { return x !== se; }), sTo = null, i, c;
        for (i = to + 1; i < order.length && sTo === null; i++) { c = map[k.indexOf(order[i])]; if (c) sTo = rest.indexOf(c); }
        for (i = to - 1; i >= 0 && sTo === null; i--) { c = map[k.indexOf(order[i])]; if (c) sTo = rest.indexOf(c) + 1; }
        if (sTo === null) sTo = rest.length;
        if (sFrom >= 0 && sTo >= 0) { o.src_parent = path(sp, staticDoc); o.src_from = sFrom; o.src_to = sTo; doMove(sp, sFrom, sTo, true); }
      }
      if (!o.src_parent) say('⚠ Этот блок собирает скрипт — порядок сохраню, в файл внесу вручную.', 4000);
      push(o); place();
    }
    function swap(d) { if (sel) { var k = kids(sel.parentElement); moveTo(sel, k.indexOf(sel) + d); } }
    function sibUnder(x, y) {
      var e = D.elementFromPoint(x, y), p = sel.parentElement;
      while (e && e.parentElement !== p) e = e.parentElement;
      return e && e !== sel && !isUI(e) ? e : null;
    }

    /* ---------- события ---------- */
    function inUI(t) { return t && t.closest && t.closest('x-ed-box,x-ed-h,x-ed-line,x-ed-hover'); }
    var STOP = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'contextmenu', 'auxclick', 'submit', 'change', 'input'];
    STOP.forEach(function (type) {
      W.addEventListener(type, function (e) {
        if (MODE === 'view') return;
        if (type === 'input' && editing && editing.contains(e.target)) { e.stopPropagation(); return; }
        if (type === 'pointerdown') onDown(e);
        e.stopPropagation();
        if (type === 'contextmenu' && MODE !== 'text') e.preventDefault();
        if (type === 'submit') e.preventDefault();
      }, true);
    });
    W.addEventListener('click', function (e) {
      if (MODE === 'view') return;
      e.stopPropagation();
      if (editing && editing.contains(e.target)) { if (e.target.closest('a')) e.preventDefault(); return; }
      e.preventDefault();
      if (Date.now() - justDragged < 350) return;
      if (inUI(e.target)) return;
      if (MODE === 'text') {
        var t = textTarget(e.target);
        if (t === 'bad') { finishText(); say('Тут внутри картинка — нажми точнее на сам текст.', 2500); return; }
        if (!t) { finishText(); return; }
        startText(t, e.clientX, e.clientY);
      } else if (MODE === 'move') {
        var el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
        if (el === D.body || el === D.documentElement) { select(null); return; }
        select(el);
      } else if (MODE === 'order') {
        select(blockOf(e.target));
      }
    }, true);
    function onDown(e) {
      if (MODE !== 'move' && MODE !== 'order') return;
      if (!sel) return;
      var onHandle = e.target === handle;
      if (!onHandle && !sel.contains(e.target)) return;
      e.preventDefault();
      var r = sel.getBoundingClientRect();
      drag = { kind: onHandle ? 'size' : MODE === 'move' ? 'xy' : 'order', x: e.clientX, y: e.clientY, moved: false, t0: curTranslate(sel), w0: r.width, w100: onHandle ? fullWidth(sel) : 0, under: null, after: false,
        before: onHandle ? currentWidthValue(sel) : null };
    }
    W.addEventListener('pointermove', function (e) {
      if (MODE !== 'view' && !drag && hover && e.pointerType === 'mouse') showHover(e);
      if (!drag) return;
      e.stopPropagation(); e.preventDefault();
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      drag.moved = true;
      if (drag.kind === 'xy') {
        sel.style.setProperty('translate', px(drag.t0[0] + dx) + ' ' + px(drag.t0[1] + dy), 'important');
      } else if (drag.kind === 'size') {
        var w = Math.max(16, drag.w0 + dx);
        sel.style.setProperty('width', w + 'px', 'important'); sel.style.setProperty('max-width', 'none', 'important');
        if (sel.tagName === 'IMG') sel.style.setProperty('height', 'auto', 'important');
      } else {
        sel.style.opacity = '.55';
        if (e.clientY < 50) W.scrollBy(0, -14); else if (e.clientY > innerHeight - 50) W.scrollBy(0, 14);
        var u = sibUnder(e.clientX, e.clientY);
        drag.under = u;
        if (u) {
          var ur = u.getBoundingClientRect(), sr = sel.getBoundingClientRect();
          var side = Math.min(ur.bottom, sr.bottom) - Math.max(ur.top, sr.top) > Math.min(ur.height, sr.height) / 2;
          drag.after = side ? e.clientX > ur.left + ur.width / 2 : e.clientY > ur.top + ur.height / 2;
          line.style.display = 'block';
          if (side) { line.style.left = (drag.after ? ur.right : ur.left) - 2 + 'px'; line.style.top = ur.top + 'px'; line.style.width = '4px'; line.style.height = ur.height + 'px'; }
          else { line.style.left = ur.left + 'px'; line.style.top = (drag.after ? ur.bottom : ur.top) - 2 + 'px'; line.style.width = ur.width + 'px'; line.style.height = '4px'; }
        } else line.style.display = 'none';
      }
      place();
    }, true);
    function endDrag(e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (e) e.stopPropagation();
      if (!d.moved) return;
      justDragged = Date.now();
      if (d.kind === 'xy') {
        var t = curTranslate(sel); sel.style.removeProperty('translate');
        styleOp('translate', px(t[0]) + ' ' + px(t[1]), d.t0[0] || d.t0[1] ? px(d.t0[0]) + ' ' + px(d.t0[1]) : null, false);
      } else if (d.kind === 'size') {
        var w = sel.getBoundingClientRect().width;
        sel.style.removeProperty('width'); sel.style.removeProperty('max-width'); sel.style.removeProperty('height');
        var pct = d.w100 ? Math.round(w / d.w100 * 1000) / 10 + '%' : Math.round(w) + 'px';
        styleOp('width', pct, d.before, false);
      } else {
        sel.style.opacity = ''; line.style.display = 'none';
        if (d.under) {
          var k = kids(sel.parentElement), rest = k.filter(function (x) { return x !== sel; });
          moveTo(sel, rest.indexOf(d.under) + (d.after ? 1 : 0));
        }
      }
      place(); state();
    }
    W.addEventListener('pointerup', endDrag, true);
    W.addEventListener('pointercancel', function (e) {
      if (!drag) return; sel.style.removeProperty('translate'); sel.style.removeProperty('width'); sel.style.removeProperty('max-width'); sel.style.removeProperty('height'); sel.style.opacity = ''; line.style.display = 'none'; drag = null; place();
    }, true);
    W.addEventListener('touchmove', function (e) { if (drag) { e.preventDefault(); e.stopPropagation(); } }, { capture: true, passive: false });
    function showHover(e) {
      var t = e.target; if (inUI(t) || MODE === 'view') { hover.style.display = 'none'; return; }
      var el = MODE === 'text' ? textTarget(t) : MODE === 'order' ? blockOf(t) : (t.nodeType === 1 ? t : null);
      if (!el || el === 'bad' || el === editing || el === sel) { hover.style.display = 'none'; return; }
      var r = el.getBoundingClientRect();
      hover.style.display = 'block'; hover.style.left = r.left + 'px'; hover.style.top = r.top + 'px'; hover.style.width = r.width + 'px'; hover.style.height = r.height + 'px';
    }
    W.addEventListener('keydown', function (e) {
      if (MODE === 'view') return;
      var m = e.metaKey || e.ctrlKey;
      if (editing) {
        e.stopPropagation();
        if (e.key === 'Escape') { e.preventDefault(); finishText(); }
        return; // ⌘B / ⌘I / ⌘Z внутри текста — родные
      }
      e.stopPropagation();
      if (m && /^[zZяЯ]$/.test(e.key)) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (e.key === 'Escape') { select(null); return; }
      if (MODE === 'move' && sel && /^Arrow/.test(e.key)) {
        e.preventDefault(); var s = e.shiftKey ? 10 : 1;
        nudge([e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0, e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0]);
      }
    }, true);
    W.addEventListener('pagehide', finishText);
    D.addEventListener('visibilitychange', function () { if (D.hidden) finishText(); });

    /* ---------- API для студии ---------- */
    W.__ED = {
      _dbg: { toStatic: function (e) { return toStatic(e); }, shape: shape },
      cmd: function (c, a) {
        if (!ready && c !== 'mode') return;
        switch (c) {
          case 'mode': finishText(); MODE = a; D.documentElement.setAttribute('data-ed-mode', a); if (a === 'view' || a === 'text') select(null); hover && (hover.style.display = 'none'); state(); break;
          case 'flush': finishText(); break;
          case 'undo': if (!S.stale) undo(); break;
          case 'redo': if (!S.stale) redo(); break;
          case 'reset': S = { hash: srcHash, ops: [], redo: [] }; save(S); location.reload(); break;
          case 'bold': fmt('bold'); break;
          case 'italic': fmt('italic'); break;
          case 'finish': finishText(); break;
          case 'nudge': nudge(a); break;
          case 'size': size(a, false); break;
          case 'sizeend': size(a, true); break;
          case 'parent': if (sel && sel.parentElement && sel.parentElement !== D.body) select(MODE === 'order' ? blockOf(sel.parentElement) || sel.parentElement : sel.parentElement); break;
          case 'clearstyle': clearStyle(); break;
          case 'swap': swap(a); break;
        }
      }
    };

    /* ---------- старт ---------- */
    function start() {
      var st = D.createElement('style');
      st.textContent = 'x-ed-box,x-ed-h,x-ed-line,x-ed-hover{position:fixed;z-index:2147483646;display:none;box-sizing:border-box}' +
        'x-ed-box{border:2px solid #2f80ff;pointer-events:none;border-radius:3px;box-shadow:0 0 0 1px rgba(255,255,255,.6)}' +
        'x-ed-hover{border:1px dashed #2f80ff;pointer-events:none}' +
        'x-ed-h{width:28px;height:28px;border-radius:50%;background:#2f80ff;border:3px solid #fff;cursor:nwse-resize;touch-action:none;z-index:2147483647}' +
        'x-ed-line{background:#ff2f6d;pointer-events:none;border-radius:2px}' +
        '[data-ed-editing]{outline:2px dashed #2f80ff!important;outline-offset:3px;cursor:text!important;-webkit-user-select:text!important;user-select:text!important}' +
        'html[data-ed-mode=move] [data-ed-sel],html[data-ed-mode=move] [data-ed-sel] *,html[data-ed-mode=order] [data-ed-sel],html[data-ed-mode=order] [data-ed-sel] *{touch-action:none!important;-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}' +
        'html[data-ed-mode=move] [data-ed-sel]{cursor:move}' +
        'html[data-ed-mode=text] body *{-webkit-user-select:text;user-select:text}';
      D.head.appendChild(st);
      D.documentElement.setAttribute('data-ed-mode', MODE);
      box = mk('x-ed-box', ''); handle = mk('x-ed-h', ''); line = mk('x-ed-line', ''); hover = mk('x-ed-hover', '');
      cssEl = D.createElement('style'); cssEl.id = 'ed-live-css'; D.body.appendChild(cssEl);
      fetch(location.pathname, { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (txt) {
        srcHash = fnv(txt);
        staticDoc = new DOMParser().parseFromString(txt, 'text/html');
        if (S.ops.length && S.hash && S.hash !== srcHash) {
          S.stale = true; save(S);
          MSG = '⚠ Страница обновилась после этих правок (их уже внёс бот?). Старые правки не показываю: нажми «Готово», чтобы скачать их ещё раз, или «Сброс».';
        } else {
          S.hash = srcHash; S.stale = false;
          var bad = 0;
          S.ops.forEach(function (o) { if (o.t !== 'style' && !apply(o, 1)) bad++; });
          regenCSS();
          if (bad) MSG = '⚠ ' + bad + ' правк(и) не нашли своё место на странице — они остаются в файле правок.';
          save(S);
        }
        ready = true; state();
      }).catch(function (e) { MSG = '⚠ Не смогла прочитать исходник страницы: ' + e.message; ready = true; state(); });
      addEventListener('scroll', function () { place(); }, { passive: true });
      addEventListener('resize', function () { place(); state(); });
    }
    function go() { setTimeout(start, 250); }
    if (D.readyState === 'complete') go(); else W.addEventListener('load', go);
  }
})();
