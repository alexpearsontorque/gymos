/* GYM OS — utilitaires et composants d'interface de base
   Aucune dépendance externe. Compatible Safari 16 (iPadOS 16). */
window.G = window.G || {};
(function (G) {
  'use strict';
  const U = G.U = {};

  /* ---------- Identifiants, dates ---------- */
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  U.pad = n => String(n).padStart(2, '0');
  U.dayKey = d => { const x = d == null ? new Date() : new Date(d); return x.getFullYear() + '-' + U.pad(x.getMonth() + 1) + '-' + U.pad(x.getDate()); };
  U.parseDay = k => { const p = String(k).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  U.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  U.shiftDay = (k, n) => U.dayKey(U.addDays(U.parseDay(k), n));
  U.startOfDay = d => { const x = new Date(d == null ? Date.now() : d); x.setHours(0, 0, 0, 0); return x; };
  U.startOfWeek = d => { const x = U.startOfDay(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }; // lundi
  U.startOfMonth = d => { const x = U.startOfDay(d); x.setDate(1); return x; };
  U.startOfYear = d => { const x = U.startOfDay(d); x.setMonth(0, 1); return x; };
  U.daysBetween = (a, b) => Math.round((U.startOfDay(b) - U.startOfDay(a)) / 864e5);

  /* ---------- Nombres ---------- */
  U.isNum = n => typeof n === 'number' && isFinite(n);
  U.clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  U.fix = (n, d) => { const p = Math.pow(10, d); return Math.round(n * p) / p; };
  U.num = (n, d) => {
    if (!U.isNum(n)) return '—';
    if (d == null) d = Math.abs(n - Math.round(n)) < 0.05 ? 0 : 1;
    return n.toLocaleString('fr-CA', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  U.int = n => U.isNum(n) ? Math.round(n).toLocaleString('fr-CA') : '—';
  U.signed = (n, d) => !U.isNum(n) ? '—' : (n > 0.049 ? '+' : n < -0.049 ? '−' : '±') + U.num(Math.abs(n), d);
  U.sum = a => a.reduce((s, v) => s + (U.isNum(v) ? v : 0), 0);
  U.avg = a => { const v = a.filter(U.isNum); return v.length ? U.sum(v) / v.length : null; };

  /* ---------- Formats ---------- */
  U.fmtClock = sec => {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? h + ':' + U.pad(m) + ':' + U.pad(s) : U.pad(m) + ':' + U.pad(s);
  };
  U.fmtHM = min => {
    if (!U.isNum(min)) return '—';
    min = Math.round(min); const h = Math.floor(min / 60), m = min % 60;
    return h ? h + ' h ' + U.pad(m) : m + ' min';
  };
  U.dateLong = d => new Date(d).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
  U.dateShort = d => new Date(d).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' });
  U.dateFull = d => new Date(d).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  U.timeHM = d => { const x = new Date(d); return U.pad(x.getHours()) + ':' + U.pad(x.getMinutes()); };
  U.relDay = ts => {
    const n = U.daysBetween(ts, Date.now());
    return n <= 0 ? "Aujourd'hui" : n === 1 ? 'Hier' : n < 7 ? 'Il y a ' + n + ' jours' : U.dateShort(ts);
  };
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

  /* ---------- Icônes (traits minimalistes) ---------- */
  const P = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    prev: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M7 5l12 7-12 7z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    chart: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
    scale: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 10a5 5 0 0 1 8 0M12 10l1.5-2"/>',
    food: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M18 21V3c-2.2 1-3.5 3.3-3.5 6.5V14H18"/>',
    pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5M3.5 3.5v5h5M12 7.5V12l3 2"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    smith: '<path d="M4 3v18M20 3v18M2 21h4M18 21h4M4 10h16"/><rect x="6.5" y="7" width="2.2" height="6" rx=".6"/><rect x="15.3" y="7" width="2.2" height="6" rx=".6"/>',
    tread: '<path d="M3 18h14.5l3.5-4M17 18l-4-11h3"/><circle cx="5.5" cy="20.5" r=".6"/><circle cx="15" cy="20.5" r=".6"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.5-4.6L3 9M3 4v5h5M4 13a8 8 0 0 0 14.5 4.6L21 15M21 20v-5h-5"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M4 20h16"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5v1A3.5 3.5 0 0 0 8 10.5M16 6h3.5v1a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8 21h8M9.5 17h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    steps: '<path d="M8.5 3c1.8 0 2.8 1.9 2.8 4.6S10.3 12.5 8.5 12.5 5.7 10.3 5.7 7.6 6.7 3 8.5 3zM6.2 15.5h4.5v1.8a2.25 2.25 0 0 1-4.5 0zM15.5 7c1.8 0 2.8 1.9 2.8 4.6s-1 4.9-2.8 4.9-2.8-2.2-2.8-4.9S13.7 7 15.5 7zM13.2 19.5h4.5"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    note: '<path d="M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h5"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v3M8 18h.01M12 18h.01"/>',
    flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6.2C5.5 10 10 8 10 3c3 2 4 4.5 4 7 1-1 1.5-2 1.5-3 2 2 3 4.5 3 7.8C18.5 18.4 16 21 12 21z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
  };
  U.icon = (n, s) => '<svg class="ic" width="' + (s || 24) + '" height="' + (s || 24) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>';

  /* ---------- Son (Web Audio, débloqué au premier toucher) ---------- */
  let actx = null;
  U.unlockAudio = () => {
    try {
      if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
      if (actx && actx.state === 'suspended') actx.resume();
    } catch (e) { /* ignoré */ }
  };
  U.beep = (n, force) => {
    if (!force && G.S && G.S.cfg.settings.sound === false) return;
    n = n || 3;
    try {
      U.unlockAudio();
      if (actx) {
        let t = actx.currentTime + 0.02;
        for (let i = 0; i < n; i++) {
          const o = actx.createOscillator(), g = actx.createGain();
          o.type = 'sine'; o.frequency.value = i === n - 1 ? 1320 : 880;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.6, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + (i === n - 1 ? 0.5 : 0.22));
          o.connect(g); g.connect(actx.destination);
          o.start(t); o.stop(t + 0.55);
          t += 0.32;
        }
      }
    } catch (e) { /* ignoré */ }
    try { if (navigator.vibrate) navigator.vibrate([220, 120, 220]); } catch (e) { /* ignoré */ }
  };

  /* ---------- Toast ---------- */
  let tt = null;
  U.toast = msg => {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600);
  };

  /* ---------- Feuilles modales (pile) ---------- */
  const stack = [];
  function renderTop() {
    const w = document.getElementById('sheet');
    const ctx = stack[stack.length - 1];
    if (!ctx) { w.hidden = true; w.innerHTML = ''; return; }
    w.hidden = false;
    w.innerHTML = '<div class="sheet-bg" data-act="sheet-close"></div><div class="sheet ' + (ctx.cls || '') + '">' + ctx.render() + '</div>';
    if (ctx.mount) ctx.mount(w.querySelector('.sheet'));
  }
  U.openSheet = ctx => { ctx.data = ctx.data || {}; stack.push(ctx); renderTop(); return ctx; };
  U.refreshSheet = () => renderTop();
  U.topSheet = () => stack[stack.length - 1];
  U.closeSheet = val => { const ctx = stack.pop(); renderTop(); if (ctx && ctx.onClose) ctx.onClose(val); };
  U.closeAllSheets = () => { while (stack.length) U.closeSheet(); };
  U.sheetHead = (title, sub) => '<div class="sh-head"><div><h2>' + title + '</h2>' + (sub ? '<div class="muted">' + sub + '</div>' : '') + '</div><button class="btn icon ghost" data-act="sheet-close" aria-label="Fermer">' + U.icon('close') + '</button></div>';

  U.confirm = (title, text, okLabel, danger) => new Promise(res => {
    let ok = false;
    U.openSheet({
      cls: 'narrow',
      render: () => '<h2>' + U.esc(title) + '</h2>' + (text ? '<p class="muted">' + U.esc(text) + '</p>' : '') +
        '<div class="row mt"><button class="btn grow" data-act="sheet-close">Annuler</button><button class="btn grow ' + (danger ? 'dan-fill' : 'pri') + '" data-act="ok">' + U.esc(okLabel || 'Confirmer') + '</button></div>',
      acts: { ok: () => { ok = true; U.closeSheet(); } },
      onClose: () => res(ok)
    });
  });

  /* Pavé numérique à l'écran : évite le clavier système.
     o = {title, value, unit, decimals, min, max, clearable, hint} → Promise<number | 'clear' | null> */
  U.numpad = o => new Promise(res => {
    let s = U.isNum(o.value) ? String(U.fix(o.value, o.decimals || 0)).replace('.', ',') : '';
    let fresh = true, result = null;
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', o.decimals ? ',' : '', '0', '⌫'];
    U.openSheet({
      cls: 'narrow numpad',
      render: () => '<div class="lbl center">' + U.esc(o.title || '') + '</div>' +
        '<div class="np-val big">' + (s || '0') + (o.unit ? '<span class="unit">' + U.esc(o.unit) + '</span>' : '') + '</div>' +
        (o.hint ? '<div class="muted center small">' + o.hint + '</div>' : '') +
        '<div class="np-grid">' + keys.map(k => k ? '<button class="btn np" data-act="k" data-k="' + k + '">' + k + '</button>' : '<span></span>').join('') + '</div>' +
        '<div class="row">' + (o.clearable ? '<button class="btn grow dan" data-act="clr">Effacer</button>' : '<button class="btn grow" data-act="sheet-close">Annuler</button>') +
        '<button class="btn pri grow" data-act="ok">' + U.icon('check') + 'OK</button></div>',
      acts: {
        k: el => {
          const k = el.dataset.k;
          if (fresh) { s = ''; fresh = false; }
          if (k === '⌫') s = s.slice(0, -1);
          else if (k === ',') { if (!s.includes(',')) s = (s || '0') + ','; }
          else {
            const dec = s.split(',')[1];
            if (dec != null && dec.length >= (o.decimals || 0)) return;
            if (s === '0') s = '';
            if (s.replace(',', '').length >= 7) return;
            s += k;
          }
          U.refreshSheet();
        },
        clr: () => { result = 'clear'; U.closeSheet(); },
        ok: () => {
          const v = parseFloat((s || '').replace(',', '.'));
          if (!isFinite(v)) { U.toast('Entrez une valeur'); return; }
          if ((o.min != null && v < o.min) || (o.max != null && v > o.max)) { U.toast('Valeur permise : ' + o.min + ' à ' + o.max); return; }
          result = v; U.closeSheet();
        }
      },
      onClose: () => res(result)
    });
  });

  /* Saisie de texte (clavier système) */
  U.prompt = (title, value, placeholder) => new Promise(res => {
    let result = null;
    U.openSheet({
      cls: 'narrow',
      data: { v: value || '' },
      render() { return '<h2>' + U.esc(title) + '</h2><input class="inp" data-bind="v" value="' + U.esc(this.data.v) + '" placeholder="' + U.esc(placeholder || '') + '" autocomplete="off">' +
        '<div class="row"><button class="btn grow" data-act="sheet-close">Annuler</button><button class="btn pri grow" data-act="ok">OK</button></div>'; },
      mount(el) { const i = el.querySelector('input'); setTimeout(() => { try { i.focus(); } catch (e) { /* */ } }, 60); },
      acts: { ok() { const v = (U.topSheet().data.v || '').trim(); if (!v) { U.toast('Champ vide'); return; } result = v; U.closeSheet(); } },
      onClose: () => res(result)
    });
  });

  /* ---------- Fichiers ---------- */
  const isTouchDevice = () => /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  U.saveFile = async (name, text, mime) => {
    const blob = new Blob([text], { type: mime });
    try {
      if (isTouchDevice() && window.File && navigator.canShare) {
        const f = new File([blob], name, { type: mime });
        if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; }
      }
    } catch (e) { if (e && e.name === 'AbortError') return false; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return true;
  };
  U.pickFile = accept => new Promise(res => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept || '*/*';
    i.onchange = () => {
      const f = i.files && i.files[0];
      if (!f) return res(null);
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => res(null);
      r.readAsText(f);
    };
    i.click();
  });
  U.toCSV = (head, rows) => {
    const q = v => { if (v == null) return ''; const s = String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return '\ufeff' + [head].concat(rows).map(r => r.map(q).join(',')).join('\n');
  };

  /* ---------- Visualisations (SVG léger) ---------- */
  U.ring = (pct, size, sw) => {
    const r = (size - sw) / 2, c = 2 * Math.PI * r, p = U.clamp(pct || 0, 0, 1), h = size / 2;
    return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + h + '" cy="' + h + '" r="' + r + '" stroke-width="' + sw + '" class="rb"/>' +
      '<circle cx="' + h + '" cy="' + h + '" r="' + r + '" stroke-width="' + sw + '" class="rf" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - p)).toFixed(1) + '" transform="rotate(-90 ' + h + ' ' + h + ')"/></svg>';
  };
  U.prog = (pct, cls) => '<div class="prog ' + (cls || '') + '"><i style="width:' + (U.clamp(pct || 0, 0, 1) * 100).toFixed(1) + '%"></i></div>';

  U.lineChart = o => {
    const W = Math.max(220, o.w | 0), H = Math.max(120, o.h | 0), pl = 50, pr = 14, pt = 16, pb = 28, iw = W - pl - pr, ih = H - pt - pb;
    const ys = [];
    o.series.forEach(s => s.pts.forEach(p => ys.push(p[1])));
    if (!ys.length) return '<div class="empty">Aucune donnée pour cette période</div>';
    (o.refs || []).forEach(r => { if (o.refsInRange !== false) ys.push(r.y); });
    let y0 = o.yMin != null ? o.yMin : Math.min.apply(null, ys), y1 = o.yMax != null ? o.yMax : Math.max.apply(null, ys);
    if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; }
    const py = (y1 - y0) * 0.1; if (o.yMin == null) y0 -= py; if (o.yMax == null) y1 += py;
    const x0 = o.xMin, x1 = o.xMax;
    const sx = x => pl + (x1 === x0 ? iw / 2 : (x - x0) / (x1 - x0) * iw), sy = y => pt + (1 - (y - y0) / (y1 - y0)) * ih;
    const dec = o.yDec != null ? o.yDec : (y1 - y0 < 8 ? 1 : 0);
    let s = '<svg class="chart-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">';
    for (let k = 0; k <= 4; k++) {
      const yv = y0 + (y1 - y0) * k / 4, yy = sy(yv).toFixed(1);
      s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '" class="gl"/><text x="' + (pl - 8) + '" y="' + (+yy + 4) + '" class="tl" text-anchor="end">' + U.num(yv, dec) + '</text>';
    }
    (o.xTicks || []).forEach(t => { s += '<text x="' + sx(t.x).toFixed(1) + '" y="' + (H - 8) + '" class="tl" text-anchor="middle">' + U.esc(t.l) + '</text>'; });
    (o.refs || []).forEach(r => {
      if (r.y < y0 || r.y > y1) return;
      const yy = sy(r.y).toFixed(1);
      s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '" class="ref"/><text x="' + (W - pr - 4) + '" y="' + (+yy - 6) + '" class="tl rl" text-anchor="end">' + U.esc(r.l) + '</text>';
    });
    o.series.forEach(se => {
      if (se.line !== false && se.pts.length > 1) s += '<path d="' + se.pts.map((p, i) => (i ? 'L' : 'M') + sx(p[0]).toFixed(1) + ' ' + sy(p[1]).toFixed(1)).join('') + '" class="ln ' + (se.cls || '') + '"/>';
      if (se.dots || se.pts.length === 1) se.pts.forEach(p => { s += '<circle cx="' + sx(p[0]).toFixed(1) + '" cy="' + sy(p[1]).toFixed(1) + '" r="' + (se.r || 3) + '" class="dt ' + (se.cls || '') + '"/>'; });
    });
    return s + '</svg>';
  };

  U.barChart = o => {
    const W = Math.max(220, o.w | 0), H = Math.max(120, o.h | 0), pl = 46, pr = 10, pt = 18, pb = 28, iw = W - pl - pr, ih = H - pt - pb;
    const n = o.bars.length;
    if (!n) return '<div class="empty">Aucune donnée</div>';
    const max = Math.max(o.ref || 0, Math.max.apply(null, o.bars.map(b => b.v || 0)), 1e-9) * 1.08;
    const bw = iw / n, every = Math.max(1, Math.ceil(n / 9));
    let s = '<svg class="chart-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">';
    for (let k = 0; k <= 3; k++) {
      const yv = max * k / 3, yy = (pt + ih - yv / max * ih).toFixed(1);
      s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '" class="gl"/><text x="' + (pl - 8) + '" y="' + (+yy + 4) + '" class="tl" text-anchor="end">' + U.num(yv, o.dec || 0) + '</text>';
    }
    o.bars.forEach((b, i) => {
      const h = Math.max(b.v > 0 ? 2 : 0, (b.v || 0) / max * ih), x = pl + i * bw + bw * 0.16;
      s += '<rect x="' + x.toFixed(1) + '" y="' + (pt + ih - h).toFixed(1) + '" width="' + (bw * 0.68).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" class="br' + (b.hi ? ' hi' : '') + (b.ok ? ' ok' : '') + '"/>';
      if (i % every === 0 || i === n - 1) s += '<text x="' + (x + bw * 0.34).toFixed(1) + '" y="' + (H - 8) + '" class="tl" text-anchor="middle">' + U.esc(b.l) + '</text>';
    });
    if (o.ref) { const yy = (pt + ih - o.ref / max * ih).toFixed(1); s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '" class="ref"/>'; }
    return s + '</svg>';
  };
})(window.G);
