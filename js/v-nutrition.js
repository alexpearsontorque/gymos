/* GYM OS — Module nutrition : journal rapide (grammes), favoris, repas récurrents, eau */
(function (G) {
  'use strict';
  const U = G.U, D = G.D, ui = G.ui;
  G.views = G.views || {};
  let day = null, tab = 'foods';

  function gramsSheet(food, onDone, initial) {
    U.openSheet({
      cls: 'narrow', data: { g: initial || 100 },
      render() {
        const g = this.data.g, m = D.macro(food, g);
        return U.sheetHead(U.esc(food.name), (food.state ? 'Pesé ' + food.state + ' · ' : '') + 'pour 100 g : ' + U.int(food.kcal) + ' kcal, P ' + U.num(food.p, 1) + ' g') +
          '<button class="np-val big" data-act="pad">' + U.int(g) + '<span class="unit">g</span></button>' +
          '<div class="wrap center">' + [50, 100, 150, 200, 250, 300].map(v => '<button class="chip lg ' + (g === v ? 'on' : '') + '" data-act="set" data-v="' + v + '">' + v + ' g</button>').join('') + '</div>' +
          '<div class="adj4">' + [-25, -5, 5, 25].map(d => '<button class="btn lg" data-act="adj" data-d="' + d + '">' + (d > 0 ? '+' : '−') + Math.abs(d) + '</button>').join('') + '</div>' +
          '<div class="macros4">' + ui.stat('kcal', U.int(m.kcal)) + ui.stat('Prot.', U.num(m.p, 1)) + ui.stat('Gluc.', U.num(m.c, 1)) + ui.stat('Lip.', U.num(m.f, 1)) + '</div>' +
          '<button class="btn pri xl" data-act="ok">' + U.icon('check') + (onDone ? 'Valider' : 'Ajouter au journal') + '</button>';
      },
      acts: {
        set(el) { U.topSheet().data.g = +el.dataset.v; U.refreshSheet(); },
        adj(el) { const d = U.topSheet().data; d.g = Math.max(1, d.g + (+el.dataset.d)); U.refreshSheet(); },
        async pad() { const d = U.topSheet().data; const v = await U.numpad({ title: 'Quantité', value: d.g, unit: 'g', min: 1, max: 5000 }); if (U.isNum(v)) { d.g = Math.round(v); U.refreshSheet(); } },
        ok() {
          const g = U.topSheet().data.g; U.closeSheet();
          if (onDone) onDone(g); else { D.logFood(day, food, g); U.toast(food.name + ' · ' + g + ' g ajouté'); G.render(); }
        }
      }
    });
  }

  function macroBar(lbl, v, goal, unit) {
    return '<div class="mbar"><div class="row between"><span class="lbl">' + lbl + '</span><span><b>' + U.int(v) + '</b><span class="muted"> / ' + U.int(goal) + ' ' + unit + '</span></span></div>' + U.prog(goal ? v / goal : 0, v > goal * 1.05 ? 'over' : '') + '</div>';
  }

  G.views.nutrition = {
    cls: 'v-nut',
    render() {
      const today = U.dayKey(); if (!day) day = today;
      const t = D.dayTotals(day), g = G.S.cfg.nut, log = D.dayLog(day);
      const foods = G.S.foods.slice().sort((a, b) => (b.fav - a.fav) || (a.o - b.o) || a.name.localeCompare(b.name));
      const meals = G.S.meals.slice().sort((a, b) => a.o - b.o);
      const glasses = Math.round(t.water / 250);
      return ui.head('Nutrition', '#/', '<button class="btn" data-act="go" data-to="#/foods">' + U.icon('list') + 'Aliments</button><button class="btn" data-act="go" data-to="#/meals">' + U.icon('food') + 'Repas</button>') +
        `<div class="daynav"><button class="btn icon" data-act="dd" data-d="-1">${U.icon('prev')}</button><b>${day === today ? "Aujourd'hui" : U.cap(U.dateLong(U.parseDay(day)))}</b><button class="btn icon" data-act="dd" data-d="1" ${day >= today ? 'disabled' : ''}>${U.icon('next')}</button></div>
<section class="ngrid">
  <div class="col">
    <div class="card">
      <div class="row between"><span class="lbl">Calories</span><span class="muted small">${t.kcal <= g.kcal ? U.int(g.kcal - t.kcal) + ' restantes' : U.int(t.kcal - g.kcal) + ' au-dessus'}</span></div>
      <div class="big kcal">${U.int(t.kcal)}<span class="unit">/ ${U.int(g.kcal)} kcal</span></div>
      ${U.prog(t.kcal / g.kcal, t.kcal > g.kcal * 1.05 ? 'over' : '')}
      ${macroBar('Protéines', t.p, g.p, 'g')}${macroBar('Glucides', t.c, g.c, 'g')}${macroBar('Lipides', t.f, g.f, 'g')}
    </div>
    <div class="card">
      <div class="row between"><span class="lbl">Eau</span><span><b class="big sm">${U.num(t.water / 1000, 2)}</b><span class="muted"> / ${U.num(g.water / 1000, 1)} L</span></span></div>
      <div class="glasses">${Array.from({ length: Math.max(Math.ceil(g.water / 250), glasses) }, (_, i) => '<i class="' + (i < glasses ? 'on' : '') + '">' + U.icon('drop', 18) + '</i>').join('')}</div>
      <div class="adj3"><button class="btn lg" data-act="water" data-ml="-250">− 250</button><button class="btn lg ac" data-act="water" data-ml="250">+ 250 ml</button><button class="btn lg ac" data-act="water" data-ml="500">+ 500 ml</button></div>
    </div>
  </div>
  <div class="card col nfav">
    <div class="row"><button class="chip ${tab === 'foods' ? 'on' : ''}" data-act="tab" data-t="foods">Aliments favoris</button><button class="chip ${tab === 'meals' ? 'on' : ''}" data-act="tab" data-t="meals">Repas récurrents</button></div>
    <div class="tiles scroll">${tab === 'foods'
      ? foods.filter(f => f.fav).map(f => '<button class="ftile" data-act="food" data-id="' + f.id + '"><b>' + U.esc(f.name) + '</b><span class="muted small">' + (f.state ? '<em class="st ' + f.state + '">' + f.state + '</em>' : '') + U.int(f.kcal) + ' kcal · P ' + U.num(f.p, 0) + '</span></button>').join('') + '<button class="ftile add" data-act="go" data-to="#/foods">' + U.icon('plus') + 'Gérer</button>'
      : (meals.map(m => { const k = U.sum(m.items.map(i => { const f = D.foodById(i.foodId); return f ? D.macro(f, i.g).kcal : 0; })); return '<button class="ftile meal" data-act="meal" data-id="' + m.id + '"><b>' + U.esc(m.name) + '</b><span class="muted small">' + m.items.length + ' aliments · ' + U.int(k) + ' kcal</span><span class="ac small">Ajouter en 1 clic</span></button>'; }).join('') || '<div class="muted">Aucun repas. Composez votre journée puis « Enregistrer comme repas ».</div>')}</div>
  </div>
  <div class="card col njournal">
    <div class="row between"><span class="lbl">Journal · ${log.length} entrée(s)</span>${log.length ? '<button class="btn sm" data-act="asMeal">' + U.icon('star', 18) + 'Enregistrer comme repas</button>' : ''}</div>
    <div class="list scroll">${log.map(e => '<button class="li li-main" data-act="entry" data-id="' + e.id + '"><span class="li-t">' + U.timeHM(e.ts) + '</span><div class="grow"><b>' + U.esc(e.name) + '</b><span class="muted small">' + U.int(e.g) + ' g · P ' + U.num(e.p, 1) + ' · G ' + U.num(e.c, 1) + ' · L ' + U.num(e.f, 1) + '</span></div><b>' + U.int(e.kcal) + '</b></button>').join('') || '<div class="muted">Rien d’enregistré pour cette journée.</div>'}</div>
  </div>
</section>`;
    },
    acts: {
      dd(el) { const n = U.shiftDay(day, +el.dataset.d); if (n > U.dayKey()) return; day = n; G.render(); },
      tab(el) { tab = el.dataset.t; G.render(); },
      water(el) { D.addWater(day, +el.dataset.ml); G.render(); },
      food(el) { gramsSheet(D.foodById(el.dataset.id)); },
      meal(el) {
        const m = G.S.meals.find(x => x.id === el.dataset.id);
        let n = 0; m.items.forEach(i => { const f = D.foodById(i.foodId); if (f) { D.logFood(day, f, i.g); n++; } });
        U.toast(m.name + ' ajouté (' + n + ' aliments)'); G.render();
      },
      entry(el) {
        const e = G.S.foodLog.find(x => x.id === el.dataset.id), f = D.foodById(e.foodId);
        U.openSheet({ cls: 'narrow', render: () => U.sheetHead(U.esc(e.name), U.int(e.g) + ' g · ' + U.int(e.kcal) + ' kcal') +
          (f ? '<button class="btn lg" data-act="qty">' + U.icon('edit') + 'Modifier la quantité</button>' : '') + '<button class="btn lg dan" data-act="del">' + U.icon('trash') + 'Supprimer</button>',
          acts: {
            qty() { U.closeSheet(); gramsSheet(f, g => { const m = D.macro(f, g); Object.assign(e, { g, kcal: U.fix(m.kcal, 1), p: U.fix(m.p, 1), c: U.fix(m.c, 1), f: U.fix(m.f, 1) }); G.store.put('foodLog', e); G.render(); }, e.g); },
            async del() { if (await U.confirm('Supprimer cette entrée ?', null, 'Supprimer', true)) { G.store.del('foodLog', e.id); U.closeSheet(); G.render(); } }
          } });
      },
      async asMeal() {
        const name = await U.prompt('Nom du repas', '', 'Ex. : Dîner poulet-riz');
        if (!name) return;
        G.store.put('meals', { id: 'ml-' + U.uid(), name, items: D.dayLog(day).filter(e => D.foodById(e.foodId)).map(e => ({ foodId: e.foodId, g: e.g })), o: G.S.meals.length });
        tab = 'meals'; U.toast('Repas « ' + name + ' » enregistré'); G.render();
      }
    }
  };

  /* ---------- Bibliothèque d'aliments (valeurs par 100 g) ---------- */
  function foodEditor(f) {
    const isNew = !f;
    const d = f ? JSON.parse(JSON.stringify(f)) : { id: 'fd-' + U.uid(), name: '', state: '', kcal: 0, p: 0, c: 0, f: 0, fav: true, o: G.S.foods.length };
    const F = [['kcal', 'Calories', 'kcal', 0], ['p', 'Protéines', 'g', 1], ['c', 'Glucides', 'g', 1], ['f', 'Lipides', 'g', 1]];
    U.openSheet({
      cls: 'wide', data: d,
      render() {
        const x = this.data;
        return U.sheetHead(isNew ? 'Nouvel aliment' : 'Modifier l’aliment', 'Valeurs nutritionnelles pour 100 g') +
          '<label class="fld"><span class="lbl">Nom</span><input class="inp" data-bind="name" value="' + U.esc(x.name) + '" placeholder="Ex. : Poitrine de poulet"></label>' +
          '<div class="fld"><span class="lbl">État lors de la pesée</span><div class="wrap">' + [['cru', 'Cru'], ['cuit', 'Cuit'], ['', 'Non applicable']].map(s => '<button class="chip ' + (x.state === s[0] ? 'on' : '') + '" data-act="st" data-s="' + s[0] + '">' + s[1] + '</button>').join('') + '</div></div>' +
          '<div class="grid4">' + F.map(k => '<button class="tile" data-act="num" data-k="' + k[0] + '" data-l="' + k[1] + '" data-u="' + k[2] + '" data-dec="' + k[3] + '"><span class="lbl">' + k[1] + '</span><span class="big">' + U.num(x[k[0]], k[3]) + '</span><span class="muted small">' + k[2] + ' / 100 g</span></button>').join('') + '</div>' +
          '<button class="chip lg ' + (x.fav ? 'on' : '') + '" data-act="fav">' + U.icon('star', 18) + 'Afficher dans les favoris</button>' +
          '<div class="row">' + (isNew ? '' : '<button class="btn dan" data-act="del">' + U.icon('trash') + 'Supprimer</button>') + '<div class="grow"></div><button class="btn" data-act="sheet-close">Annuler</button><button class="btn pri" data-act="save">' + U.icon('check') + 'Enregistrer</button></div>';
      },
      acts: {
        st(el) { U.topSheet().data.state = el.dataset.s; U.refreshSheet(); },
        fav() { const x = U.topSheet().data; x.fav = !x.fav; U.refreshSheet(); },
        async num(el) { const x = U.topSheet().data, k = el.dataset.k; const v = await U.numpad({ title: el.dataset.l + ' pour 100 g', value: x[k], unit: el.dataset.u, decimals: +el.dataset.dec, min: 0, max: 1000 }); if (U.isNum(v)) { x[k] = v; U.refreshSheet(); } },
        save() { const x = U.topSheet().data; x.name = (x.name || '').trim(); if (!x.name) { U.toast('Donnez un nom'); return; } G.store.put('foods', x); U.closeSheet(); G.render(); },
        async del() { const x = U.topSheet().data; if (!await U.confirm('Supprimer « ' + x.name + ' » ?', 'Les entrées déjà inscrites au journal sont conservées.', 'Supprimer', true)) return; G.store.del('foods', x.id); U.closeSheet(); G.render(); }
      }
    });
  }
  G.views.foods = {
    render() {
      const fs = G.S.foods.slice().sort((a, b) => a.name.localeCompare(b.name) || a.state.localeCompare(b.state));
      return ui.head('Aliments', '#/nutrition', '<button class="btn pri" data-act="add">' + U.icon('plus') + 'Nouvel aliment</button>') +
        '<div class="scroll col"><div class="card"><div class="muted small">Valeurs de référence approximatives par 100 g (type USDA), à ajuster selon vos produits.</div><div class="list">' + fs.map(f =>
          '<button class="li li-main" data-act="edit" data-id="' + f.id + '"><div class="grow"><b>' + U.esc(f.name) + '</b> ' + (f.state ? '<em class="st ' + f.state + '">' + f.state + '</em>' : '') + (f.fav ? ' <span class="ac">' + U.icon('star', 14) + '</span>' : '') + '<span class="muted small">' + U.int(f.kcal) + ' kcal · P ' + U.num(f.p, 1) + ' · G ' + U.num(f.c, 1) + ' · L ' + U.num(f.f, 1) + '</span></div></button>').join('') + '</div></div></div>';
    },
    acts: { add: () => foodEditor(null), edit: el => foodEditor(D.foodById(el.dataset.id)) }
  };

  /* ---------- Repas récurrents ---------- */
  function mealEditor(m) {
    const d = JSON.parse(JSON.stringify(m));
    U.openSheet({
      cls: 'wide', data: d,
      render() {
        const x = this.data;
        const tot = x.items.reduce((a, i) => { const f = D.foodById(i.foodId); if (f) { const k = D.macro(f, i.g); a.k += k.kcal; a.p += k.p; } return a; }, { k: 0, p: 0 });
        return U.sheetHead('Modifier le repas', U.int(tot.k) + ' kcal · ' + U.num(tot.p, 0) + ' g de protéines') +
          '<label class="fld"><span class="lbl">Nom</span><input class="inp" data-bind="name" value="' + U.esc(x.name) + '"></label>' +
          '<div class="list">' + x.items.map((i, k) => { const f = D.foodById(i.foodId); return '<div class="li"><div class="li-main"><b>' + (f ? U.esc(D.foodLabel(f)) : 'Aliment supprimé') + '</b></div><button class="btn" data-act="g" data-i="' + k + '">' + i.g + ' g</button><button class="btn icon dan" data-act="rm" data-i="' + k + '">' + U.icon('close') + '</button></div>'; }).join('') + '</div>' +
          '<button class="btn" data-act="addF">' + U.icon('plus') + 'Ajouter un aliment</button>' +
          '<div class="row"><button class="btn dan" data-act="del">' + U.icon('trash') + 'Supprimer</button><div class="grow"></div><button class="btn" data-act="sheet-close">Annuler</button><button class="btn pri" data-act="save">' + U.icon('check') + 'Enregistrer</button></div>';
      },
      acts: {
        async g(el) { const it = U.topSheet().data.items[+el.dataset.i]; const v = await U.numpad({ title: 'Quantité', value: it.g, unit: 'g', min: 1, max: 5000 }); if (U.isNum(v)) { it.g = Math.round(v); U.refreshSheet(); } },
        rm(el) { U.topSheet().data.items.splice(+el.dataset.i, 1); U.refreshSheet(); },
        addF() {
          const x = U.topSheet().data;
          U.openSheet({ cls: 'wide', render: () => U.sheetHead('Choisir un aliment') + '<div class="tiles">' + G.S.foods.slice().sort((a, b) => a.name.localeCompare(b.name)).map(f => '<button class="ftile" data-act="pick" data-id="' + f.id + '"><b>' + U.esc(f.name) + '</b><span class="muted small">' + (f.state || '') + '</span></button>').join('') + '</div>',
            acts: { pick(el) { const f = D.foodById(el.dataset.id); U.closeSheet(); gramsSheet(f, g => { x.items.push({ foodId: f.id, g }); U.refreshSheet(); }); } } });
        },
        save() { const x = U.topSheet().data; x.name = (x.name || '').trim() || 'Repas'; G.store.put('meals', x); U.closeSheet(); G.render(); },
        async del() { const x = U.topSheet().data; if (!await U.confirm('Supprimer « ' + x.name + ' » ?', null, 'Supprimer', true)) return; G.store.del('meals', x.id); U.closeSheet(); G.render(); }
      }
    });
  }
  G.views.meals = {
    render() {
      const ms = G.S.meals.slice().sort((a, b) => a.o - b.o);
      return ui.head('Repas récurrents', '#/nutrition', '<button class="btn pri" data-act="add">' + U.icon('plus') + 'Nouveau repas</button>') +
        '<div class="scroll col"><div class="card"><div class="list">' + (ms.map(m => '<button class="li li-main" data-act="edit" data-id="' + m.id + '"><div class="grow"><b>' + U.esc(m.name) + '</b><span class="muted small">' + U.esc(m.items.map(i => { const f = D.foodById(i.foodId); return f ? D.foodLabel(f) + ' ' + i.g + ' g' : '?'; }).join(' · ')) + '</span></div></button>').join('') || '<div class="muted">Aucun repas. Astuce : composez une journée dans le journal, puis « Enregistrer comme repas ».</div>') + '</div></div></div>';
    },
    acts: {
      edit: el => mealEditor(G.S.meals.find(m => m.id === el.dataset.id)),
      async add() { const name = await U.prompt('Nom du repas', '', 'Ex. : Déjeuner protéiné'); if (!name) return; const m = { id: 'ml-' + U.uid(), name, items: [], o: G.S.meals.length }; G.store.put('meals', m); G.render(); mealEditor(m); }
    }
  };
})(window.G);
