/* GYM OS — Paramètres : profil, équipement, objectifs, données (export, restauration, synchronisation) */
(function (G) {
  'use strict';
  const U = G.U, D = G.D, ui = G.ui;
  G.views = G.views || {};
  const ALL_PLATES = [55, 45, 35, 25, 15, 10, 5, 2.5, 1.25];

  // [chemin, libellé, unité, décimales, min, max, aide]
  const PROFILE = [
    ['profile.age', 'Âge', 'ans', 0, 14, 100],
    ['profile.heightIn', 'Taille', 'po', 0, 48, 96, 'En pouces : 5 pi 10 po = 70'],
    ['profile.startWeight', 'Poids initial', 'lb', 1, 80, 600],
    ['profile.goal1', 'Premier objectif', 'lb', 1, 80, 600],
    ['profile.goalFinal', 'Objectif final', 'lb', 1, 80, 600],
    ['profile.sessionsPerWeek', 'Séances de musculation / semaine', '', 0, 1, 14],
    ['profile.sessionMin', 'Durée moyenne visée', 'min', 0, 5, 240],
    ['profile.stepsGoal', 'Objectif de pas / jour', 'pas', 0, 1000, 60000],
    ['profile.strideCm', 'Longueur de pas', 'cm', 0, 30, 150, 'Astuce : marchez 20 pas sur un ruban, divisez la distance par 20.']
  ];
  const NUT = [['nut.kcal', 'Calories', 'kcal', 0, 800, 8000], ['nut.p', 'Protéines', 'g', 0, 0, 500], ['nut.c', 'Glucides', 'g', 0, 0, 1000], ['nut.f', 'Lipides', 'g', 0, 0, 400], ['nut.water', 'Eau', 'ml', 0, 0, 10000]];
  const getP = path => path.split('.').reduce((o, k) => o[k], G.S.cfg);
  const setP = (path, v) => { const ks = path.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], G.S.cfg)[last] = v; G.store.touchCfg(); };
  const fmtH = inch => U.isNum(inch) ? Math.floor(inch / 12) + ' pi ' + (inch % 12) + ' po' : '—';
  const row = (f) => '<button class="srow" data-act="num" data-p="' + f[0] + '"><span>' + f[1] + '</span><b>' + (f[0] === 'profile.heightIn' ? fmtH(getP(f[0])) : U.num(getP(f[0]), f[3]) + (f[2] ? ' ' + f[2] : '')) + '</b></button>';

  G.views.settings = {
    cls: 'v-set',
    render() {
      const c = G.S.cfg, s = G.dev.sync, bk = G.store.backupInfo();
      const size = (JSON.stringify(G.S).length / 1024).toFixed(0);
      return ui.head('Paramètres', '#/') +
        `<div class="scroll"><div class="setgrid">
  <div class="card"><div class="lbl">Profil et objectifs</div>
    <button class="srow" data-act="name"><span>Prénom (écran d’accueil)</span><b>${U.esc(c.profile.name || '—')}</b></button>
    ${PROFILE.map(row).join('')}
    <div class="muted small">Les objectifs du tableau de bord se mettent à jour immédiatement.</div></div>
  <div class="col">
    <div class="card"><div class="lbl">Smith Machine</div>
      <button class="srow" data-act="num" data-p="smith.bar"><span>Poids effectif de la barre (par défaut)</span><b>${U.num(c.smith.bar, 1)} lb</b></button>
      <div class="srow col-s"><span>Plaques disponibles (chaque côté)</span><div class="wrap">${ALL_PLATES.map(p => '<button class="chip ' + (c.smith.plates.includes(p) ? 'on' : '') + '" data-act="plate" data-v="' + p + '">' + U.num(p, (p * 10) % 1 ? 2 : p % 1 ? 1 : 0) + '</button>').join('')}</div></div>
      <div class="srow col-s"><span>Repos par défaut</span><div class="wrap">${[30, 60, 90, 120, 180].map(v => '<button class="chip ' + (c.smith.restDefault === v ? 'on' : '') + '" data-act="rest" data-v="' + v + '">' + v + ' s</button>').join('')}</div></div>
      <div class="row wrap"><button class="btn" data-act="go" data-to="#/exercises">${U.icon('list')}Exercices</button><button class="btn" data-act="go" data-to="#/programs">${U.icon('edit')}Programmes</button><button class="btn" data-act="calc">${U.icon('calc')}Calculateur</button></div>
    </div>
    <div class="card"><div class="lbl">Photos d’ambiance</div>
      ${G.photos.SLOTS.map(s => '<div class="photo-row"><i style="background-image:' + G.photos.css(s[0], 400).replace(/"/g, '&quot;') + '"></i><div><b>' + s[1] + '</b><div class="muted small">' + (G.photos.isOwn(s[0]) ? 'Votre photo (cet appareil)' : 'Photo Unsplash par défaut') + '</div></div><div class="row">' + (G.photos.isOwn(s[0]) ? '<button class="btn sm" data-act="phReset" data-s="' + s[0] + '">Défaut</button>' : '') + '<button class="btn sm" data-act="phPick" data-s="' + s[0] + '">Choisir</button></div></div>').join('')}
    </div>
    <div class="card"><div class="lbl">Son et écran</div>
      <button class="srow" data-act="sound"><span>Signal sonore en fin de repos</span><b class="${c.settings.sound ? 'ac' : 'muted'}">${c.settings.sound ? 'Activé' : 'Désactivé'}</b></button>
      <button class="btn" data-act="testSound">Tester le son</button>
      <button class="srow" data-act="welcome"><span>Écran d’accueil au lancement</span><b class="${c.settings.welcome !== false ? 'ac' : 'muted'}">${c.settings.welcome !== false ? 'Activé' : 'Désactivé'}</b></button>
      <button class="btn" data-act="welcomeNow">Afficher l’écran d’accueil</button>
      <div class="srow col-s"><span>Garder l’écran allumé</span><div class="wrap">${[['session', 'Pendant les séances'], ['always', 'Toujours'], ['off', 'Jamais']].map(x => '<button class="chip ' + (G.dev.wake === x[0] ? 'on' : '') + '" data-act="wake" data-v="' + x[0] + '">' + x[1] + '</button>').join('')}</div></div>
      <div class="muted small">Sur un iPad fixé au mur, réglez aussi Réglages iPadOS › Luminosité et affichage › Verrouillage auto. › Jamais : en mode écran d’accueil, iPadOS 16 peut ignorer la demande de maintien de l’écran.</div>
    </div>
  </div>
  <div class="col">
    <div class="card"><div class="lbl">Objectifs nutritionnels (par jour)</div>${NUT.map(row).join('')}
      <div class="row wrap"><button class="btn" data-act="go" data-to="#/foods">${U.icon('list')}Aliments</button><button class="btn" data-act="go" data-to="#/meals">${U.icon('food')}Repas</button></div></div>
    <div class="card"><div class="lbl">Données · ${size} Ko · ${G.S.workouts.length} séance(s), ${G.S.walks.length} marche(s), ${G.S.weights.length} pesée(s)</div>
      <button class="btn pri" data-act="expJSON">${U.icon('download')}Exporter une sauvegarde complète (JSON)</button>
      <div class="wrap">${['musculation', 'marche', 'poids', 'nutrition', 'recuperation'].map(k => '<button class="chip" data-act="expCSV" data-k="' + k + '">CSV ' + k + '</button>').join('')}</div>
      <button class="btn" data-act="imp">${U.icon('upload')}Restaurer / fusionner un fichier JSON</button>
      ${bk ? '<button class="btn" data-act="restoreBk">' + U.icon('history') + 'Revenir à la sauvegarde automatique du ' + U.dateShort(bk.ts) + ' ' + U.timeHM(bk.ts) + '</button>' : ''}
    </div>
    <div class="card"><div class="lbl">Synchronisation entre appareils</div>
      <label class="fld"><span class="muted small">Adresse du point de synchronisation (ex. https://votre-domaine/gymos/api/sync.php)</span><input class="inp" id="syncUrl" value="${U.esc(s.url)}" placeholder="https://…/api/sync.php" autocomplete="off" autocapitalize="off"></label>
      <label class="fld"><span class="muted small">Jeton secret (identique à config.php)</span><input class="inp" id="syncTok" type="password" value="${U.esc(s.token)}" autocomplete="off" autocapitalize="off"></label>
      <div class="row wrap"><button class="btn" data-act="syncSave">Enregistrer</button><button class="btn pri" data-act="syncNow">${U.icon('sync')}Synchroniser maintenant</button><button class="chip ${s.auto ? 'on' : ''}" data-act="syncAuto">Auto</button></div>
      <div class="muted small">${s.last ? 'Dernière synchronisation : ' + U.relDay(s.last) + ' à ' + U.timeHM(s.last) : 'Jamais synchronisé'} · ${navigator.onLine ? 'En ligne' : 'Hors ligne'}</div>
    </div>
    <div class="card"><div class="lbl">Zone sensible</div><button class="btn dan" data-act="reset">${U.icon('trash')}Effacer toutes les données de cet appareil</button>
      <button class="btn" data-act="forceUpdate">${U.icon('sync')}Forcer la mise à jour de l’appli</button>
      <div class="muted small">GYM OS ${G.VERSION} · données stockées localement, hors ligne. Vos données ne sont pas touchées par une mise à jour.</div></div>
  </div>
</div></div>`;
    },
    acts: {
      async num(el) {
        const f = PROFILE.concat(NUT, [['smith.bar', 'Poids effectif de la barre', 'lb', 1, 0, 100, 'Pesez la barre sur un pèse-personne, ou utilisez la valeur du fabricant.']]).find(x => x[0] === el.dataset.p);
        const v = await U.numpad({ title: f[1], unit: f[2], value: getP(f[0]), decimals: f[3], min: f[4], max: f[5], hint: f[6] });
        if (U.isNum(v)) { setP(f[0], f[3] ? v : Math.round(v)); G.render(); }
      },
      plate(el) { const v = +el.dataset.v, a = G.S.cfg.smith.plates, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); a.sort((x, y) => y - x); G.store.touchCfg(); G.render(); },
      rest(el) { G.S.cfg.smith.restDefault = +el.dataset.v; G.store.touchCfg(); G.render(); },
      calc: () => ui.plateSheet({ total: G.S.cfg.smith.bar, bar: G.S.cfg.smith.bar }),
      sound() { G.S.cfg.settings.sound = !G.S.cfg.settings.sound; G.store.touchCfg(); G.render(); },
      async name() { const v = await U.prompt('Votre prénom', G.S.cfg.profile.name || ''); if (v) { G.S.cfg.profile.name = v; G.store.touchCfg(); G.render(); } },
      welcome() { G.S.cfg.settings.welcome = G.S.cfg.settings.welcome === false; G.store.touchCfg(); G.render(); },
      welcomeNow: () => G.welcome.show(),
      async phPick(el) { if (await G.photos.pick(el.dataset.s)) { U.toast('Photo enregistrée'); G.render(); } },
      phReset(el) { G.photos.reset(el.dataset.s); G.render(); },
      forceUpdate: () => G.forceUpdate(),
      testSound() { U.unlockAudio(); U.beep(3, true); },
      wake(el) { G.dev.wake = el.dataset.v; G.store.saveDev(); G.wake.update(); G.render(); },
      expJSON() { G.store.flush(); U.saveFile('gymos-sauvegarde-' + U.dayKey() + '.json', G.store.exportJSON(), 'application/json'); },
      expCSV(el) { const k = el.dataset.k; U.saveFile('gymos-' + k + '-' + U.dayKey() + '.csv', G.store.csv[k](), 'text/csv'); },
      async imp() {
        const txt = await U.pickFile('application/json,.json'); if (!txt) return;
        let data; try { data = G.store.parseImport(txt); } catch (e) { data = null; }
        if (!data) { U.toast('Fichier non reconnu'); return; }
        U.openSheet({ cls: 'narrow', render: () => U.sheetHead('Importer la sauvegarde', (data.workouts || []).length + ' séances, ' + (data.walks || []).length + ' marches, ' + (data.weights || []).length + ' pesées') +
          '<button class="btn pri lg" data-act="merge">Fusionner avec mes données</button><div class="muted small">Recommandé : les enregistrements les plus récents l’emportent, aucun doublon.</div>' +
          '<button class="btn dan lg" data-act="replace">Remplacer toutes mes données</button>',
          acts: {
            merge() { try { G.store.merge(data); U.closeSheet(); U.toast('Données fusionnées'); G.render(); } catch (e) { U.toast(e.message); } },
            async replace() { if (!await U.confirm('Remplacer toutes les données ?', 'Les données actuelles de cet appareil seront écrasées.', 'Remplacer', true)) return; try { G.store.replaceAll(data); U.closeSheet(); U.toast('Données restaurées'); G.render(); } catch (e) { U.toast(e.message); } }
          } });
      },
      async restoreBk() {
        const bk = G.store.backupInfo();
        if (!await U.confirm('Revenir à la sauvegarde automatique ?', 'État du ' + U.dateShort(bk.ts) + ' ' + U.timeHM(bk.ts) + '. Les modifications faites depuis seront perdues.', 'Restaurer', true)) return;
        G.store.restoreBackup(); U.toast('Sauvegarde restaurée'); G.render();
      },
      syncSave() { G.dev.sync.url = document.getElementById('syncUrl').value.trim(); G.dev.sync.token = document.getElementById('syncTok').value.trim(); G.store.saveDev(); U.toast('Réglages de synchronisation enregistrés'); G.render(); },
      syncAuto() { G.dev.sync.auto = !G.dev.sync.auto; G.store.saveDev(); G.render(); },
      async syncNow() {
        G.views.settings.acts.syncSave();
        try { U.toast('Synchronisation…'); await G.sync.run(); U.toast('Synchronisation terminée'); G.render(); }
        catch (e) { U.toast('Échec : ' + e.message); }
      },
      async reset() {
        if (!await U.confirm('Effacer toutes les données ?', 'Exportez d’abord une sauvegarde. Cette action est irréversible sur cet appareil.', 'Continuer', true)) return;
        if (!await U.confirm('Dernière confirmation', 'Toutes les séances, pesées et journaux de cet appareil seront supprimés.', 'Tout effacer', true)) return;
        G.store.reset(); U.toast('Données effacées'); G.go('#/');
      }
    }
  };
})(window.G);
