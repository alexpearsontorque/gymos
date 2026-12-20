/* GYM OS — Tableau de bord principal (aucun défilement à 1366 × 1024) */
(function (G) {
  'use strict';
  const U = G.U, D = G.D, ui = G.ui;
  G.views = G.views || {};

  const NAV = [['chart', 'Progression', '#/stats'], ['scale', 'Poids', '#/weight'], ['food', 'Nutrition', '#/nutrition'], ['pulse', 'Récupération', '#/recovery'], ['history', 'Historique', '#/history'], ['gear', 'Paramètres', '#/settings']];

  G.views.dash = {
    cls: 'v-dash',
    render() {
      const S = G.S, p = S.cfg.profile, A = G.A, today = U.dayKey();
      const w = D.weightLast(), tr = D.trendNow(), d7 = D.weightDelta(7), d30 = D.weightDelta(30), gp = D.goalProgress();
      const wk = D.weekWorkouts(), tm = D.weekTrainingMin(), st = D.stepsOn(today), last = D.lastSession(), prs = D.recentPRs(3);
      const lastW = D.workoutsDesc()[0], wt = D.walkTotalsOn(today);
      const sug = D.suggestProgram(), ws = +U.startOfWeek();
      const wkW = S.workouts.filter(x => x.start >= ws), wkK = S.walks.filter(x => x.start >= ws);
      const wkVol = U.sum(wkW.map(x => x.vol || D.vol(x))), wkKm = U.sum(wkK.map(x => x.dist)), wkMin = U.sum(wkK.map(x => x.dur)) / 60;
      const leftSteps = Math.max(0, p.stepsGoal - st.v), leftKm = leftSteps * p.strideCm / 100000;
      const segs = Array.from({ length: Math.max(p.sessionsPerWeek, wk) }, (_, i) => '<i class="' + (i < wk ? 'on' : '') + '"></i>').join('');

      let resume = '';
      if (A.workout) resume = '<button class="btn pri resume" data-act="go" data-to="#/smith/run">' + U.icon('play') + 'Musculation en cours · <span id="rs">' + U.fmtClock((Date.now() - A.workout.start) / 1000) + '</span></button>';
      else if (A.walk) resume = '<button class="btn pri resume" data-act="go" data-to="#/tread/run">' + U.icon('play') + 'Marche en cours · <span id="rs">' + U.fmtClock(D.walkLive().dur) + '</span></button>';

      const lastTxt = !last ? '<div class="muted">Aucune séance enregistrée</div>' : last.type === 'smith'
        ? '<div class="ls-t">' + U.icon('smith', 20) + U.esc(last.s.name) + '</div><div class="muted">' + U.relDay(last.s.start) + ' · ' + U.fmtHM(D.durMin(last.s)) + ' · ' + U.int(last.s.vol || D.vol(last.s)) + ' lb soulevées</div>'
        : '<div class="ls-t">' + U.icon('tread', 20) + 'Marche · ' + U.num(last.s.dist, 2) + ' km <small class="est">est.</small></div><div class="muted">' + U.relDay(last.s.start) + ' · ' + U.fmtHM(last.s.dur / 60) + ' · ' + U.num(last.s.avgV, 1) + ' km/h</div>';

      return `
<header class="dash-top">
  <div class="clockblk"><div class="clock big" id="clk">${U.timeHM(Date.now())}</div><div class="date" id="dte">${U.esc(U.cap(U.dateLong(Date.now())))}</div></div>
  <div class="grow center-row">${resume}</div>
  <div class="brand">GYM<span>OS</span></div>
</header>
<section class="dash-grid">
  <div class="col">
    <button class="card tap wcard" data-act="qWeight">
      <div class="row between"><span class="lbl">Poids actuel</span><span class="chip-s">${U.icon('plus', 16)}Pesée</span></div>
      <div class="kpi big">${w ? U.num(w.lb) : '—'}<span class="unit">lb</span></div>
      <div class="muted small">${w ? (w.id === today ? "Pesée d'aujourd'hui" : 'Dernière pesée : ' + U.relDay(U.parseDay(w.id))) + (tr != null ? ' · tendance ' + U.num(tr, 1) : '') : 'Touchez pour enregistrer votre poids'}</div>
      <div class="deltas"><div><span class="lbl">7 jours</span><b class="${ui.trendCls(d7, true)}">${U.signed(d7, 1)}</b></div><div><span class="lbl">30 jours</span><b class="${ui.trendCls(d30, true)}">${U.signed(d30, 1)}</b></div></div>
    </button>
    <div class="card">
      <div class="row between"><span class="lbl">Objectif ${U.num(p.goalFinal)} lb</span><span class="big md">${Math.round(gp.pct * 100)} %</span></div>
      <div class="goalbar">${U.prog(gp.pct)}${gp.m1 != null ? '<em style="left:' + (gp.m1 * 100).toFixed(1) + '%"></em>' : ''}</div>
      <div class="row between small muted"><span>Départ ${U.num(p.startWeight)}</span><span>Étape ${U.num(p.goal1)}</span><span>${U.num(p.goalFinal)}</span></div>
      <div class="sub2">${gp.left != null ? (gp.left > 0 ? '<b>' + U.num(gp.left, 1) + ' lb</b> restantes' + (gp.left1 > 0 ? ' · ' + U.num(gp.left1, 1) + ' avant ' + U.num(p.goal1) : '') : '<b class="good">Objectif atteint</b>') : '<span class="muted">En attente de pesées</span>'}</div>
    </div>
    <div class="card">
      <div class="row between"><span class="lbl">Séances cette semaine</span><span class="big md">${wk}<span class="muted"> / ${p.sessionsPerWeek}</span></span></div>
      <div class="segs">${segs}</div>
      <div class="sub2 muted">Entraînement : <b class="tx">${U.fmtHM(tm.total)}</b> · muscu ${U.fmtHM(tm.smith)} · marche ${U.fmtHM(tm.walk)}</div>
    </div>
  </div>

  <div class="col eqcol">
    <div class="card eq ph" style="--ph:${G.photos.css('smith', 1200)}">
      <div class="eq-head"><div class="eq-ic">${U.icon('smith', 56)}</div><div><h2>SMITH MACHINE</h2><div class="muted">${lastW ? 'Dernière : ' + U.esc(lastW.name) + ' · ' + U.relDay(lastW.start) : 'Aucune séance encore'}</div></div></div>
      <div class="eq-info">
        <div><span class="lbl">Cette semaine</span><b>${wkW.length} séance${wkW.length > 1 ? 's' : ''}</b><span class="muted small">${U.int(wkVol)} lb soulevées</span></div>
        ${sug && !A.workout ? '<button class="eq-sug" data-act="startProg" data-id="' + sug.p.id + '"><span class="lbl">Suggestion</span><b>' + U.esc(sug.p.name) + '</b><span class="muted small">' + (sug.last ? 'dernière fois ' + U.relDay(sug.last).toLowerCase() : 'jamais effectué') + ' · démarrer ' + U.icon('play', 14) + '</span></button>' : ''}
      </div>
      <button class="btn pri xl" data-act="go" data-to="${A.workout ? '#/smith/run' : '#/smith'}">${A.workout ? 'REPRENDRE LA SÉANCE' : 'COMMENCER LA MUSCULATION'}${U.icon('next')}</button>
    </div>
    <div class="card eq ph" style="--ph:${G.photos.css('tapis', 1200)}">
      <div class="eq-head"><div class="eq-ic">${U.icon('tread', 56)}</div><div><h2>TAPIS ROULANT</h2><div class="muted">${wt.n ? "Aujourd'hui : " + U.num(wt.dist, 2) + ' km · ' + U.fmtHM(wt.dur / 60) + ' <small class="est">est.</small>' : "Aucune marche aujourd'hui"}</div></div></div>
      <div class="eq-info">
        <div><span class="lbl">Cette semaine</span><b>${U.num(wkKm, 1)} km <small class="est">est.</small></b><span class="muted small">${U.fmtHM(wkMin)} de marche</span></div>
        <div><span class="lbl">Pour l'objectif de pas</span><b>${leftSteps ? '≈ ' + U.num(leftKm, 1) + ' km' : 'Atteint ✓'}</b><span class="muted small">${leftSteps ? U.int(leftSteps) + ' pas restants' : U.int(st.v) + ' pas'}</span></div>
      </div>
      <button class="btn pri xl" data-act="go" data-to="${A.walk ? '#/tread/run' : '#/tread'}">${A.walk ? 'REPRENDRE LA MARCHE' : 'COMMENCER LA MARCHE'}${U.icon('next')}</button>
    </div>
  </div>

  <div class="col">
    <button class="card tap steps" data-act="qSteps">
      <div class="row between"><span class="lbl">Pas aujourd'hui</span><span class="chip-s">${st.src === 'garmin' ? 'Garmin' : st.src === 'tapis' ? 'Tapis · est.' : 'Saisir'}</span></div>
      <div class="steps-in"><div class="ringbox">${U.ring(st.v / p.stepsGoal, 150, 13)}<div class="ring-c"><b class="big">${Math.round(st.v / p.stepsGoal * 100)}%</b></div></div>
      <div><div class="kpi2 big">${U.int(st.v)}</div><div class="muted">sur ${U.int(p.stepsGoal)}</div><div class="muted small">${st.v < p.stepsGoal ? U.int(p.stepsGoal - st.v) + ' restants' : 'Objectif atteint'}</div></div></div>
    </button>
    <div class="card top">
      <div class="lbl">Dernière séance</div>
      <div class="lastsess">${lastTxt}</div>
    </div>
    <div class="card top">
      <div class="row between"><span class="lbl">Records récents</span>${U.icon('trophy', 20)}</div>
      <div class="prs">${prs.length ? prs.map(r => '<div class="pr"><div><b>' + U.esc(r.name) + '</b><div class="muted small">' + U.dateShort(r.date) + ' · 1RM est. ' + U.num(r.e, 0) + ' lb</div></div><div class="big sm">' + U.num(r.w) + '<span class="unit">× ' + r.r + '</span></div></div>').join('') : '<div class="muted small">Les records apparaîtront dès qu’une séance dépassera une performance antérieure.</div>'}</div>
    </div>
  </div>
</section>
<nav class="dock">${NAV.map(n => '<button class="btn" data-act="go" data-to="' + n[2] + '">' + U.icon(n[0], 26) + '<span>' + n[1] + '</span></button>').join('')}</nav>`;
    },
    tick() {
      const c = document.getElementById('clk'); if (c) c.textContent = U.timeHM(Date.now());
      const r = document.getElementById('rs');
      if (r) r.textContent = G.A.workout ? U.fmtClock((Date.now() - G.A.workout.start) / 1000) : G.A.walk ? U.fmtClock(D.walkLive().dur) : '';
      const d = document.getElementById('dte'); if (d) { const t = U.cap(U.dateLong(Date.now())); if (d.textContent !== t) G.render(); }
    },
    acts: {
      startProg(el) { D.startWorkout(el.dataset.id); G.go('#/smith/run'); },
      async qWeight() {
        const v = await U.numpad({ title: 'Poids du jour', value: D.weightNow() || G.S.cfg.profile.startWeight, unit: 'lb', decimals: 1, min: 80, max: 600 });
        if (U.isNum(v)) { D.setWeight(U.dayKey(), v); U.toast('Poids enregistré : ' + U.num(v, 1) + ' lb'); G.render(); }
      },
      async qSteps() {
        const r = D.recOn(U.dayKey());
        const v = await U.numpad({ title: 'Pas totaux aujourd’hui (montre Garmin)', value: r && r.steps, min: 0, max: 100000, clearable: true, hint: 'Le total de la montre inclut déjà la marche sur tapis : il remplace l’estimation.' });
        if (v === 'clear') D.setRec(U.dayKey(), 'steps', null);
        else if (U.isNum(v)) D.setRec(U.dayKey(), 'steps', Math.round(v));
        else return;
        G.render();
      }
    }
  };
})(window.G);
