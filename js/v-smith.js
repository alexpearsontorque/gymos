/* GYM OS — Module Smith Machine : choix du programme, séance en cours, bibliothèques */
(function (G) {
  'use strict';
  const U = G.U, D = G.D, ui = G.ui;
  G.views = G.views || {};

  async function startWith(programId) {
    const A = G.A;
    if (A.workout) {
      const has = A.workout.ex.some(x => x.sets.length);
      if (has) {
        if (!await U.confirm('Une séance est déjà en cours', 'Elle sera terminée et enregistrée avant de commencer la nouvelle.', 'Terminer et commencer')) return;
        D.finishWorkout();
      } else A.workout = null;
    }
    D.startWorkout(programId);
    G.go('#/smith/run');
    if (!programId) setTimeout(() => G.views.smithRun.acts.addEx(), 80);
  }

  /* ---------- Choix de la séance ---------- */
  G.views.smith = {
    cls: 'v-smith',
    render() {
      const S = G.S, g7 = D.groupsLast7(), gl = D.groupLastDate();
      const lastByProg = {}; S.workouts.forEach(w => { if (w.programId && (!lastByProg[w.programId] || w.start > lastByProg[w.programId])) lastByProg[w.programId] = w.start; });
      const progs = S.programs.slice().sort((a, b) => a.o - b.o);
      const maxSets = Math.max(1, Math.max.apply(null, Object.values(g7).concat([0])));
      return ui.head('Smith Machine', '#/', '<button class="btn" data-act="go" data-to="#/exercises">' + U.icon('list') + 'Exercices</button><button class="btn" data-act="go" data-to="#/programs">' + U.icon('edit') + 'Programmes</button><button class="btn" data-act="calc">' + U.icon('calc') + 'Plaques</button>') +
        (G.A.workout ? '<button class="banner" data-act="go" data-to="#/smith/run">' + U.icon('play') + '<b>Séance en cours : ' + U.esc(G.A.workout.name) + '</b><span class="grow"></span>Reprendre' + U.icon('next') + '</button>' : '') +
        `<section class="split">
          <div class="prog-grid scroll">
            ${progs.map(p => {
              const names = p.ex.map(id => (D.exById(id) || {}).name).filter(Boolean);
              return '<button class="card tap pcard" data-act="start" data-id="' + p.id + '"><div class="lbl">' + (lastByProg[p.id] ? 'Dernière : ' + U.relDay(lastByProg[p.id]) : 'Jamais effectué') + '</div><h3>' + U.esc(p.name) + '</h3><div class="muted small">' + (names.length ? U.esc(names.join(' · ')) : 'Aucun exercice') + '</div><div class="pc-go">' + names.length + ' exercices' + U.icon('play', 20) + '</div></button>';
            }).join('')}
            <button class="card tap pcard free" data-act="start" data-id=""><div class="lbl">Sans programme</div><h3>Séance libre</h3><div class="muted small">Choisissez les exercices au fur et à mesure</div><div class="pc-go">Commencer${U.icon('play', 20)}</div></button>
          </div>
          <aside class="card side7">
            <div class="lbl">Groupes musculaires · 7 derniers jours</div>
            <div class="g7">${G.GROUPS.map(g => '<div class="g7r"><span>' + g + '</span><div class="g7b">' + U.prog((g7[g] || 0) / maxSets, g7[g] ? '' : 'off') + '</div><b>' + (g7[g] || 0) + '</b><small class="muted">' + (gl[g] ? U.relDay(gl[g]) : '—') + '</small></div>').join('')}</div>
            <div class="muted small">Nombre de séries effectuées par groupe.</div>
          </aside>
        </section>`;
    },
    acts: {
      start: el => startWith(el.dataset.id || null),
      calc: () => ui.plateSheet({ total: G.S.cfg.smith.bar, bar: G.S.cfg.smith.bar })
    }
  };

  /* ---------- Séance en cours ---------- */
  function restHTML(w) {
    const left = Math.max(0, (w.rest.end - Date.now()) / 1000), x = D.curEx(), tot = (w.rest.end - w.rest.start) / 1000;
    const next = x ? (x.sets.length < x.tSets ? 'Série ' + (x.sets.length + 1) + ' : ' + U.num(x.cur.w) + ' lb × ' + x.cur.r : 'Séries prévues terminées') : '';
    return '<div class="rest-ov" id="rest"><div class="lbl">Repos</div>' +
      '<div class="rest-ring">' + U.ring(1 - left / tot, 380, 16).replace('class="ring"', 'class="ring" id="rring"') + '<div class="ring-c"><div class="rest-t big" id="rt">' + U.fmtClock(Math.ceil(left)) + '</div></div></div>' +
      '<div class="muted">' + U.esc(x ? x.name : '') + ' · ' + next + '</div>' +
      '<div class="row">' + [30, 60, 90, 120].map(s => '<button class="btn lg ' + (Math.round(tot) === s ? 'ac' : '') + '" data-act="restSet" data-s="' + s + '">' + s + ' s</button>').join('') + '<button class="btn lg" data-act="restAdd">+15 s</button></div>' +
      '<button class="btn pri xl wide" data-act="restSkip">Passer le repos' + U.icon('next') + '</button></div>';
  }

  G.views.smithRun = {
    cls: 'v-run',
    render() {
      const w = G.A.workout;
      if (!w) { setTimeout(() => G.go('#/smith'), 0); return ''; }
      const x = D.curEx();
      const strip = '<div class="ex-strip">' + w.ex.map((e, i) => '<button class="chip lg ' + (i === w.idx ? 'on' : '') + (e.sets.length >= e.tSets ? ' done' : '') + '" data-act="selEx" data-i="' + i + '">' + U.esc(e.name) + '<small>' + e.sets.length + '/' + e.tSets + '</small></button>').join('') +
        '<button class="chip lg add" data-act="addEx">' + U.icon('plus', 20) + 'Ajouter</button></div>';
      const top = '<header class="bar"><button class="btn icon" data-act="go" data-to="#/" aria-label="Tableau de bord">' + U.icon('back') + '</button><div><div class="lbl">Séance · Smith Machine</div><h1>' + U.esc(w.name) + '</h1></div><div class="grow"></div>' +
        '<div class="elapsed"><div class="lbl">Temps écoulé</div><div class="big" id="el">' + U.fmtClock((Date.now() - w.start) / 1000) + '</div></div><button class="btn lg" data-act="finish">' + U.icon('stop') + 'Terminer</button></header>';
      if (!x) return top + strip + '<div class="empty-big"><p>Aucun exercice dans cette séance.</p><button class="btn pri xl" data-act="addEx">' + U.icon('plus') + 'Ajouter un exercice</button></div>';

      const best = D.bestFor(x.exId, w.start), maxW = D.maxWeightFor(x.exId);
      const setNo = x.sets.length + 1, doneAll = x.sets.length >= x.tSets;
      const vol = U.sum(w.ex.map(e => U.sum(e.sets.map(s => s.w * s.r))));
      const L = x.last;
      return top + strip + `
<section class="run-grid">
  <div class="card run-main">
    <div class="row between"><div class="ex-name">${U.esc(x.name)}</div><button class="btn icon" data-act="exMenu" aria-label="Options">${U.icon('more')}</button></div>
    <div class="setno">${doneAll ? '<span class="good">Séries prévues terminées ✓</span> · série supplémentaire ' + setNo : 'SÉRIE <b>' + setNo + '</b> / ' + x.tSets}<span class="muted"> · objectif ${x.tReps} rép. · repos ${x.rest || G.S.cfg.smith.restDefault} s</span></div>
    <div class="run-nums">
      <div class="numblk">
        <div class="lbl">Poids total</div>
        <button class="huge big" data-act="plates">${U.num(x.cur.w)}<span class="unit">lb</span></button>
        <div class="plates-txt">${U.esc(D.platesTxt(x.cur.w, x.bar))}</div>
        <div class="adj6">${[-10, -5, -2.5, 2.5, 5, 10].map(d => '<button class="btn lg" data-act="dw" data-d="' + d + '">' + (d > 0 ? '+' : '−') + U.num(Math.abs(d)) + '</button>').join('')}</div>
      </div>
      <div class="numblk reps">
        <div class="lbl">Répétitions</div>
        <button class="huge big" data-act="repsPad">${x.cur.r}</button>
        <div class="plates-txt">&nbsp;</div>
        <div class="adj2"><button class="btn lg" data-act="dr" data-d="-1">${U.icon('minus')}</button><button class="btn lg" data-act="dr" data-d="1">${U.icon('plus')}</button></div>
      </div>
    </div>
    <div class="rpe-row"><span class="lbl">Difficulté (facultatif)</span>${[6, 7, 8, 9, 10].map(v => '<button class="chip ' + (w.rpe === v ? 'on' : '') + '" data-act="rpe" data-v="' + v + '">' + v + '</button>').join('')}</div>
  </div>
  <aside class="col run-side">
    <div class="card">
      <div class="lbl">Dernière séance${L ? ' · ' + U.relDay(L.date) : ''}</div>
      <div class="lastsets">${L ? L.sets.map((s, i) => '<span class="' + (i === x.sets.length ? 'nx' : '') + '">' + U.num(s.w) + ' × ' + s.r + '</span>').join('') : '<span class="muted">Première fois</span>'}</div>
    </div>
    <div class="card">
      <div class="row between"><span class="lbl">Record personnel</span>${U.icon('trophy', 18)}</div>
      ${best ? '<div class="big md">' + U.num(best.w) + ' <span class="unit">lb × ' + best.r + '</span></div><div class="muted small">1RM estimé ' + U.num(best.e, 0) + ' lb · max ' + U.num(maxW) + ' lb · ' + U.dateShort(best.date) + '</div>' : '<div class="muted small">Aucun record antérieur</div>'}
    </div>
    <div class="card grow1">
      <div class="row between"><span class="lbl">Aujourd'hui</span><span class="muted small">Volume ${U.int(vol)} lb</span></div>
      <div class="todaysets scroll">${x.sets.length ? x.sets.map((s, i) => '<button class="tset" data-act="editSet" data-i="' + i + '"><span class="muted">' + (i + 1) + '</span><b>' + U.num(s.w) + ' × ' + s.r + '</b>' + (s.rpe ? '<small>RPE ' + s.rpe + '</small>' : '') + (s.pr ? '<span class="prtag">' + U.icon('trophy', 14) + 'Record</span>' : '') + '</button>').join('') : '<div class="muted small">Aucune série validée</div>'}</div>
    </div>
  </aside>
</section>
<footer class="run-actions">
  <button class="btn pri xl grow2" data-act="validate">${U.icon('check', 30)}VALIDER LA SÉRIE</button>
  <button class="btn xl grow1" data-act="nextEx">EXERCICE SUIVANT${U.icon('next')}</button>
</footer>
${w.rest ? restHTML(w) : ''}`;
    },
    tick() {
      const w = G.A.workout; if (!w) return;
      const el = document.getElementById('el'); if (el) el.textContent = U.fmtClock((Date.now() - w.start) / 1000);
      if (w.rest) {
        const left = (w.rest.end - Date.now()) / 1000;
        const rt = document.getElementById('rt');
        if (!rt) { G.render(); return; }
        rt.textContent = U.fmtClock(Math.ceil(Math.max(0, left)));
        const rr = document.querySelector('#rring .rf');
        if (rr) { const c = +rr.getAttribute('stroke-dasharray'), tot = (w.rest.end - w.rest.start) / 1000; rr.setAttribute('stroke-dashoffset', (c * U.clamp(left / tot, 0, 1)).toFixed(1)); }
      }
    },
    acts: {
      dw(el) { const x = D.curEx(); x.cur.w = Math.max(0, U.fix(x.cur.w + (+el.dataset.d), 2)); G.store.saveActive(); G.render(); },
      dr(el) { const x = D.curEx(); x.cur.r = U.clamp(x.cur.r + (+el.dataset.d), 0, 100); G.store.saveActive(); G.render(); },
      rpe(el) { const w = G.A.workout, v = +el.dataset.v; w.rpe = w.rpe === v ? null : v; G.store.saveActive(); G.render(); },
      async repsPad() { const x = D.curEx(); const v = await U.numpad({ title: 'Répétitions', value: x.cur.r, min: 0, max: 100 }); if (U.isNum(v)) { x.cur.r = Math.round(v); G.store.saveActive(); G.render(); } },
      plates() {
        const x = D.curEx();
        ui.plateSheet({ title: x.name, total: x.cur.w, bar: x.bar, onApply: (t, b) => { x.cur.w = U.fix(t, 2); x.bar = b; G.store.saveActive(); G.render(); } });
      },
      validate() {
        const s = D.validateSet(); if (!s) return;
        U.unlockAudio();
        if (s.pr) U.toast('Nouveau record personnel : ' + U.num(s.w) + ' lb × ' + s.r);
        G.render();
      },
      restSet(el) { const r = G.A.workout.rest; r.end = r.start + (+el.dataset.s) * 1000; if (r.end <= Date.now()) G.A.workout.rest = null; G.store.saveActive(); G.render(); },
      restAdd() { G.A.workout.rest.end += 15000; G.store.saveActive(); G.render(); },
      restSkip() { G.A.workout.rest = null; G.store.saveActive(); G.render(); },
      selEx(el) { G.A.workout.idx = +el.dataset.i; G.store.saveActive(); G.render(); },
      nextEx() {
        const w = G.A.workout;
        if (w.idx < w.ex.length - 1) { w.idx++; G.store.saveActive(); G.render(); }
        else U.toast('Dernier exercice : ajoutez-en un ou touchez Terminer');
      },
      addEx() {
        const w = G.A.workout;
        ui.exPicker({ exclude: w.ex.map(e => e.exId), onPick: id => { const e = D.makeSessEx(id); if (!e) return; w.ex.push(e); w.idx = w.ex.length - 1; G.store.saveActive(); G.render(); } });
      },
      editSet(el) {
        const x = D.curEx(), i = +el.dataset.i, s = x.sets[i];
        ui.setEditor({ title: 'Série ' + (i + 1) + ' · ' + x.name, set: s,
          onSave: d => { s.w = d.w; s.r = d.r; if (d.rpe) s.rpe = d.rpe; else delete s.rpe; G.store.saveActive(); G.render(); },
          onDelete: () => { x.sets.splice(i, 1); G.store.saveActive(); G.render(); } });
      },
      exMenu() {
        const w = G.A.workout, x = D.curEx();
        U.openSheet({
          cls: 'narrow',
          data: { note: x.note || '' },
          render() {
            return U.sheetHead(U.esc(x.name)) +
              '<label class="fld"><span class="lbl">Note pour cette séance</span><textarea class="inp" rows="3" data-bind="note" placeholder="Sensations, réglages…">' + U.esc(this.data.note) + '</textarea></label>' +
              '<button class="btn pri" data-act="saveNote">' + U.icon('check') + 'Enregistrer la note</button>' +
              '<button class="btn" data-act="mv" data-d="-1">' + U.icon('up') + 'Déplacer plus tôt</button><button class="btn" data-act="mv" data-d="1">' + U.icon('down') + 'Déplacer plus tard</button>' +
              '<button class="btn dan" data-act="rm">' + U.icon('trash') + 'Retirer de la séance</button>';
          },
          acts: {
            saveNote() { x.note = U.topSheet().data.note; G.store.saveActive(); U.closeSheet(); U.toast('Note enregistrée'); },
            mv(el) { const j = w.idx + (+el.dataset.d); if (j < 0 || j >= w.ex.length) return; w.ex.splice(j, 0, w.ex.splice(w.idx, 1)[0]); w.idx = j; G.store.saveActive(); U.closeSheet(); G.render(); },
            async rm() {
              if (x.sets.length && !await U.confirm('Retirer « ' + x.name + ' » ?', x.sets.length + ' série(s) validée(s) seront perdues.', 'Retirer', true)) return;
              w.ex.splice(w.idx, 1); w.idx = Math.max(0, Math.min(w.idx, w.ex.length - 1)); G.store.saveActive(); U.closeSheet(); G.render();
            }
          }
        });
      },
      async finish() {
        const w = G.A.workout, n = U.sum(w.ex.map(e => e.sets.length));
        if (!n) {
          if (await U.confirm('Abandonner la séance ?', 'Aucune série n’a été validée : rien ne sera enregistré.', 'Abandonner', true)) { G.A.workout = null; G.store.saveActive(); G.go('#/'); }
          return;
        }
        if (!await U.confirm('Terminer la séance ?', n + ' séries validées. La séance sera enregistrée.', 'Terminer et enregistrer')) return;
        const prsBefore = D.allPRs().length;
        const rec = D.finishWorkout();
        if (!rec) { G.go('#/'); return; }
        const newPR = D.allPRs().length - prsBefore;
        G.go('#/');
        setTimeout(() => U.openSheet({
          cls: 'narrow',
          render: () => U.sheetHead('Séance enregistrée', U.esc(rec.name)) +
            '<div class="grid2">' + ui.stat('Durée', U.fmtHM(D.durMin(rec))) + ui.stat('Volume', U.int(rec.vol) + ' <span class="unit">lb</span>') + ui.stat('Séries', D.setsCount(rec)) + ui.stat('Records', newPR, null, newPR ? 'accent' : '') + '</div>' +
            '<button class="btn pri lg" data-act="sheet-close">Fermer</button>'
        }), 60);
      }
    }
  };

  /* ---------- Bibliothèque d'exercices ---------- */
  G.views.exercises = {
    render() {
      const ex = D.exSorted();
      return ui.head('Exercices', '#/smith', '<button class="btn pri" data-act="add">' + U.icon('plus') + 'Nouvel exercice</button>') +
        '<div class="scroll col">' + G.GROUPS.filter(g => ex.some(e => e.group === g)).map(g =>
          '<div class="card"><div class="lbl">' + g + '</div><div class="list">' + ex.filter(e => e.group === g).map(e => {
            const best = D.bestFor(e.id);
            return '<div class="li"><button class="li-main" data-act="edit" data-id="' + e.id + '"><b>' + U.esc(e.name) + '</b><span class="muted small">' + e.sets + ' × ' + e.reps + ' · repos ' + e.rest + ' s · barre ' + U.num(D.barFor(e)) + ' lb' + (best ? ' · record ' + U.num(best.w) + ' × ' + best.r : '') + '</span></button>' +
              '<button class="btn icon" data-act="mv" data-id="' + e.id + '" data-d="-1">' + U.icon('up') + '</button><button class="btn icon" data-act="mv" data-id="' + e.id + '" data-d="1">' + U.icon('down') + '</button></div>';
          }).join('') + '</div></div>').join('') + '</div>';
    },
    acts: {
      add: () => ui.exEditor(null, () => G.render()),
      edit: el => ui.exEditor(D.exById(el.dataset.id), () => G.render()),
      mv(el) {
        const e = D.exById(el.dataset.id), same = D.exSorted().filter(x => x.group === e.group);
        const i = same.indexOf(e), j = i + (+el.dataset.d); if (j < 0 || j >= same.length) return;
        same.splice(j, 0, same.splice(i, 1)[0]);
        same.forEach((x, k) => { if (x.o !== k) { x.o = k; G.store.put('exercises', x); } });
        G.render();
      }
    }
  };

  /* ---------- Programmes ---------- */
  function progEditor(p) {
    const isNew = !p;
    const d = p ? JSON.parse(JSON.stringify(p)) : { id: 'pg-' + U.uid(), name: '', ex: [], o: G.S.programs.length };
    U.openSheet({
      cls: 'wide', data: d,
      render() {
        const x = this.data;
        return U.sheetHead(isNew ? 'Nouveau programme' : 'Modifier le programme') +
          '<label class="fld"><span class="lbl">Nom</span><input class="inp" data-bind="name" value="' + U.esc(x.name) + '" placeholder="Ex. : Pectoraux et triceps"></label>' +
          '<div class="lbl">Exercices (dans l’ordre)</div><div class="list">' + (x.ex.length ? x.ex.map((id, i) => {
            const e = D.exById(id); if (!e) return '';
            return '<div class="li"><span class="li-n">' + (i + 1) + '</span><div class="li-main"><b>' + U.esc(e.name) + '</b><span class="muted small">' + e.group + ' · ' + e.sets + ' × ' + e.reps + '</span></div>' +
              '<button class="btn icon" data-act="mv" data-i="' + i + '" data-d="-1">' + U.icon('up') + '</button><button class="btn icon" data-act="mv" data-i="' + i + '" data-d="1">' + U.icon('down') + '</button><button class="btn icon dan" data-act="rm" data-i="' + i + '">' + U.icon('close') + '</button></div>';
          }).join('') : '<div class="muted">Aucun exercice</div>') + '</div>' +
          '<button class="btn" data-act="addEx">' + U.icon('plus') + 'Ajouter des exercices</button>' +
          '<div class="row">' + (isNew ? '' : '<button class="btn dan" data-act="del">' + U.icon('trash') + 'Supprimer</button>') + '<div class="grow"></div><button class="btn" data-act="sheet-close">Annuler</button><button class="btn pri" data-act="save">' + U.icon('check') + 'Enregistrer</button></div>';
      },
      acts: {
        mv(el) { const a = U.topSheet().data.ex, i = +el.dataset.i, j = i + (+el.dataset.d); if (j < 0 || j >= a.length) return; a.splice(j, 0, a.splice(i, 1)[0]); U.refreshSheet(); },
        rm(el) { U.topSheet().data.ex.splice(+el.dataset.i, 1); U.refreshSheet(); },
        addEx() { const x = U.topSheet().data; ui.exPicker({ multi: true, onPick: id => x.ex.push(id) }); },
        save() { const x = U.topSheet().data; x.name = (x.name || '').trim(); if (!x.name) { U.toast('Donnez un nom au programme'); return; } G.store.put('programs', x); U.closeSheet(); G.render(); U.toast('Programme enregistré'); },
        async del() { const x = U.topSheet().data; if (!await U.confirm('Supprimer « ' + x.name + ' » ?', 'Les séances passées sont conservées.', 'Supprimer', true)) return; G.store.del('programs', x.id); U.closeSheet(); G.render(); }
      }
    });
  }
  G.views.programs = {
    render() {
      const ps = G.S.programs.slice().sort((a, b) => a.o - b.o);
      return ui.head('Programmes', '#/smith', '<button class="btn pri" data-act="add">' + U.icon('plus') + 'Nouveau programme</button>') +
        '<div class="scroll col"><div class="card"><div class="list">' + ps.map((p, i) => '<div class="li"><button class="li-main" data-act="edit" data-id="' + p.id + '"><b>' + U.esc(p.name) + '</b><span class="muted small">' + U.esc(p.ex.map(id => (D.exById(id) || {}).name).filter(Boolean).join(' · ') || 'Aucun exercice') + '</span></button>' +
          '<button class="btn icon" data-act="mv" data-i="' + i + '" data-d="-1">' + U.icon('up') + '</button><button class="btn icon" data-act="mv" data-i="' + i + '" data-d="1">' + U.icon('down') + '</button></div>').join('') + '</div></div></div>';
    },
    acts: {
      add: () => progEditor(null),
      edit: el => progEditor(G.S.programs.find(p => p.id === el.dataset.id)),
      mv(el) {
        const ps = G.S.programs.slice().sort((a, b) => a.o - b.o), i = +el.dataset.i, j = i + (+el.dataset.d);
        if (j < 0 || j >= ps.length) return;
        ps.splice(j, 0, ps.splice(i, 1)[0]); ps.forEach((p, k) => { if (p.o !== k) { p.o = k; G.store.put('programs', p); } }); G.render();
      }
    }
  };
})(window.G);
