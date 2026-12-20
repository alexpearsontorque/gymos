/* GYM OS — Module tapis roulant. Aucune connexion au tapis : toutes les valeurs sont des estimations
   calculées à partir de la vitesse et de l'inclinaison saisies, et du temps réellement écoulé (horodatages). */
(function (G) {
  'use strict';
  const U = G.U, D = G.D, ui = G.ui;
  G.views = G.views || {};
  const SPEEDS = [4, 4.5, 5, 5.5, 6, 6.5, 7];
  const GOALS = [['min', 20], ['min', 30], ['min', 45], ['min', 60], ['km', 3], ['km', 5], ['km', 10]];
  const gLabel = g => !g ? 'Aucun' : g.t === 'min' ? g.v + ' min' : U.num(g.v) + ' km';
  let setup = null; // choix en cours (non persistant)

  G.views.tread = {
    cls: 'v-tread',
    render() {
      if (G.A.walk) { setTimeout(() => G.go('#/tread/run'), 0); return ''; }
      const last = D.walksDesc()[0];
      if (!setup) setup = { v: last ? U.fix(last.avgV, 1) : 5.5, i: last ? U.fix(last.avgI, 1) : 0, goal: last && last.goal ? last.goal : { t: 'min', v: 30 } };
      if (!SPEEDS.includes(setup.v) && setup.v < 4) setup.v = 5.5;
      const p = G.S.cfg.profile, st = D.stepsOn(U.dayKey()), wt = D.walkTotalsOn(U.dayKey());
      const custom = setup.goal && !GOALS.some(g => g[0] === setup.goal.t && g[1] === setup.goal.v);
      return ui.head('Tapis roulant', '#/') +
        `<section class="tsetup">
          <div class="card col">
            <div class="lbl">Objectif de la séance</div>
            <div class="goal-grid">${GOALS.map(g => '<button class="chip xl ' + (setup.goal && setup.goal.t === g[0] && setup.goal.v === g[1] ? 'on' : '') + '" data-act="goal" data-t="' + g[0] + '" data-v="' + g[1] + '">' + gLabel({ t: g[0], v: g[1] }) + '</button>').join('')}
              <button class="chip xl ${custom ? 'on' : ''}" data-act="goalCustom">${custom ? gLabel(setup.goal) : 'Personnalisé'}</button>
              <button class="chip xl ${!setup.goal ? 'on' : ''}" data-act="goalNone">Libre</button></div>
            <div class="lbl mt">Vitesse de départ</div>
            <div class="speed-grid">${SPEEDS.map(s => '<button class="chip xl ' + (setup.v === s ? 'on' : '') + '" data-act="spd" data-v="' + s + '">' + U.num(s, 1) + '</button>').join('')}</div>
            <div class="row mt"><div class="lbl">Inclinaison</div><div class="stepper"><button class="btn icon" data-act="inc" data-d="-0.5">${U.icon('minus')}</button><span class="big">${U.num(setup.i, 1)} %</span><button class="btn icon" data-act="inc" data-d="0.5">${U.icon('plus')}</button></div></div>
          </div>
          <div class="col">
            <button class="btn pri xxl" data-act="go1">${U.icon('play', 34)}DÉMARRER LA MARCHE</button>
            <div class="card">
              <div class="lbl">Pas aujourd'hui</div>
              <div class="big md">${U.int(st.v)} <span class="unit">/ ${U.int(p.stepsGoal)}</span></div>
              ${U.prog(st.v / p.stepsGoal)}
              <div class="muted small">${st.src === 'garmin' ? 'Total Garmin saisi' : 'Estimation tapis'}${wt.n ? ' · ' + wt.n + ' marche(s), ' + U.num(wt.dist, 2) + ' km' : ''}</div>
            </div>
            <div class="card">
              <div class="lbl">Dernière marche</div>
              ${last ? '<div class="big md">' + U.num(last.dist, 2) + ' <span class="unit">km est.</span></div><div class="muted small">' + U.relDay(last.start) + ' · ' + U.fmtHM(last.dur / 60) + ' · ' + U.num(last.avgV, 1) + ' km/h · ' + U.num(last.avgI, 1) + ' %</div>' : '<div class="muted">Aucune marche enregistrée</div>'}
            </div>
            <div class="muted small">Longueur de pas : ${p.strideCm} cm (Paramètres). Distance, pas et calories sont des estimations : le tapis n’est pas connecté.</div>
          </div>
        </section>`;
    },
    acts: {
      goal(el) { setup.goal = { t: el.dataset.t, v: +el.dataset.v }; G.render(); },
      goalNone() { setup.goal = null; G.render(); },
      goalCustom() {
        U.openSheet({ cls: 'narrow', render: () => U.sheetHead('Objectif personnalisé') + '<button class="btn lg" data-act="m">Durée (minutes)</button><button class="btn lg" data-act="k">Distance (km)</button>',
          acts: {
            async m() { U.closeSheet(); const v = await U.numpad({ title: 'Durée', unit: 'min', min: 1, max: 300 }); if (U.isNum(v)) { setup.goal = { t: 'min', v: Math.round(v) }; G.render(); } },
            async k() { U.closeSheet(); const v = await U.numpad({ title: 'Distance', unit: 'km', decimals: 2, min: 0.1, max: 60 }); if (U.isNum(v)) { setup.goal = { t: 'km', v }; G.render(); } }
          } });
      },
      spd(el) { setup.v = +el.dataset.v; G.render(); },
      inc(el) { setup.i = U.clamp(U.fix(setup.i + (+el.dataset.d), 1), 0, 15); G.render(); },
      go1() { U.unlockAudio(); D.startWalk(setup.v, setup.i, setup.goal); G.go('#/tread/run'); }
    }
  };

  function finishSheet() {
    const c = D.walkLive();
    U.openSheet({
      cls: 'narrow',
      data: { hr: null, kcal: null },
      render() {
        const d = this.data;
        return U.sheetHead('Terminer la marche', 'Valeurs estimées à partir de la vitesse et du temps') +
          '<div class="grid2">' + ui.stat('Durée', U.fmtClock(c.dur)) + ui.stat('Distance', U.num(c.dist, 2) + ' <span class="unit">km</span>', 'estimation') + ui.stat('Vitesse moy.', U.num(c.avgV, 1) + ' <span class="unit">km/h</span>') + ui.stat('Pas', U.int(c.steps), 'estimation') + '</div>' +
          '<div class="grid2"><button class="tile" data-act="hr"><span class="lbl">FC moyenne (facultatif)</span><span class="big">' + (d.hr ? d.hr + ' bpm' : '—') + '</span></button>' +
          '<button class="tile" data-act="kc"><span class="lbl">Calories</span><span class="big">' + U.int(d.kcal != null ? d.kcal : c.kcal) + '</span><span class="muted small">' + (d.kcal != null ? 'saisie manuelle' : 'estimation (ACSM) · toucher pour saisir') + '</span></button></div>' +
          '<div class="row"><button class="btn dan" data-act="discard">' + U.icon('trash') + 'Annuler la séance</button><div class="grow"></div><button class="btn" data-act="sheet-close">Continuer</button><button class="btn pri" data-act="save">' + U.icon('check') + 'Enregistrer</button></div>';
      },
      acts: {
        async hr() { const d = U.topSheet().data; const v = await U.numpad({ title: 'Fréquence cardiaque moyenne', unit: 'bpm', value: d.hr, min: 40, max: 220, clearable: true }); d.hr = v === 'clear' ? null : U.isNum(v) ? Math.round(v) : d.hr; U.refreshSheet(); },
        async kc() { const d = U.topSheet().data; const v = await U.numpad({ title: 'Calories (montre ou tapis)', unit: 'kcal', value: d.kcal, min: 0, max: 3000, clearable: true, hint: '« Effacer » = revenir à l’estimation' }); d.kcal = v === 'clear' ? null : U.isNum(v) ? Math.round(v) : d.kcal; U.refreshSheet(); },
        async discard() { if (!await U.confirm('Annuler cette marche ?', 'Rien ne sera enregistré.', 'Annuler la marche', true)) return; G.A.walk = null; G.store.saveActive(); U.closeSheet(); G.go('#/'); },
        save() {
          const d = U.topSheet().data; U.closeSheet();
          const rec = D.finishWalk({ hr: d.hr, kcal: d.kcal });
          setup = null;
          G.go('#/');
          U.toast(rec ? 'Marche enregistrée : ' + U.num(rec.dist, 2) + ' km (est.)' : 'Séance trop courte : non enregistrée');
        }
      }
    });
  }

  G.views.treadRun = {
    cls: 'v-trun',
    render() {
      const w = G.A.walk;
      if (!w) { setTimeout(() => G.go('#/tread'), 0); return ''; }
      const paused = D.walkPaused(), p = G.S.cfg.profile;
      return `<header class="bar"><button class="btn icon" data-act="go" data-to="#/" aria-label="Tableau de bord">${U.icon('back')}</button><div><div class="lbl">Tapis roulant</div><h1>Marche${w.goal ? ' · objectif ' + gLabel(w.goal) : ''}</h1></div><div class="grow"></div><span class="est-badge">Valeurs estimées</span></header>
<section class="trun">
  <div class="card tclock ${paused ? 'paused' : ''}"><div class="lbl">${paused ? 'En pause' : 'Chronomètre'}</div><div class="huge big" id="tc">00:00</div>
    <div class="goalline"><div class="row between small"><span class="muted" id="gl1">—</span><span class="muted" id="gl2"></span></div><div class="prog lg" id="gp"><i></i></div></div></div>
  <div class="tm-grid">
    <div class="card tm"><div class="lbl">Vitesse</div><div class="big tv">${U.num(w.v, 1)}<span class="unit">km/h</span></div><div class="adj2"><button class="btn lg" data-act="dv" data-d="-0.1">− 0,1</button><button class="btn lg" data-act="dv" data-d="0.1">+ 0,1</button></div></div>
    <div class="card tm"><div class="lbl">Distance <small class="est">est.</small></div><div class="big tv" id="td">0,00<span class="unit">km</span></div><div class="muted small" id="tav">moy. —</div></div>
    <div class="card tm"><div class="lbl">Inclinaison</div><div class="big tv">${U.num(w.i, 1)}<span class="unit">%</span></div><div class="adj2"><button class="btn lg" data-act="di" data-d="-0.5">− 0,5</button><button class="btn lg" data-act="di" data-d="0.5">+ 0,5</button></div></div>
    <div class="card tm"><div class="lbl">Pas <small class="est">est.</small></div><div class="big tv" id="ts">0</div><div class="muted small" id="tk">— kcal est.</div></div>
  </div>
  <div class="card daily"><div class="row between"><span class="lbl">Objectif quotidien · ${U.int(p.stepsGoal)} pas</span><span class="muted small" id="dsv">—</span></div><div class="prog lg" id="dsp"><i></i></div></div>
  <div class="speed-row">${SPEEDS.map(s => '<button class="chip xl ' + (w.v === s ? 'on' : '') + '" data-act="spd" data-v="' + s + '">' + U.num(s, 1) + '</button>').join('')}</div>
</section>
<footer class="run-actions">
  <button class="btn xl grow1 ${paused ? 'pri' : ''}" data-act="pause">${paused ? U.icon('play', 30) + 'REPRENDRE' : U.icon('pause', 30) + 'PAUSE'}</button>
  <button class="btn xl grow1 dan-o" data-act="stop">${U.icon('stop', 28)}TERMINER</button>
</footer>`;
    },
    mount() { this.tick(); },
    tick() {
      const w = G.A.walk; if (!w) return;
      const c = D.walkLive(), p = G.S.cfg.profile, $ = id => document.getElementById(id);
      if (!$('tc')) return;
      $('tc').textContent = U.fmtClock(c.dur);
      $('td').innerHTML = U.num(c.dist, 2) + '<span class="unit">km</span>';
      $('tav').textContent = 'moy. ' + U.num(c.avgV, 1) + ' km/h · ' + U.num(c.avgI, 1) + ' %';
      $('ts').textContent = U.int(c.steps);
      $('tk').textContent = U.int(c.kcal) + ' kcal est.';
      const gp = D.walkGoalPct(w, c);
      if (gp != null) {
        $('gp').firstChild.style.width = (U.clamp(gp, 0, 1) * 100).toFixed(1) + '%';
        const left = w.goal.t === 'min' ? U.fmtClock(Math.max(0, w.goal.v * 60 - c.dur)) + ' restantes' : U.num(Math.max(0, w.goal.v - c.dist), 2) + ' km restants';
        $('gl1').textContent = gp >= 1 ? 'Objectif atteint ✓' : left;
        $('gl2').textContent = Math.round(gp * 100) + ' %';
      } else { $('gl1').textContent = 'Séance libre'; $('gp').style.visibility = 'hidden'; }
      const st = D.stepsOn(U.dayKey());
      $('dsv').textContent = U.int(st.v) + ' · ' + Math.round(st.v / p.stepsGoal * 100) + ' %' + (st.src === 'garmin' ? ' (total Garmin saisi)' : '');
      $('dsp').firstChild.style.width = (U.clamp(st.v / p.stepsGoal, 0, 1) * 100).toFixed(1) + '%';
    },
    acts: {
      spd(el) { D.walkSet(+el.dataset.v, G.A.walk.i); G.render(); },
      dv(el) { D.walkSet(G.A.walk.v + (+el.dataset.d), G.A.walk.i); G.render(); },
      di(el) { D.walkSet(G.A.walk.v, G.A.walk.i + (+el.dataset.d)); G.render(); },
      pause() { D.walkToggle(); G.render(); },
      stop: () => finishSheet()
    }
  };
})(window.G);
