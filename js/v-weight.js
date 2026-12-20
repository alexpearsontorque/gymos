/* GYM OS — Module poids : saisie en quelques secondes, tendances (moyennes mobiles) plutôt que fluctuations */
(function (G) {
  'use strict';
  const U = G.U, D = G.D, ui = G.ui;
  G.views = G.views || {};
  let range = 30, entry = null, entryDay = null;

  G.views.weight = {
    cls: 'v-weight',
    render() {
      const p = G.S.cfg.profile, today = U.dayKey(), asc = D.weightsAsc();
      if (!entryDay) entryDay = today;
      const ex = asc.find(w => w.id === entryDay);
      if (entry == null) entry = ex ? ex.lb : (D.weightNow() || p.startWeight);
      const cur = D.weightNow(), low = asc.length ? Math.min.apply(null, asc.map(w => w.lb)) : null;
      const a7 = D.avgAt(today, 7), a30 = D.avgAt(today, 30), dw = D.weightDelta(7), dm = D.weightDelta(30), tr = D.trendNow();
      return ui.head('Poids', '#/') +
        `<section class="wgrid">
  <div class="card col wentry">
    <div class="row"><button class="chip ${entryDay === today ? 'on' : ''}" data-act="day" data-d="0">Aujourd'hui</button><button class="chip ${entryDay === U.shiftDay(today, -1) ? 'on' : ''}" data-act="day" data-d="-1">Hier</button><button class="chip ${entryDay < U.shiftDay(today, -1) ? 'on' : ''}" data-act="pickDay">${entryDay < U.shiftDay(today, -1) ? U.dateShort(U.parseDay(entryDay)) : 'Autre date'}</button></div>
    <button class="huge big" data-act="pad">${U.num(entry, 1)}<span class="unit">lb</span></button>
    <div class="adj4">${[-1, -0.2, 0.2, 1].map(d => '<button class="btn lg" data-act="adj" data-d="' + d + '">' + (d > 0 ? '+' : '−') + U.num(Math.abs(d), 1) + '</button>').join('')}</div>
    <button class="btn pri xl" data-act="save">${U.icon('check', 28)}${ex ? 'Mettre à jour' : 'Enregistrer'}</button>
    <div class="muted small center">${ex ? 'Une pesée existe déjà pour cette date (' + U.num(ex.lb, 1) + ' lb) : elle sera remplacée.' : 'Une seule pesée par jour (protection contre les doublons).'}</div>
  </div>
  <div class="col wright">
    <div class="stats4">
      ${ui.stat('Actuel', U.num(cur, 1), 'tendance ' + U.num(tr, 1))}
      ${ui.stat('Initial', U.num(p.startWeight, 1), asc.length ? '1re pesée ' + U.num(asc[0].lb, 1) : '')}
      ${ui.stat('Le plus bas', U.num(low, 1))}
      ${ui.stat('Restantes', tr != null ? U.num(Math.max(0, tr - p.goalFinal), 1) : '—', 'vers ' + U.num(p.goalFinal) + ' · ' + (tr != null ? U.num(Math.max(0, tr - p.goal1), 1) + ' vers ' + U.num(p.goal1) : ''), 'accent')}
      ${ui.stat('Moyenne 7 j', U.num(a7, 1))}
      ${ui.stat('Moyenne 30 j', U.num(a30, 1))}
      ${ui.stat('Variation hebdo', '<span class="' + ui.trendCls(dw, true) + '">' + U.signed(dw, 1) + '</span>', 'moy. 7 j vs semaine passée')}
      ${ui.stat('Variation mensuelle', '<span class="' + ui.trendCls(dm, true) + '">' + U.signed(dm, 1) + '</span>', 'moy. 7 j vs il y a 30 j')}
    </div>
    <div class="card chartcard">
      <div class="row between"><span class="lbl">Évolution · tendance 7 j</span><div class="row">${[7, 30, 90, 365].map(r => '<button class="chip ' + (range === r ? 'on' : '') + '" data-act="rng" data-r="' + r + '">' + r + ' j</button>').join('')}</div></div>
      <div class="chart" id="wchart"></div>
      <div class="legend"><span><i class="lg-dot"></i>Pesées</span><span><i class="lg-line"></i>Moyenne mobile 7 jours</span><span><i class="lg-ref"></i>Objectifs</span></div>
    </div>
  </div>
</section>
<div class="card wlist"><div class="lbl">Dernières pesées</div><div class="hscroll">${asc.slice(-30).reverse().map(w => '<button class="wchip" data-act="editW" data-id="' + w.id + '"><span class="muted small">' + U.dateShort(U.parseDay(w.id)) + '</span><b>' + U.num(w.lb, 1) + '</b></button>').join('') || '<span class="muted">Aucune pesée</span>'}</div></div>`;
    },
    mount(root) {
      const el = root.querySelector('#wchart'); if (!el) return;
      const p = G.S.cfg.profile, today = U.dayKey(), from = U.shiftDay(today, -(range - 1));
      const pts = D.weightsAsc().filter(w => w.id >= from);
      const x = k => +U.parseDay(k);
      const trend = []; for (let k = from; k <= today; k = U.shiftDay(k, 1)) { const a = D.avgAt(k, 7); if (a != null && G.S.weights.some(w => w.id <= k && w.id >= U.shiftDay(k, -6))) trend.push([x(k), a]); }
      const ticks = []; const step = range <= 7 ? 1 : range <= 30 ? 7 : range <= 90 ? 15 : 60;
      for (let i = range - 1; i >= 0; i -= step) { const k = U.shiftDay(today, -i); ticks.push({ x: x(k), l: U.dateShort(U.parseDay(k)) }); }
      el.innerHTML = U.lineChart({ w: el.clientWidth, h: el.clientHeight, xMin: x(from), xMax: x(today), xTicks: ticks, refsInRange: false,
        refs: [{ y: p.goal1, l: 'Étape ' + p.goal1 }, { y: p.goalFinal, l: 'Objectif ' + p.goalFinal }],
        series: [{ pts: pts.map(w => [x(w.id), w.lb]), line: false, dots: true, cls: 'faint', r: range > 90 ? 2 : 3.5 }, { pts: trend, cls: 'accent thick' }] });
    },
    acts: {
      day(el) { entryDay = U.shiftDay(U.dayKey(), +el.dataset.d); const e = G.S.weights.find(w => w.id === entryDay); entry = e ? e.lb : entry; G.render(); },
      async pickDay() {
        const v = await U.numpad({ title: 'Il y a combien de jours ?', min: 0, max: 3650, hint: 'Ex. : 3 = il y a trois jours' });
        if (U.isNum(v)) { entryDay = U.shiftDay(U.dayKey(), -Math.round(v)); const e = G.S.weights.find(w => w.id === entryDay); if (e) entry = e.lb; G.render(); }
      },
      adj(el) { entry = U.fix(entry + (+el.dataset.d), 1); G.render(); },
      async pad() { const v = await U.numpad({ title: 'Poids', value: entry, unit: 'lb', decimals: 1, min: 80, max: 600 }); if (U.isNum(v)) { entry = v; G.render(); } },
      save() { D.setWeight(entryDay, entry); U.toast('Pesée enregistrée : ' + U.num(entry, 1) + ' lb'); G.render(); },
      rng(el) { range = +el.dataset.r; G.render(); },
      async editW(el) {
        const w = G.S.weights.find(x => x.id === el.dataset.id);
        const v = await U.numpad({ title: 'Pesée du ' + U.dateShort(U.parseDay(w.id)), value: w.lb, unit: 'lb', decimals: 1, min: 80, max: 600, clearable: true, hint: '« Effacer » supprime cette pesée' });
        if (v === 'clear') { if (await U.confirm('Supprimer la pesée du ' + U.dateShort(U.parseDay(w.id)) + ' ?', null, 'Supprimer', true)) G.store.del('weights', w.id); }
        else if (U.isNum(v)) D.setWeight(w.id, v);
        G.render();
      }
    }
  };
})(window.G);
