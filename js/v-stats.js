/* GYM OS — Statistiques, progression, historique */
(function (G) {
  'use strict';
  const U = G.U, D = G.D, ui = G.ui;
  G.views = G.views || {};
  let period = 'week', exSel = null;

  function bounds(kind, back) {
    const n = new Date();
    if (kind === 'week') { const s = U.addDays(U.startOfWeek(n), -7 * back); return [s, U.addDays(s, 7)]; }
    if (kind === 'month') { const s = U.startOfMonth(n); s.setMonth(s.getMonth() - back); const e = new Date(s); e.setMonth(e.getMonth() + 1); return [s, e]; }
    const s = U.startOfYear(n); s.setFullYear(s.getFullYear() - back); const e = new Date(s); e.setFullYear(e.getFullYear() + 1); return [s, e];
  }
  function cmpRow(lbl, a, b, fmt, goodUp) {
    const d = U.isNum(a) && U.isNum(b) ? a - b : null;
    const cls = d == null || Math.abs(d) < 1e-9 ? '' : ((d > 0) === goodUp ? 'good' : 'bad');
    return '<tr><td>' + lbl + '</td><td class="big">' + fmt(a) + '</td><td class="muted">' + fmt(b) + '</td><td class="' + cls + '">' + (d == null ? '—' : (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '')) + (d == null ? '' : fmt(Math.abs(d))) + '</td></tr>';
  }

  G.views.stats = {
    cls: 'v-stats',
    render() {
      const p = G.S.cfg.profile;
      const [a0, a1] = bounds(period, 0), [b0, b1] = bounds(period, 1);
      const A = D.periodStats(a0, a1), B = D.periodStats(b0, b1);
      const lbl = { week: ['Cette semaine', 'Semaine passée'], month: ['Ce mois', 'Mois passé'], year: ['Cette année', 'Année passée'] }[period];
      const n = v => U.isNum(v) ? U.num(v, 0) : '—', n1 = v => U.isNum(v) ? U.num(v, 1) : '—';
      // Taux d'atteinte
      const weeks = D.weekStarts(12).slice(0, 11); // semaines complètes
      const wOk = weeks.filter(w => D.weekWorkouts(w) >= p.sessionsPerWeek).length;
      const days30 = []; for (let i = 1; i <= 30; i++) days30.push(U.shiftDay(U.dayKey(), -i));
      const stepDays = days30.map(k => D.stepsOn(k)).filter(s => s.src !== 'aucune'), stepOk = stepDays.filter(s => s.v >= p.stepsGoal).length;
      const nutDays = days30.map(k => D.dayTotals(k)).filter(t => t.n), nutOk = nutDays.filter(t => Math.abs(t.kcal - G.S.cfg.nut.kcal) <= G.S.cfg.nut.kcal * 0.1).length;
      const exWith = D.exSorted().filter(e => D.e1rmSeries(e.id).length);
      if (!exSel || !exWith.some(e => e.id === exSel)) exSel = exWith.length ? exWith[0].id : null;
      const prs = D.allPRs().slice(0, 12);
      return ui.head('Progression', '#/') +
        `<div class="scroll col">
<div class="row wrap"><div class="row">${[['week', 'Semaine'], ['month', 'Mois'], ['year', 'Année']].map(x => '<button class="chip lg ' + (period === x[0] ? 'on' : '') + '" data-act="per" data-p="' + x[0] + '">' + x[1] + '</button>').join('')}</div></div>
<section class="sgrid">
  <div class="card">
    <table class="tbl cmp"><thead><tr><th></th><th>${lbl[0]}</th><th>${lbl[1]}</th><th>Écart</th></tr></thead><tbody>
      ${cmpRow('Séances de musculation', A.sessions, B.sessions, n, true)}
      ${cmpRow('Volume soulevé (lb)', A.vol, B.vol, v => U.int(v), true)}
      ${cmpRow('Marches', A.walks, B.walks, n, true)}
      ${cmpRow('Distance tapis (km, est.)', A.km, B.km, n1, true)}
      ${cmpRow('Temps de marche (min)', A.walkMin, B.walkMin, n, true)}
      ${cmpRow('Vitesse moyenne (km/h)', A.avgV, B.avgV, n1, true)}
      ${cmpRow('Pas moyens / jour', A.steps, B.steps, v => U.int(v), true)}
      ${cmpRow('Calories moyennes / jour', A.kcal, B.kcal, v => U.int(v), false)}
      ${cmpRow('Variation de poids (lb)', A.wDelta, B.wDelta, v => U.isNum(v) ? U.signed(v, 1) : '—', false)}
    </tbody></table>
  </div>
  <div class="card col">
    <div class="lbl">Taux d’atteinte des objectifs</div>
    <div class="rates">
      <div><div class="big md">${weeks.length ? Math.round(wOk / weeks.length * 100) : 0} %</div><div class="muted small">${wOk}/${weeks.length} semaines à ${p.sessionsPerWeek} séances</div></div>
      <div><div class="big md">${stepDays.length ? Math.round(stepOk / stepDays.length * 100) + ' %' : '—'}</div><div class="muted small">${stepOk}/${stepDays.length} jours ≥ ${U.int(p.stepsGoal)} pas (30 j)</div></div>
      <div><div class="big md">${nutDays.length ? Math.round(nutOk / nutDays.length * 100) + ' %' : '—'}</div><div class="muted small">${nutOk}/${nutDays.length} jours à ±10 % des calories visées</div></div>
    </div>
    <div class="lbl mt">Records personnels</div>
    <div class="list">${prs.map(r => '<div class="li"><div class="li-main"><b>' + U.esc(r.name) + '</b><span class="muted small">' + U.dateShort(r.date) + ' · 1RM est. ' + U.num(r.e, 0) + ' lb (+' + U.num(r.e - r.prev, 1) + ')</span></div><b>' + U.num(r.w) + ' × ' + r.r + '</b></div>').join('') || '<div class="muted small">Aucun record encore.</div>'}</div>
  </div>
  <div class="card cc"><div class="lbl">Séances par semaine (12 sem.)</div><div class="chart" id="c-ses"></div></div>
  <div class="card cc"><div class="lbl">Volume soulevé par semaine (lb)</div><div class="chart" id="c-vol"></div></div>
  <div class="card cc wide2"><div class="row between"><span class="lbl">Progression de la force · 1RM estimé (lb)</span></div>
    <div class="hscroll">${exWith.map(e => '<button class="chip ' + (exSel === e.id ? 'on' : '') + '" data-act="ex" data-id="' + e.id + '">' + U.esc(e.name) + '</button>').join('') || '<span class="muted small">Disponible après vos premières séances</span>'}</div>
    <div class="chart" id="c-str"></div></div>
  <div class="card cc"><div class="lbl">Distance tapis par semaine (km, est.)</div><div class="chart" id="c-km"></div></div>
  <div class="card cc"><div class="lbl">Temps de marche par semaine (min)</div><div class="chart" id="c-wmin"></div></div>
  <div class="card cc"><div class="lbl">Pas par jour (30 j)</div><div class="chart" id="c-steps"></div></div>
  <div class="card cc"><div class="lbl">Poids · tendance 7 j (90 j)</div><div class="chart" id="c-w"></div></div>
  <div class="card cc"><div class="lbl">Calories par jour (30 j)</div><div class="chart" id="c-kcal"></div></div>
  <div class="card cc"><div class="lbl">Protéines par jour (30 j, g)</div><div class="chart" id="c-prot"></div></div>
  <div class="card wide2"><div class="row between"><span class="lbl">Constance · 12 derniers mois</span><div class="legend"><span><i class="hm l1"></i>Marche</span><span><i class="hm l2"></i>Musculation</span><span><i class="hm l3"></i>Les deux</span></div></div><div class="heat" id="heat"></div></div>
</section></div>`;
    },
    mount(root) {
      const p = G.S.cfg.profile, put = (id, fn) => { const el = root.querySelector('#' + id); if (el) el.innerHTML = fn(el.clientWidth, el.clientHeight); };
      const ws = D.weekStarts(12), wl = d => U.dateShort(d), cur = +U.startOfWeek();
      const perWeek = f => ws.map(s => { const e = U.addDays(s, 7); return { s, v: f(+s, +e) }; });
      put('c-ses', (w, h) => U.barChart({ w, h, ref: p.sessionsPerWeek, bars: perWeek((a, b) => G.S.workouts.filter(x => x.start >= a && x.start < b).length).map(o => ({ v: o.v, l: wl(o.s), hi: +o.s === cur, ok: o.v >= p.sessionsPerWeek })) }));
      put('c-vol', (w, h) => U.barChart({ w, h, bars: perWeek((a, b) => U.sum(G.S.workouts.filter(x => x.start >= a && x.start < b).map(x => x.vol || D.vol(x)))).map(o => ({ v: o.v, l: wl(o.s), hi: +o.s === cur })) }));
      put('c-km', (w, h) => U.barChart({ w, h, dec: 1, bars: perWeek((a, b) => U.sum(G.S.walks.filter(x => x.start >= a && x.start < b).map(x => x.dist))).map(o => ({ v: o.v, l: wl(o.s), hi: +o.s === cur })) }));
      put('c-wmin', (w, h) => U.barChart({ w, h, bars: perWeek((a, b) => U.sum(G.S.walks.filter(x => x.start >= a && x.start < b).map(x => x.dur / 60))).map(o => ({ v: o.v, l: wl(o.s), hi: +o.s === cur })) }));
      const d30 = []; for (let i = 29; i >= 0; i--) d30.push(U.shiftDay(U.dayKey(), -i));
      put('c-steps', (w, h) => U.barChart({ w, h, ref: p.stepsGoal, bars: d30.map(k => { const s = D.stepsOn(k); return { v: s.v, l: U.dateShort(U.parseDay(k)), ok: s.v >= p.stepsGoal, hi: k === U.dayKey() }; }) }));
      put('c-kcal', (w, h) => U.barChart({ w, h, ref: G.S.cfg.nut.kcal, bars: d30.map(k => ({ v: D.dayTotals(k).kcal, l: U.dateShort(U.parseDay(k)) })) }));
      put('c-prot', (w, h) => U.barChart({ w, h, ref: G.S.cfg.nut.p, bars: d30.map(k => { const v = D.dayTotals(k).p; return { v, l: U.dateShort(U.parseDay(k)), ok: v >= G.S.cfg.nut.p }; }) }));
      put('c-w', (w, h) => {
        const pts = []; const t = U.dayKey();
        for (let i = 89; i >= 0; i--) { const k = U.shiftDay(t, -i); if (G.S.weights.some(x => x.id <= k && x.id >= U.shiftDay(k, -6))) pts.push([+U.parseDay(k), D.avgAt(k, 7)]); }
        const raw = G.S.weights.filter(x => x.id >= U.shiftDay(t, -89)).map(x => [+U.parseDay(x.id), x.lb]);
        return U.lineChart({ w, h, xMin: +U.parseDay(U.shiftDay(t, -89)), xMax: +U.parseDay(t), refsInRange: false, refs: [{ y: p.goal1, l: '' + p.goal1 }, { y: p.goalFinal, l: '' + p.goalFinal }],
          xTicks: [89, 60, 30, 0].map(i => ({ x: +U.parseDay(U.shiftDay(t, -i)), l: U.dateShort(U.parseDay(U.shiftDay(t, -i))) })),
          series: [{ pts: raw, line: false, dots: true, cls: 'faint', r: 2.5 }, { pts, cls: 'accent thick' }] });
      });
      put('c-str', (w, h) => {
        if (!exSel) return '<div class="empty">Aucune donnée</div>';
        const s = D.e1rmSeries(exSel); const x0 = s[0][0], x1 = s[s.length - 1][0];
        const ticks = s.length > 1 ? [0, 0.5, 1].map(f => { const x = x0 + (x1 - x0) * f; return { x, l: U.dateShort(x) }; }) : [{ x: x0, l: U.dateShort(x0) }];
        return U.lineChart({ w, h, xMin: x0, xMax: x1, xTicks: ticks, series: [{ pts: s, cls: 'accent thick', dots: true }] });
      });
      // Heatmap annuelle (53 semaines × 7 jours)
      const hm = root.querySelector('#heat');
      if (hm) {
        const act = D.activityByDay(), start = U.addDays(U.startOfWeek(), -52 * 7), today = U.dayKey();
        let h = '';
        for (let i = 0; i < 53 * 7; i++) {
          const k = U.dayKey(U.addDays(start, i));
          if (k > today) { h += '<i class="hm f"></i>'; continue; }
          h += '<i class="hm l' + (act[k] || 0) + '" title="' + k + '"></i>';
        }
        hm.innerHTML = h;
      }
    },
    acts: {
      per(el) { period = el.dataset.p; G.render(); },
      ex(el) { exSel = el.dataset.id; G.render(); }
    }
  };

  /* ---------- Historique : modification et suppression des séances passées ---------- */
  let filt = 'all';
  function workoutSheet(id) {
    U.openSheet({
      cls: 'wide',
      render() {
        const w = G.S.workouts.find(x => x.id === id); if (!w) return U.sheetHead('Séance supprimée');
        return U.sheetHead(U.esc(w.name), U.cap(U.dateFull(w.start)) + ' · ' + U.timeHM(w.start) + ' · ' + U.fmtHM(D.durMin(w)) + ' · ' + U.int(D.vol(w)) + ' lb') +
          w.ex.map((x, xi) => '<div class="card"><div class="row between"><b>' + U.esc(x.name) + '</b><span class="muted small">' + x.group + '</span></div>' + (x.note ? '<div class="muted small">' + U.esc(x.note) + '</div>' : '') +
            '<div class="wrap">' + x.sets.map((s, si) => '<button class="chip lg" data-act="set" data-x="' + xi + '" data-s="' + si + '">' + U.num(s.w) + ' × ' + s.r + (s.rpe ? ' · RPE ' + s.rpe : '') + '</button>').join('') + '</div></div>').join('') +
          '<div class="row"><button class="btn dan" data-act="del">' + U.icon('trash') + 'Supprimer la séance</button><div class="grow"></div><button class="btn" data-act="dur">' + U.icon('clock') + 'Durée</button><button class="btn pri" data-act="sheet-close">Fermer</button></div>';
      },
      acts: {
        set(el) {
          const w = G.S.workouts.find(x => x.id === id), x = w.ex[+el.dataset.x], i = +el.dataset.s, s = x.sets[i];
          ui.setEditor({ title: x.name + ' · série ' + (i + 1), set: s,
            onSave: d => { s.w = d.w; s.r = d.r; if (d.rpe) s.rpe = d.rpe; else delete s.rpe; w.vol = D.vol(w); G.store.put('workouts', w); U.refreshSheet(); },
            onDelete: () => { x.sets.splice(i, 1); w.ex = w.ex.filter(e => e.sets.length); if (!w.ex.length) { G.store.del('workouts', w.id); U.closeSheet(); G.render(); return; } w.vol = D.vol(w); G.store.put('workouts', w); U.refreshSheet(); } });
        },
        async dur() { const w = G.S.workouts.find(x => x.id === id); const v = await U.numpad({ title: 'Durée de la séance', unit: 'min', value: Math.round(D.durMin(w)), min: 1, max: 600 }); if (U.isNum(v)) { w.end = w.start + v * 60000; G.store.put('workouts', w); U.refreshSheet(); } },
        async del() { if (!await U.confirm('Supprimer cette séance ?', 'Cette action est définitive (une sauvegarde quotidienne automatique existe).', 'Supprimer', true)) return; G.store.del('workouts', id); U.closeSheet(); G.render(); }
      },
      onClose: () => G.render()
    });
  }
  function walkSheet(id) {
    const FL = [['dur', 'Durée', 'min', 1, v => v / 60, v => Math.round(v * 60)], ['dist', 'Distance', 'km', 3, v => v, v => v], ['avgI', 'Inclinaison moyenne', '%', 1, v => v, v => v], ['steps', 'Pas', 'pas', 0, v => v, v => Math.round(v)], ['hr', 'FC moyenne', 'bpm', 0, v => v, v => Math.round(v)], ['kcal', 'Calories (saisie)', 'kcal', 0, v => v, v => Math.round(v)]];
    U.openSheet({
      cls: 'wide',
      render() {
        const w = G.S.walks.find(x => x.id === id); if (!w) return U.sheetHead('Séance supprimée');
        return U.sheetHead('Marche sur tapis', U.cap(U.dateFull(w.start)) + ' · ' + U.timeHM(w.start) + ' · vitesse moy. ' + U.num(w.avgV, 1) + ' km/h') +
          '<div class="grid3">' + FL.map(f => '<button class="tile" data-act="f" data-k="' + f[0] + '"><span class="lbl">' + f[1] + '</span><span class="big">' + (U.isNum(w[f[0]]) ? U.num(f[4](w[f[0]]), f[3]) : '—') + ' <span class="unit">' + f[2] + '</span></span>' + (f[0] === 'kcal' ? '<span class="muted small">estimation : ' + U.int(w.kcalEst) + '</span>' : '') + '</button>').join('') + '</div>' +
          '<div class="row"><button class="btn dan" data-act="del">' + U.icon('trash') + 'Supprimer</button><div class="grow"></div><button class="btn pri" data-act="sheet-close">Fermer</button></div>';
      },
      acts: {
        async f(el) {
          const w = G.S.walks.find(x => x.id === id), f = FL.find(x => x[0] === el.dataset.k);
          const v = await U.numpad({ title: f[1], unit: f[2], value: U.isNum(w[f[0]]) ? f[4](w[f[0]]) : null, decimals: f[3], min: 0, max: 100000, clearable: f[0] === 'hr' || f[0] === 'kcal' });
          if (v === 'clear') w[f[0]] = null; else if (U.isNum(v)) w[f[0]] = f[5](v); else return;
          if (f[0] === 'dur' || f[0] === 'dist') w.avgV = w.dur ? U.fix(w.dist / (w.dur / 3600), 2) : 0;
          if (f[0] === 'dist') w.steps = Math.round(D.stepsFromKm(w.dist));
          w.end = w.start + w.dur * 1000;
          G.store.put('walks', w); U.refreshSheet();
        },
        async del() { if (!await U.confirm('Supprimer cette marche ?', null, 'Supprimer', true)) return; G.store.del('walks', id); U.closeSheet(); }
      },
      onClose: () => G.render()
    });
  }
  G.views.history = {
    render() {
      const items = [];
      if (filt !== 'walk') G.S.workouts.forEach(w => items.push({ t: 'smith', ts: w.start, w }));
      if (filt !== 'smith') G.S.walks.forEach(w => items.push({ t: 'walk', ts: w.start, w }));
      items.sort((a, b) => b.ts - a.ts);
      let lastDay = '', html = '';
      items.slice(0, 400).forEach(it => {
        const k = U.dayKey(it.ts);
        if (k !== lastDay) { html += '<div class="hday lbl">' + U.cap(U.dateFull(it.ts)) + '</div>'; lastDay = k; }
        const w = it.w;
        html += it.t === 'smith'
          ? '<button class="li li-main hist" data-act="ws" data-id="' + w.id + '">' + U.icon('smith', 26) + '<div class="grow"><b>' + U.esc(w.name) + '</b><span class="muted small">' + U.timeHM(w.start) + ' · ' + U.fmtHM(D.durMin(w)) + ' · ' + w.ex.length + ' exercices · ' + D.setsCount(w) + ' séries</span></div><b>' + U.int(w.vol || D.vol(w)) + ' lb</b></button>'
          : '<button class="li li-main hist" data-act="wk" data-id="' + w.id + '">' + U.icon('tread', 26) + '<div class="grow"><b>Marche</b><span class="muted small">' + U.timeHM(w.start) + ' · ' + U.fmtHM(w.dur / 60) + ' · ' + U.num(w.avgV, 1) + ' km/h · ' + U.int(w.steps) + ' pas est.</span></div><b>' + U.num(w.dist, 2) + ' km</b></button>';
      });
      return ui.head('Historique', '#/', '<div class="row">' + [['all', 'Tout'], ['smith', 'Musculation'], ['walk', 'Marche']].map(f => '<button class="chip ' + (filt === f[0] ? 'on' : '') + '" data-act="f" data-f="' + f[0] + '">' + f[1] + '</button>').join('') + '</div>') +
        '<div class="scroll col"><div class="card list">' + (html || '<div class="muted">Aucune séance enregistrée.</div>') + '</div></div>';
    },
    acts: {
      f(el) { filt = el.dataset.f; G.render(); },
      ws: el => workoutSheet(el.dataset.id),
      wk: el => walkSheet(el.dataset.id)
    }
  };
})(window.G);
