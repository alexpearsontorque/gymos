/* GYM OS — composants partagés : calculateur de plaques, sélecteur d'exercices, éditeurs */
(function (G) {
  'use strict';
  const U = G.U, D = G.D;
  const ui = G.ui = {};

  ui.head = (title, back, right) => '<header class="bar"><button class="btn icon" data-act="go" data-to="' + (back || '#/') + '" aria-label="Retour">' + U.icon('back') + '</button><h1>' + title + '</h1><div class="grow"></div>' + (right || '') + '</header>';
  ui.stat = (lbl, val, sub, cls) => '<div class="stat ' + (cls || '') + '"><div class="lbl">' + lbl + '</div><div class="sv big">' + val + '</div>' + (sub ? '<div class="ss">' + sub + '</div>' : '') + '</div>';
  ui.trendCls = (n, goodWhenNeg) => !U.isNum(n) || Math.abs(n) < 0.05 ? '' : ((n < 0) === !!goodWhenNeg ? 'good' : 'bad');

  /* ---------- Calculateur de plaques ---------- */
  const PH = { 45: 100, 35: 88, 25: 76, 10: 58, 5: 46, 2.5: 36 };
  const plateH = p => PH[p] || U.clamp(30 + p * 1.5, 30, 100);
  ui.plateSheet = o => {
    const init = D.plates(U.isNum(o.total) ? o.total : o.bar, o.bar);
    U.openSheet({
      cls: 'wide',
      data: { bar: o.bar, side: init.list.slice() },
      render() {
        const d = this.data, per = U.sum(d.side), tot = d.bar + 2 * per;
        const pl = d.side.map((p, i) => '<button class="plate" data-act="rm" data-i="' + i + '" style="height:' + plateH(p) + '%">' + U.num(p) + '</button>');
        const sorted = G.S.cfg.smith.plates.slice().sort((a, b) => b - a);
        return U.sheetHead(o.title || 'Calculateur de plaques', 'Touchez une plaque sur la barre pour la retirer') +
          '<div class="pc-total"><span class="big">' + U.num(tot) + '</span><span class="unit">lb</span></div>' +
          '<div class="barbell"><div class="bb-side l">' + pl.slice().reverse().join('') + '</div><div class="bb-bar"></div><div class="bb-side r">' + pl.join('') + '</div></div>' +
          '<div class="center muted">Par côté : <b class="tx">' + (d.side.length ? d.side.map(x => U.num(x)).join(' + ') + ' = ' + U.num(per) : '0') + ' lb</b></div>' +
          '<div class="plate-btns">' + sorted.map(p => '<button class="btn lg" data-act="add" data-p="' + p + '">+ ' + U.num(p) + '</button>').join('') + '</div>' +
          '<div class="row"><button class="btn" data-act="bar">Barre : ' + U.num(d.bar) + ' lb</button><button class="btn" data-act="clear">Vider</button><div class="grow"></div>' +
          (o.onApply ? '<button class="btn pri lg" data-act="apply">' + U.icon('check') + 'Appliquer</button>' : '<button class="btn lg" data-act="sheet-close">Fermer</button>') + '</div>';
      },
      acts: {
        add(el) { const d = U.topSheet().data; d.side.push(+el.dataset.p); d.side.sort((a, b) => b - a); U.refreshSheet(); },
        rm(el) { U.topSheet().data.side.splice(+el.dataset.i, 1); U.refreshSheet(); },
        clear() { U.topSheet().data.side = []; U.refreshSheet(); },
        async bar() {
          const ctx = U.topSheet();
          const v = await U.numpad({ title: 'Poids effectif de la barre', value: ctx.data.bar, unit: 'lb', decimals: 1, min: 0, max: 100, hint: 'Barre Smith : souvent entre 6 et 25 lb selon le contrepoids' });
          if (U.isNum(v)) { ctx.data.bar = v; U.refreshSheet(); }
        },
        apply() { const d = U.topSheet().data; U.closeSheet(); o.onApply(d.bar + 2 * U.sum(d.side), d.bar); }
      }
    });
  };

  /* ---------- Sélecteur d'exercices (par groupe musculaire) ---------- */
  ui.exPicker = o => {
    let added = 0;
    U.openSheet({
      cls: 'wide',
      render() {
        const ex = D.exSorted(), ex7 = D.groupsLast7();
        return U.sheetHead(o.title || 'Ajouter un exercice', o.multi ? (added ? added + ' ajouté(s)' : 'Touchez pour ajouter') : '') +
          G.GROUPS.filter(g => ex.some(e => e.group === g)).map(g =>
            '<div class="pk-group"><div class="lbl">' + g + (ex7[g] ? ' · ' + ex7[g] + ' séries cette semaine' : '') + '</div><div class="wrap">' +
            ex.filter(e => e.group === g).map(e => '<button class="chip lg ' + ((o.exclude || []).includes(e.id) ? 'dim' : '') + '" data-act="pick" data-id="' + e.id + '">' + U.esc(e.name) + '</button>').join('') +
            '</div></div>').join('') +
          '<div class="row"><button class="btn" data-act="newEx">' + U.icon('plus') + 'Nouvel exercice</button><div class="grow"></div>' + (o.multi ? '<button class="btn pri" data-act="sheet-close">Terminé</button>' : '') + '</div>';
      },
      acts: {
        pick(el) { o.onPick(el.dataset.id); if (o.multi) { added++; U.toast('Ajouté'); U.refreshSheet(); } else U.closeSheet(); },
        newEx() { ui.exEditor(null, () => U.refreshSheet()); }
      }
    });
  };

  /* ---------- Éditeur d'exercice ---------- */
  ui.exEditor = (ex, onSaved) => {
    const isNew = !ex;
    const d = ex ? JSON.parse(JSON.stringify(ex)) : { id: 'ex-' + U.uid(), name: '', group: 'Pectoraux', sets: 3, reps: 10, rest: G.S.cfg.smith.restDefault, bar: null, perSide: 0, notes: '', o: G.S.exercises.length };
    U.openSheet({
      cls: 'wide',
      data: d,
      render() {
        const x = this.data, bar = D.barFor(x);
        return U.sheetHead(isNew ? 'Nouvel exercice' : 'Modifier l’exercice') +
          '<label class="fld"><span class="lbl">Nom</span><input class="inp" data-bind="name" value="' + U.esc(x.name) + '" placeholder="Ex. : Développé couché"></label>' +
          '<div class="fld"><span class="lbl">Groupe musculaire</span><div class="wrap">' + G.GROUPS.map(g => '<button class="chip ' + (x.group === g ? 'on' : '') + '" data-act="grp" data-g="' + g + '">' + g + '</button>').join('') + '</div></div>' +
          '<div class="grid3">' +
          ui.stepper('Séries', x.sets, 'sets') + ui.stepper('Répétitions', x.reps, 'reps') +
          '<div class="fld"><span class="lbl">Repos</span><div class="wrap">' + [30, 60, 90, 120, 180].map(s => '<button class="chip ' + (x.rest === s ? 'on' : '') + '" data-act="rest" data-s="' + s + '">' + s + ' s</button>').join('') + '</div></div>' +
          '</div><div class="grid2">' +
          '<button class="tile" data-act="bar"><span class="lbl">Poids effectif de la barre</span><span class="big">' + U.num(bar) + ' lb</span><span class="muted small">' + (U.isNum(x.bar) ? 'Propre à cet exercice' : 'Valeur par défaut') + '</span></button>' +
          '<button class="tile" data-act="plates"><span class="lbl">Charge de départ (plaques par côté)</span><span class="big">' + U.num(x.perSide || 0) + ' lb</span><span class="muted small">Total : ' + U.num(bar + 2 * (x.perSide || 0)) + ' lb · utilisé sans historique</span></button>' +
          '</div>' +
          '<label class="fld"><span class="lbl">Notes (facultatif)</span><textarea class="inp" rows="2" data-bind="notes" placeholder="Réglages, hauteur des crochets, prise…">' + U.esc(x.notes || '') + '</textarea></label>' +
          '<div class="row">' + (isNew ? '' : '<button class="btn dan" data-act="del">' + U.icon('trash') + 'Supprimer</button>') + '<div class="grow"></div><button class="btn" data-act="sheet-close">Annuler</button><button class="btn pri" data-act="save">' + U.icon('check') + 'Enregistrer</button></div>';
      },
      acts: {
        grp(el) { U.topSheet().data.group = el.dataset.g; U.refreshSheet(); },
        st(el) { const x = U.topSheet().data, k = el.dataset.k; x[k] = U.clamp((x[k] || 0) + (+el.dataset.d), 1, 50); U.refreshSheet(); },
        rest(el) { U.topSheet().data.rest = +el.dataset.s; U.refreshSheet(); },
        async bar() {
          const x = U.topSheet().data;
          const v = await U.numpad({ title: 'Barre pour cet exercice', value: D.barFor(x), unit: 'lb', decimals: 1, min: 0, max: 100, clearable: true, hint: '« Effacer » = utiliser la valeur par défaut' });
          if (v === 'clear') x.bar = null; else if (U.isNum(v)) x.bar = v;
          U.refreshSheet();
        },
        plates() {
          const x = U.topSheet().data, bar = D.barFor(x);
          ui.plateSheet({ title: 'Charge de départ', total: bar + 2 * (x.perSide || 0), bar, onApply: (t, b) => { if (b !== bar) x.bar = b; x.perSide = U.fix((t - b) / 2, 2); U.refreshSheet(); } });
        },
        save() {
          const x = U.topSheet().data; x.name = (x.name || '').trim();
          if (!x.name) { U.toast('Donnez un nom à l’exercice'); return; }
          G.store.put('exercises', x); U.closeSheet(); U.toast('Exercice enregistré');
          if (onSaved) onSaved(x);
        },
        async del() {
          const x = U.topSheet().data;
          if (!await U.confirm('Supprimer « ' + x.name + ' » ?', 'L’historique des séances est conservé. L’exercice sera retiré des programmes.', 'Supprimer', true)) return;
          G.store.del('exercises', x.id);
          G.S.programs.forEach(p => { if (p.ex.includes(x.id)) { p.ex = p.ex.filter(i => i !== x.id); G.store.put('programs', p); } });
          U.closeSheet(); if (onSaved) onSaved(null);
        }
      }
    });
  };
  ui.stepper = (lbl, v, k) => '<div class="fld"><span class="lbl">' + lbl + '</span><div class="stepper"><button class="btn icon" data-act="st" data-k="' + k + '" data-d="-1">' + U.icon('minus') + '</button><span class="big">' + v + '</span><button class="btn icon" data-act="st" data-k="' + k + '" data-d="1">' + U.icon('plus') + '</button></div></div>';

  /* ---------- Éditeur d'une série (séance en cours ou historique) ---------- */
  ui.setEditor = o => {
    U.openSheet({
      cls: 'narrow',
      data: { w: o.set.w, r: o.set.r, rpe: o.set.rpe || null },
      render() {
        const d = this.data;
        return U.sheetHead(o.title || 'Modifier la série') +
          '<div class="se-row"><div><div class="lbl">Poids total</div><button class="big se-v" data-act="wp">' + U.num(d.w) + ' <span class="unit">lb</span></button></div>' +
          '<div><div class="lbl">Répétitions</div><button class="big se-v" data-act="rp">' + d.r + '</button></div></div>' +
          '<div class="adj6">' + [-10, -5, -2.5, 2.5, 5, 10].map(x => '<button class="btn" data-act="dw" data-d="' + x + '">' + (x > 0 ? '+' : '−') + U.num(Math.abs(x)) + '</button>').join('') + '</div>' +
          '<div class="row"><button class="btn grow" data-act="dr" data-d="-1">− 1 rép.</button><button class="btn grow" data-act="dr" data-d="1">+ 1 rép.</button></div>' +
          '<div class="fld"><span class="lbl">Difficulté ressentie (RPE, facultatif)</span><div class="wrap">' + [6, 7, 8, 9, 10].map(v => '<button class="chip ' + (d.rpe === v ? 'on' : '') + '" data-act="rpe" data-v="' + v + '">' + v + '</button>').join('') + '</div></div>' +
          '<div class="row">' + (o.onDelete ? '<button class="btn dan" data-act="del">' + U.icon('trash') + 'Supprimer</button>' : '') + '<div class="grow"></div><button class="btn pri" data-act="ok">' + U.icon('check') + 'Enregistrer</button></div>';
      },
      acts: {
        dw(el) { const d = U.topSheet().data; d.w = Math.max(0, U.fix(d.w + (+el.dataset.d), 2)); U.refreshSheet(); },
        dr(el) { const d = U.topSheet().data; d.r = U.clamp(d.r + (+el.dataset.d), 0, 100); U.refreshSheet(); },
        rpe(el) { const d = U.topSheet().data, v = +el.dataset.v; d.rpe = d.rpe === v ? null : v; U.refreshSheet(); },
        async wp() { const d = U.topSheet().data; const v = await U.numpad({ title: 'Poids total', value: d.w, unit: 'lb', decimals: 2, min: 0, max: 1500 }); if (U.isNum(v)) { d.w = v; U.refreshSheet(); } },
        async rp() { const d = U.topSheet().data; const v = await U.numpad({ title: 'Répétitions', value: d.r, min: 0, max: 100 }); if (U.isNum(v)) { d.r = Math.round(v); U.refreshSheet(); } },
        ok() { const d = U.topSheet().data; U.closeSheet(); o.onSave(d); },
        async del() { if (await U.confirm('Supprimer cette série ?', null, 'Supprimer', true)) { U.closeSheet(); o.onDelete(); } }
      }
    });
  };
})(window.G);
