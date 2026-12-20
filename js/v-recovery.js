/* GYM OS — Module récupération (saisie manuelle des données Garmin fēnix)
   Aucune connexion Garmin n'est simulée. Voir G.integrations.garmin : adaptateur prêt à brancher
   le jour où un accès officiel (Garmin Connect Developer Program / Health API) est obtenu. */
(function (G) {
  'use strict';
  const U = G.U, D = G.D, ui = G.ui;
  G.views = G.views || {};
  let day = null;

  // Champs : clé, libellé, unité, min, max, décimales, icône
  const F = [
    ['sleep', 'Sommeil', 'h', 0, 16, 2, 'moon'],
    ['bb', 'Body Battery', '/100', 0, 100, 0, 'bolt'],
    ['rhr', 'FC au repos', 'bpm', 25, 120, 0, 'pulse'],
    ['hrv', 'VFC (moy. nuit)', 'ms', 5, 250, 0, 'pulse'],
    ['stress', 'Stress moyen', '/100', 0, 100, 0, 'target'],
    ['steps', 'Pas totaux (montre)', 'pas', 0, 100000, 0, 'steps']
  ];
  const show = (r, k) => { if (!r || !U.isNum(r[k])) return '—'; if (k === 'sleep') return U.fmtHM(r.sleep).replace(' h ', ' h '); if (k === 'steps') return U.int(r.steps); return U.int(r[k]); };

  /* Pont Garmin Connect : l'appli interroge api/garmin.php sur le serveur (même dossier que sync.php),
     qui utilise l'API personnelle officielle de Garmin. La clé Garmin ne quitte jamais le serveur. */
  G.integrations = G.integrations || {};
  const gm = G.integrations.garmin = {
    url: () => (G.dev.sync.url || '').replace(/sync\.php.*$/, 'garmin.php'),
    configured: () => G.sync.configured() && /sync\.php/.test(G.dev.sync.url || ''),
    state: () => { G.dev.garmin = G.dev.garmin || { last: 0, err: '', n: 0 }; return G.dev.garmin; },
    running: false,
    async run(days) {
      if (!gm.configured()) throw new Error('Configurez d’abord la synchronisation (Paramètres)');
      if (gm.running) return 0;
      gm.running = true;
      const st = gm.state();
      try {
        const r = await fetch(gm.url() + '?days=' + (days || 7), { headers: { 'X-Gym-Token': G.dev.sync.token }, cache: 'no-store' });
        let j = null; try { j = await r.json(); } catch (e) { j = null; }
        if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || ('Serveur : erreur ' + r.status));
        let n = 0;
        j.days.forEach(d => {
          const cur = Object.assign({ id: d.id }, D.recOn(d.id) || {});
          let ch = false;
          ['sleep', 'bb', 'rhr', 'hrv', 'stress', 'steps'].forEach(k => { if (U.isNum(d[k]) && cur[k] !== d[k]) { cur[k] = d[k]; ch = true; } });
          if (ch) { cur.src = 'garmin'; G.store.put('recovery', cur); n++; }
        });
        st.last = Date.now(); st.err = (j.warnings || []).join(' · '); st.n = j.days.length;
        G.store.saveDev();
        return n;
      } catch (e) { st.err = e.message; G.store.saveDev(); throw e; }
      finally { gm.running = false; }
    },
    // Importation automatique discrète : au lancement et au retour, au plus une fois par heure
    auto() {
      if (!gm.configured() || !navigator.onLine) return;
      if (Date.now() - (gm.state().last || 0) < 3600e3) return;
      gm.run(7).then(n => { if (n && G.onSynced) G.onSynced(); }).catch(() => {});
    }
  };

  G.views.recovery = {
    cls: 'v-rec',
    render() {
      const today = U.dayKey(); if (!day) day = today;
      const r = D.recOn(day), tread = D.walkTotalsOn(day).steps;
      const hist = []; for (let i = 13; i >= 0; i--) hist.push(U.shiftDay(today, -i));
      return ui.head('Récupération', '#/') +
        `<div class="daynav"><button class="btn icon" data-act="dd" data-d="-1">${U.icon('prev')}</button><b>${day === today ? "Aujourd'hui" : U.cap(U.dateLong(U.parseDay(day)))}</b><button class="btn icon" data-act="dd" data-d="1" ${day >= today ? 'disabled' : ''}>${U.icon('next')}</button></div>
<section class="rgrid">
  <div class="col">
    <div class="rtiles">${F.map(f => '<button class="tile rtile" data-act="num" data-k="' + f[0] + '"><span class="row">' + U.icon(f[6], 20) + '<span class="lbl">' + f[1] + '</span></span><span class="big">' + show(r, f[0]) + '</span><span class="muted small">' + (f[0] === 'steps' ? (U.isNum(r && r.steps) ? 'remplace l’estimation du tapis' : 'tapis ce jour : ' + U.int(tread) + ' (est.)') : f[2]) + '</span></button>').join('')}
      <div class="tile rtile"><span class="row">${U.icon('flame', 20)}<span class="lbl">Niveau d'énergie</span></span><div class="wrap">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => '<button class="chip ' + (r && r.energy === v ? 'on' : '') + '" data-act="energy" data-v="' + v + '">' + v + '</button>').join('')}</div></div>
    </div>
    <div class="card note">
      <div class="lbl">Double comptage des pas</div>
      <div class="muted small">La montre compte déjà les pas faits sur le tapis. Quand le total Garmin est saisi, il devient la valeur officielle de la journée et l’estimation du tapis n’est pas ajoutée.</div>
    </div>
  </div>
  <div class="col">
    <div class="card scroll grow1">
      <div class="lbl">14 derniers jours</div>
      <table class="tbl"><thead><tr><th>Jour</th><th>Sommeil</th><th>BB</th><th>FC rep.</th><th>VFC</th><th>Stress</th><th>Énergie</th><th>Pas</th></tr></thead><tbody>
      ${hist.slice().reverse().map(k => { const x = D.recOn(k); return '<tr data-act="pick" data-k="' + k + '" class="' + (k === day ? 'on' : '') + '"><td>' + U.dateShort(U.parseDay(k)) + '</td><td>' + show(x, 'sleep') + '</td><td>' + show(x, 'bb') + '</td><td>' + show(x, 'rhr') + '</td><td>' + show(x, 'hrv') + '</td><td>' + show(x, 'stress') + '</td><td>' + (x && x.energy ? x.energy : '—') + '</td><td>' + U.int(D.stepsOn(k).v) + '</td></tr>'; }).join('')}
      </tbody></table>
    </div>
    <div class="card">
      <div class="row between"><span class="lbl">Garmin Connect</span><span class="chip-s">${!gm.configured() ? 'Non configuré' : gm.state().last && !gm.state().err ? 'Connecté' : gm.state().err ? 'À vérifier' : 'Prêt'}</span></div>
      <div class="muted small">${!gm.configured() ? 'Configurez la synchronisation dans Paramètres, puis ajoutez votre clé Garmin dans config.php sur le serveur.' : gm.state().last ? 'Dernière importation : ' + U.relDay(gm.state().last) + ' à ' + U.timeHM(gm.state().last) + ' · importation automatique chaque heure.' : 'Aucune importation encore.'}${gm.state().err ? '<br><span class="bad">' + U.esc(gm.state().err) + '</span>' : ''}</div>
      ${gm.configured() ? '<button class="btn" data-act="garmin">' + U.icon('sync') + 'Importer depuis Garmin (14 jours)</button>' : ''}
    </div>
  </div>
</section>`;
    },
    acts: {
      dd(el) { const n = U.shiftDay(day, +el.dataset.d); if (n > U.dayKey()) return; day = n; G.render(); },
      pick(el) { day = el.dataset.k; G.render(); },
      async garmin() {
        U.toast('Importation Garmin…');
        try { const n = await gm.run(14); U.toast(n ? n + ' jour(s) mis à jour depuis Garmin' : 'Déjà à jour'); }
        catch (e) { U.toast('Garmin : ' + e.message); }
        G.render();
      },
      energy(el) { const r = D.recOn(day), v = +el.dataset.v; D.setRec(day, 'energy', r && r.energy === v ? null : v); G.render(); },
      async num(el) {
        const f = F.find(x => x[0] === el.dataset.k), r = D.recOn(day);
        let cur = r ? r[f[0]] : null; if (f[0] === 'sleep' && U.isNum(cur)) cur = cur / 60;
        const v = await U.numpad({ title: f[1], unit: f[2], value: cur, decimals: f[5], min: f[3], max: f[4], clearable: true, hint: f[0] === 'sleep' ? 'En heures : 7,5 = 7 h 30' : null });
        if (v === 'clear') D.setRec(day, f[0], null);
        else if (U.isNum(v)) D.setRec(day, f[0], f[0] === 'sleep' ? Math.round(v * 60) : Math.round(v));
        else return;
        G.render();
      }
    }
  };
})(window.G);
